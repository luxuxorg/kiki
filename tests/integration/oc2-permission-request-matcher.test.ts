import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  createOC2Fixture, hasOC2Binary, readJSONC, requireOC2Binary,
} from '../helpers/oc2-fixture';
import {
  fixtureProviderConfig, hasToolResult, startFixtureProvider, subagentCall,
} from './fixtures/oc2-provider';

/**
 * Fixture-local plugin acting as the deterministic permission client. It is not
 * a TUI: it observes the real server event stream, records the owning session,
 * and answers the pending request through the supported permission reply API.
 * The test never uses `--auto`, so an unanswered ask would stall the run.
 */
function writePermissionProbePlugin(fixture: ReturnType<typeof createOC2Fixture>): string {
  const directory = join(fixture.root, 'permission-probe-plugin');
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'package.json'), JSON.stringify({
    name: 'permission-probe', type: 'module', main: 'index.js',
  }));
  writeFileSync(join(directory, 'index.js'), `import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
export default {
  id: 'permission-probe',
  async setup(ctx) {
    const root = ctx.location.directory;
    const logFile = join(root, '.agentic/kiki/permission-probe-events.jsonl');
    const decisionFile = join(root, '.agentic/kiki/permission-probe-decision');
    mkdirSync(dirname(logFile), { recursive: true });
    const log = (type, data, extra = {}) => appendFileSync(logFile, JSON.stringify({ type, data, ...extra }) + '\\n');
    const controller = new AbortController();
    (async () => {
      for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
        if (event.type === 'session.created') {
          log('session.created', {
            sessionID: event.data.sessionID,
            parentID: event.data.parentID ?? null,
            agent: event.data.agent ?? null,
          });
        } else if (event.type === 'permission.asked') {
          log('permission.asked', event.data);
          const resources = Array.isArray(event.data.resources) ? event.data.resources : [];
          if (event.data.action !== 'shell' || !resources.some((value) => value === 'git push' || value === 'lftp')) {
            log('permission.unhandled', { sessionID: event.data.sessionID, id: event.data.id });
            continue;
          }
          const decision = existsSync(decisionFile) ? readFileSync(decisionFile, 'utf8').trim() : 'reject';
          await ctx.permission.reply({
            sessionID: event.data.sessionID,
            requestID: event.data.id,
            decision,
            message: 'fixture permission probe',
          });
          log('permission.replied.by.probe', {
            sessionID: event.data.sessionID,
            requestID: event.data.id,
            decision,
          });
        } else if (event.type === 'permission.replied') {
          log('permission.replied', event.data);
        }
      }
    })().catch((error) => log('probe.error', { message: String(error) }));
    return async () => { controller.abort(); };
  },
};
`);
  return directory;
}

function readProbeEvents(project: string): Array<Record<string, any>> {
  const file = join(project, '.agentic/kiki/permission-probe-events.jsonl');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
}

describe.skipIf(!hasOC2Binary())('native approvals on real OpenCode', () => {
  it('dispatches a real child and rejects or approves an installed outbound rule', async () => {
    const fixture = createOC2Fixture(requireOC2Binary());
    let command = 'git push';
    const provider = await startFixtureProvider(request => {
      if (request.model === 'fixture-title') return { type: 'text', text: 'Subagent permission title' };
      if (request.model === 'fixture-child') {
        const completed = request.messages.filter(message => message.role === 'tool').length;
        if (completed === 0) {
          return {
            type: 'tool-calls',
            calls: [{
              id: 'child_routine_edit', name: 'edit',
              arguments: { path: 'src/ordinary.ts', oldString: 'before', newString: 'edited' },
            }],
          };
        }
        if (completed === 1) {
          return {
            type: 'tool-calls',
            calls: [{ id: 'child_outbound_command', name: 'shell', arguments: { command } }],
          };
        }
        return { type: 'text', text: 'Child saw the permission outcome.' };
      }
      if (request.model === 'fixture-orch') {
        if (!hasToolResult(request)) {
          return subagentCall(
            'kiki-implementer',
            'Fixture permission request child',
            'Invoke the fixture permission command once.',
          );
        }
        return { type: 'text', text: 'Parent completed after child.' };
      }
      return { type: 'text', text: 'Fixture reply' };
    });
    try {
      expect(fixture.runCli(['install']).status).toBe(0);
      const retired = fixture.runCli([
        'permissions', 'add', 'unexpected.txt', '--agent', 'kiki-implementer', '--action', 'edit', '--apply',
      ]);
      expect(retired.status).toBe(1);
      expect(existsSync(join(fixture.project, 'opencode.jsonc'))).toBe(false);
      const probeDir = writePermissionProbePlugin(fixture);
      const marker = join(fixture.root, 'outbound-stub-marker');
      const git = execFileSync('which', ['git'], { encoding: 'utf8' }).trim();
      writeFileSync(join(fixture.root, 'bin', 'git'), `#!/bin/sh\nif [ "$1" != push ]; then exec '${git}' "$@"; fi\nprintf 'git push\\n' >> '${marker}'\n`, { mode: 0o755 });
      writeFileSync(join(fixture.root, 'bin', 'lftp'), `#!/bin/sh\nprintf 'lftp\\n' >> '${marker}'\n`, { mode: 0o755 });
      const projectKikiDir = join(fixture.project, '.agentic/kiki');
      mkdirSync(projectKikiDir, { recursive: true });
      const decisionFile = join(projectKikiDir, 'permission-probe-decision');
      const eventLog = join(projectKikiDir, 'permission-probe-events.jsonl');

      const global = readJSONC(fixture.globalFile);
      global.providers = fixtureProviderConfig(provider.baseURL, {
        'fixture-orch': 'Orchestrator',
        'fixture-child': 'Child',
        'fixture-title': 'Title',
      });
      const orchestrator = global.agents['kiki-orchestrator'];
      const implementer = global.agents['kiki-implementer'];
      global.agents = {
        ...global.agents,
        title: { model: { providerID: 'kiki-fixture', model: 'fixture-title' } },
        'kiki-orchestrator': { ...orchestrator, model: { providerID: 'kiki-fixture', model: 'fixture-orch' } },
        'kiki-implementer': {
          ...implementer,
          model: { providerID: 'kiki-fixture', model: 'fixture-child' },
        },
      };
      global.plugins = [...(global.plugins ?? []), probeDir];
      writeFileSync(fixture.globalFile, `${JSON.stringify(global, null, 2)}\n`);

      const runCase = async (decision: 'reject' | 'once') => {
        mkdirSync(join(fixture.project, 'src'), { recursive: true });
        const ordinaryFile = join(fixture.project, 'src', 'ordinary.ts');
        writeFileSync(ordinaryFile, 'before\n');
        writeFileSync(decisionFile, `${decision}\n`);
        rmSync(marker, { force: true });
        rmSync(eventLog, { force: true });
        const bodyStart = provider.bodies().length;
        const result = await fixture.runAsync([
          'run', '--standalone', '--format', 'json', '--agent', 'kiki-orchestrator', 'Subagent permission probe',
        ], {
          timeout: 90_000,
          extraEnv: { PATH: `${join(fixture.root, 'bin')}:${fixture.env.PATH ?? ''}` },
        });
        expect(result.status, result.stderr).toBe(0);
        expect(result.stdout).toContain('Parent completed after child.');
        expect(readFileSync(ordinaryFile, 'utf8')).toBe('edited\n');

        const events = readProbeEvents(fixture.project);
        expect(events.filter(entry => entry.type === 'probe.error'), JSON.stringify(events)).toEqual([]);
        const created = events.filter(entry => entry.type === 'session.created').map(entry => entry.data);
        // The root session may predate the plugin's event subscription; the
        // child's parentID still identifies it, and the exported root session
        // verifies the linkage and agent instead of inventing an event row.
        const child = created.find(entry => typeof entry.parentID === 'string');
        expect(child, JSON.stringify(created)).toBeDefined();
        expect(child!.agent).toBe('kiki-implementer');
        const rootSession = child!.parentID as string;

        const asks = events.filter(entry => entry.type === 'permission.asked');
        expect(asks, JSON.stringify(events)).toHaveLength(1);
        const ask = asks[0].data;
        expect(ask.sessionID).toBe(child!.sessionID);
        expect(ask.sessionID).not.toBe(rootSession);
        expect(ask.action).toBe('shell');
        expect(ask.resources).toEqual([command]);

        const replies = events.filter(entry => entry.type === 'permission.replied');
        expect(replies).toHaveLength(1);
        expect(replies[0].data.sessionID).toBe(child!.sessionID);
        expect(replies[0].data.requestID).toBe(ask.id);
        expect(replies[0].data.reply).toBe(decision);

        if (decision === 'reject') {
          expect(existsSync(marker), 'rejected command must not execute').toBe(false);
        } else {
          expect(readFileSync(marker, 'utf8')).toBe(`${command}\n`);
        }

        const exportedResult = fixture.run([
          'session', 'export', child!.sessionID, '--sanitize', '--standalone',
        ]);
        expect(exportedResult.status, exportedResult.stderr).toBe(0);
        const childExport = JSON.parse(exportedResult.stdout) as {
          info: Record<string, any>;
          messages?: Array<{ content?: Array<Record<string, any>> }>;
        };
        const info = childExport.info;
        expect(info.parentID).toBe(rootSession);
        expect(info.agent).toBe('kiki-implementer');
        const childShellParts = (childExport.messages ?? [])
          .flatMap(message => message.content ?? [])
          .filter(part => part.type === 'tool' && part.name === 'shell');
        expect(childShellParts, 'child shell tool part').toHaveLength(1);
        const childShellState = childShellParts[0].state as Record<string, any>;
        const childShellError = JSON.stringify(childShellState.error ?? childShellState.output ?? '');
        console.info(`[subagent-permission] decision=${decision} childShellStatus=${childShellState.status} childShellError=${childShellError.slice(0, 200)}`);
        if (decision === 'reject') {
          expect(childShellState.status).toBe('error');
          expect(childShellError).toMatch(/permission|rejected|denied|not allowed/i);
        } else {
          expect(childShellState.status).toBe('completed');
        }
        const rootResult = fixture.run([
          'session', 'export', rootSession, '--sanitize', '--standalone',
        ]);
        expect(rootResult.status, rootResult.stderr).toBe(0);
        const rootInfo = (JSON.parse(rootResult.stdout) as { info: Record<string, any> }).info;
        expect(rootInfo.agent).toBe('kiki-orchestrator');
        expect(rootInfo.parentID).toBeUndefined();

        const parentBodies = provider.bodies().slice(bodyStart).filter(body => body.model === 'fixture-orch');
        const outcomeMessages = parentBodies.filter(body =>
          body.messages.some(message => /<subagent|permission|child/i.test(JSON.stringify(message))));
        expect(outcomeMessages.length, 'parent resumes after the child outcome').toBeGreaterThan(0);
        console.info(`[subagent-permission] decision=${decision} root=${rootSession} child=${child!.sessionID} ask=${ask.id} marker=${decision === 'once' ? 'present-once' : 'absent'}`);
      };

      for (command of ['git push', 'lftp']) {
        await runCase('reject');
        await runCase('once');
        await runCase('reject');
      }
    } finally {
      await provider.stop();
      await fixture.cleanup();
    }
  }, 240_000);
});
