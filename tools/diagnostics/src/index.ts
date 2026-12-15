import type { Plugin } from '@opencode/plugin';
import { dispatchRecord } from './dispatch.js';
import type { OpenCodeEvent } from './event-types.js';
import { createLedgerWriter } from './ledger.js';
import { loadProjectConfig } from './project-config.js';
import { createUsageDiagnostics, type UsageDiagnostics } from './usage-diagnostics.js';

type DiagnosticsContext = Parameters<typeof Plugin.define>[0]['setup'] extends (
  ctx: infer C,
) => unknown
  ? C
  : never;

const ITERATOR_SHUTDOWN_TIMEOUT_MS = 250;

function settleWithin(promise: Promise<unknown>, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve();
    }, timeoutMs);
    timer.unref?.();
    const finish = (): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    promise.then(finish, finish);
  });
}

export async function setup(ctx: DiagnosticsContext): Promise<Plugin.Cleanup> {
  const root = ctx.location.directory;
  const config = loadProjectConfig(root);
  if (!config.diagnosticsEnabled) {
    return async () => {};
  }

  const usage: UsageDiagnostics = createUsageDiagnostics({
    write: createLedgerWriter(root),
    now: () => Date.now(),
  });
  const controller = new AbortController();
  let hook: { dispose: () => Promise<void> } | undefined;
  let iterator: AsyncIterator<OpenCodeEvent> | null = null;
  let streamLoop: Promise<void> | null = null;
  let disposal: Promise<void> | null = null;

  const dispose = (): Promise<void> => {
    if (disposal) return disposal;
    disposal = (async () => {
      controller.abort();
      const currentIterator = iterator;
      if (currentIterator?.return) {
        try {
          await settleWithin(
            Promise.resolve(currentIterator.return()),
            ITERATOR_SHUTDOWN_TIMEOUT_MS,
          );
        } catch {
          // Cancellation must not reject cleanup.
        }
      }
      if (streamLoop) await settleWithin(streamLoop, ITERATOR_SHUTDOWN_TIMEOUT_MS);
      try {
        await hook?.dispose();
      } catch {
        // Cleanup must not throw during plugin unload/reload.
      }
      usage.stop();
    })();
    return disposal;
  };

  try {
    const registration = await ctx.tool.hook('execute.before', (event) => {
      if (controller.signal.aborted) return;
      if (event.tool !== 'subagent') return;
      try {
        const record = dispatchRecord(event.input, event.sessionID, event.id);
        if (record) usage.dispatch(record);
      } catch {
        // Observation is isolated from the dispatch and other plugins.
      }
    });
    hook = registration;

    const stream = ctx.event.subscribe({ signal: controller.signal });
    iterator = stream[Symbol.asyncIterator]();
    const liveIterator = iterator;
    streamLoop = (async () => {
      try {
        while (!controller.signal.aborted) {
          const next = await liveIterator.next();
          if (next.done) break;
          if (controller.signal.aborted) break;
          try {
            usage.event(next.value);
          } catch {
            // Diagnostics never disturb other stream consumers.
          }
        }
      } catch {
        // Aborted/cancelled streams and transport failures are expected during cleanup.
      }
    })();
  } catch (error) {
    await dispose();
    throw error;
  }

  return dispose;
}

const plugin: Parameters<typeof Plugin.define>[0] = { id: 'kiki-diagnostics', setup };
export default plugin;
