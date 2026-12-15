import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from '@opencode/plugin';
import plugin from '../src/index';
import { dispatchRecord } from '../src/dispatch';
import { createLedgerWriter, parseDispatchLabels, readLedger, type LedgerRecord } from '../src/ledger';
import { loadProjectConfig } from '../src/project-config';
import {
  DEFAULT_CONFIG,
  DEFAULT_HEALTH,
  DEFAULT_PATHS,
  generateOrchestratorTemplate,
} from '../../../src/cli/config';

type DiagnosticsContext = Parameters<typeof Plugin.define>[0]['setup'] extends (
  ctx: infer C,
) => unknown
  ? C
  : never;

interface HookEvent {
  tool: string;
  sessionID?: string;
  id?: string;
  input: unknown;
}

interface HookRecord {
  name: string;
  handler: (event: HookEvent) => Promise<void> | void;
  disposeCalls: number;
  disposed: boolean;
}

class FakeStream implements AsyncIterable<never> {
  returnCalls = 0;
  private closed = false;
  private waiter: ((result: IteratorResult<never>) => void) | undefined;

  constructor(signal?: AbortSignal) {
    signal?.addEventListener('abort', () => this.close());
  }

  get isClosed(): boolean {
    return this.closed;
  }

  [Symbol.asyncIterator](): AsyncIterator<never> {
    return this;
  }

  next(): Promise<IteratorResult<never>> {
    if (this.closed) return Promise.resolve({ value: undefined, done: true });
    return new Promise((resolve) => {
      this.waiter = resolve;
    });
  }

  return(): Promise<IteratorResult<never>> {
    this.returnCalls += 1;
    this.close();
    return Promise.resolve({ value: undefined, done: true });
  }

  private close(): void {
    if (this.closed) return;
    this.closed = true;
    this.waiter?.({ value: undefined, done: true });
  }
}

function makeContext(root: string): {
  ctx: DiagnosticsContext;
  hooks: HookRecord[];
  streams: FakeStream[];
  failSubscribe: boolean;
} {
  const hooks: HookRecord[] = [];
  const streams: FakeStream[] = [];
  const state = {
    ctx: null as unknown as DiagnosticsContext,
    hooks,
    streams,
    failSubscribe: false,
  };
  const tool = {
    hook: async (name: string, handler: (event: HookEvent) => Promise<void> | void) => {
      const record: HookRecord = { name, handler, disposeCalls: 0, disposed: false };
      hooks.push(record);
      return {
        dispose: async () => {
          record.disposeCalls += 1;
          record.disposed = true;
        },
      };
    },
  };
  const event = {
    subscribe: (options?: { signal?: AbortSignal }) => {
      if (state.failSubscribe) throw new Error('subscribe failed');
      const stream = new FakeStream(options?.signal);
      streams.push(stream);
      return stream;
    },
  };
  state.ctx = {
    location: { directory: root },
    tool,
    event,
  } as unknown as DiagnosticsContext;
  return state;
}

function writeConfig(root: string, value: unknown): void {
  mkdirSync(join(root, '.agentic', 'kiki'), { recursive: true });
  writeFileSync(join(root, '.agentic', 'kiki', 'config.json'), JSON.stringify(value));
}

function readLedgerRecords(root: string): LedgerRecord[] {
  return readLedger(root).records;
}

describe('kiki-diagnostics plugin', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'kiki-diagnostics-plugin-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('acquires no hook or subscription and writes nothing without an explicit opt-in', async () => {
    for (const config of [
      undefined,
      {},
      { diagnostics: { enabled: false } },
      { diagnostics: { enabled: 'true' } },
      { diagnostics: { enabled: 1 } },
      { diagnostics: [] },
    ]) {
      if (config !== undefined) writeConfig(root, config);
      const h = makeContext(root);
      const cleanup = await plugin.setup(h.ctx);
      expect(h.hooks).toHaveLength(0);
      expect(h.streams).toHaveLength(0);
      await cleanup();
      expect(existsSync(join(root, '.agentic', 'kiki', 'run_ledger.jsonl'))).toBe(false);
    }
  });

  it('records only metadata-only Kiki subagent dispatches while enabled', async () => {
    writeConfig(root, { diagnostics: { enabled: true } });
    const h = makeContext(root);
    const cleanup = await plugin.setup(h.ctx);

    expect(h.hooks).toHaveLength(1);
    expect(h.streams).toHaveLength(1);

    await h.hooks[0].handler({
      tool: 'subagent',
      sessionID: 'parent-session',
      id: 'call-1',
      input: {
        agent: 'kiki-implementer',
        model: 'openai/gpt-6.1-sol',
        description: '[task:diag fix cmp:trial] Correct regression now',
        prompt: 'PROMPT_BODY_SENTINEL',
      },
    });
    await h.hooks[0].handler({
      tool: 'read',
      sessionID: 'parent-session',
      id: 'call-2',
      input: { agent: 'kiki-reviewer' },
    });
    await h.hooks[0].handler({
      tool: 'subagent',
      sessionID: 'parent-session',
      id: 'call-3',
      input: { agent: 'general' },
    });
    await h.hooks[0].handler({
      tool: 'subagent',
      id: 'call-4',
      input: { agent: 'kiki-reviewer' },
    });

    const records = readLedgerRecords(root);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      type: 'dispatch',
      parentSessionId: 'parent-session',
      callId: 'call-1',
      agent: 'kiki-implementer',
      declared: {
        taskId: 'diag',
        kind: 'fix',
        comparisonGroup: 'trial',
        model: 'openai/gpt-6.1-sol',
      },
      childSessionId: 'unknown',
    });
    expect(JSON.stringify(records)).not.toContain('Correct regression now');
    expect(JSON.stringify(records)).not.toContain('PROMPT_BODY_SENTINEL');

    await cleanup();
    await cleanup();
    expect(h.hooks[0].disposeCalls).toBe(1);
    expect(h.streams[0].returnCalls).toBe(1);
    expect(h.hooks[0].disposed).toBe(true);
    expect(h.streams[0].isClosed).toBe(true);
  });

  it('unwinds acquired resources when setup fails part way through', async () => {
    writeConfig(root, { diagnostics: { enabled: true } });
    const h = makeContext(root);
    h.failSubscribe = true;

    await expect(plugin.setup(h.ctx)).rejects.toThrow('subscribe failed');
    expect(h.hooks).toHaveLength(1);
    expect(h.hooks[0].disposed).toBe(true);
    expect(readLedgerRecords(root)).toEqual([]);
  });
});

describe('dispatch projection', () => {
  const valid = {
    agent: 'kiki-implementer',
    model: 'openai/gpt-6.1-sol',
    description: '[task:diag review cmp:trial] Check changes',
    prompt: 'PROMPT_BODY_SENTINEL',
  };

  it('projects allowlisted metadata and drops prompt bodies', () => {
    const record = dispatchRecord(valid, 'parent', 'call-1');
    expect(record).not.toBeNull();
    expect(record).toMatchObject({
      v: 1,
      id: 'dispatch:parent:call-1',
      type: 'dispatch',
      parentSessionId: 'parent',
      callId: 'call-1',
      agent: 'kiki-implementer',
      declared: {
        taskId: 'diag',
        kind: 'review',
        comparisonGroup: 'trial',
        model: 'openai/gpt-6.1-sol',
      },
      childSessionId: 'unknown',
    });
    expect(JSON.stringify(record)).not.toContain('PROMPT_BODY_SENTINEL');
    expect(JSON.stringify(record)).not.toContain('Check changes');
  });

  it('bounds the declared model and rejects missing identities or non-Kiki agents', () => {
    expect(dispatchRecord({ ...valid, model: 'x'.repeat(201) }, 'parent', 'call-1')?.declared.model).toBe('unknown');
    expect(dispatchRecord({ ...valid, model: 'bad\nmodel' }, 'parent', 'call-1')?.declared.model).toBe('unknown');
    expect(dispatchRecord({ ...valid, model: '' }, 'parent', 'call-1')?.declared.model).toBe('unknown');
    expect(dispatchRecord({ ...valid, agent: 'general' }, 'parent', 'call-1')).toBeNull();
    expect(dispatchRecord(valid, undefined, 'call-1')).toBeNull();
    expect(dispatchRecord(valid, 'parent', '')).toBeNull();
    expect(dispatchRecord(null, 'parent', 'call-1')).toBeNull();
  });

  it('reads labels without trusting malformed or trailing content', () => {
    expect(parseDispatchLabels('[task:diag fix cmp:trial] Correct regression now')).toEqual({
      taskId: 'diag',
      kind: 'fix',
      comparisonGroup: 'trial',
    });
    expect(parseDispatchLabels('Correct regression now')).toEqual({
      taskId: 'unknown',
      kind: 'unknown',
      comparisonGroup: 'unknown',
    });
  });
});

describe('plugin and prompt contract', () => {
  it('pins the plugin id, writer export, prompt names and default paths', () => {
    const prompt = generateOrchestratorTemplate(DEFAULT_CONFIG);
    expect(plugin.id).toBe('kiki-diagnostics');
    expect(typeof createLedgerWriter).toBe('function');
    expect(prompt).toContain('`diagnostics.enabled`');
    expect(prompt).toContain('`kiki-diagnostics`');
    expect(prompt).toContain('`createLedgerWriter`');
    expect(prompt).toContain('**Diagnostics plugin gate:**');
    expect(prompt).toContain('[task:diag fix] Correct regression now');
    expect(prompt).toContain('[task:diag review cmp:trial] Check changes');
    expect(prompt).not.toContain('opencode plugin list (**Diagnostics plugin gate:**');
    const root = mkdtempSync(join(tmpdir(), 'kiki-defaults-'));
    try {
      expect(loadProjectConfig(root)).toEqual({
        diagnosticsEnabled: false,
        healthLogPath: DEFAULT_HEALTH.logPath,
        taskRegistryPath: DEFAULT_PATHS.taskRegistry,
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
    expect(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).toContain('"name": "kiki-diagnostics"');
  });
});
