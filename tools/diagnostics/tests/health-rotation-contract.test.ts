import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_HEALTH } from '../../../src/cli/config';
import { createHealthWriter } from '../../../src/server/index';
import { stats } from '../src/stats';

function outputRow(output: string, prefix: string): string {
  const row = output.split('\n').find(line => line.startsWith(prefix));
  expect(row, `missing output row starting with ${prefix}`).toBeDefined();
  return row as string;
}

describe('health rotation writer and stats contract', () => {
  const roots: string[] = [];

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    while (roots.length > 0) rmSync(roots.pop() as string, { recursive: true, force: true });
  });

  it('reads core rotation with retained incident counts', async () => {
    const root = mkdtempSync(join(tmpdir(), 'kiki-health-contract-'));
    roots.push(root);
    const logPath = 'custom/health.jsonl';
    const archivePath = 'custom/health.1.jsonl';
    const t0 = '2026-11-16T10:00:00.000Z';
    const t1 = '2026-11-16T10:00:01.000Z';
    const first = {
      event: 'watchdog-abort',
      sessionId: 'session-archive',
      reason: 'stuck',
      elapsedMs: 100,
    };
    const second = {
      event: 'watchdog-abort',
      sessionId: 'session-active',
      reason: 'absolute-timeout',
      elapsedMs: 200,
    };
    const firstLine = `${JSON.stringify({ level: 'warn', timestamp: t0, ...first })}\n`;
    const secondLine = `${JSON.stringify({ level: 'warn', timestamp: t1, ...second })}\n`;

    mkdirSync(join(root, '.agentic/kiki'), { recursive: true });
    writeFileSync(
      join(root, '.agentic/kiki/config.json'),
      JSON.stringify({ health: { logPath } }),
    );

    const limit = Math.max(
      Buffer.byteLength(firstLine, 'utf8'),
      Buffer.byteLength(secondLine, 'utf8'),
    );
    const writer = createHealthWriter(root, { ...DEFAULT_HEALTH, logPath, logMaxBytes: limit });

    vi.useFakeTimers();
    vi.setSystemTime(new Date(t0));
    writer('warn', first);
    vi.setSystemTime(new Date(t1));
    writer('warn', second);
    vi.useRealTimers();

    expect(readFileSync(join(root, archivePath), 'utf8')).toBe(firstLine);
    expect(readFileSync(join(root, logPath), 'utf8')).toBe(secondLine);

    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      expect(await stats(root)).toBe(0);
      const output = log.mock.calls.flat().join('\n');
      expect(outputRow(output, 'healthLogStatus=')).toBe('healthLogStatus=ok');
      const archiveResolved = join(root, archivePath);
      const activeResolved = join(root, logPath);
      const filesRow = outputRow(output, 'healthLogFiles=');
      expect(filesRow).toBe(`healthLogFiles=${archiveResolved},${activeResolved}`);
      expect(filesRow.indexOf(archiveResolved)).toBeLessThan(
        filesRow.indexOf(activeResolved),
      );
      expect(output).toContain(`healthLog=${activeResolved}`);
      expect(output).toContain('abortIncidents=2');
      expect(output).toContain(
        '- unmatchedIncidentSession=session-archive abortIncidents=1 quietWarnings=0 reasons=stuck',
      );
      expect(output).toContain(
        '- unmatchedIncidentSession=session-active abortIncidents=1 quietWarnings=0 reasons=absolute-timeout',
      );
    } finally {
      log.mockRestore();
    }
  });
});
