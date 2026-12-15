import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_HEALTH, type KikiHealthConfig } from '../../src/cli/config';
import { createHealthWriter } from '../../src/server/index';

const T0 = '2026-11-16T10:00:00.000Z';
const T1 = '2026-11-16T10:00:01.000Z';
const T2 = '2026-11-16T10:00:02.000Z';

function expectedLine(
  level: string,
  timestamp: string,
  entry: Record<string, unknown>,
): string {
  return `${JSON.stringify({ level, timestamp, ...entry })}\n`;
}

function configFor(logPath: string, logMaxBytes: number): KikiHealthConfig {
  return { ...DEFAULT_HEALTH, logPath, logMaxBytes };
}

function writeAt(
  timestamp: string,
  writer: (level: string, entry: Record<string, unknown>) => void,
  level: string,
  entry: Record<string, unknown>,
): void {
  vi.setSystemTime(new Date(timestamp));
  writer(level, entry);
}

describe('createHealthWriter rotation', () => {
  let root: string;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(T0));
    root = mkdtempSync(join(tmpdir(), 'kiki-health-writer-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('rotates before writing when the next line would exceed 2L + 1 while active is still below the limit', () => {
    const entry = { event: 'watchdog-quiet', sessionId: 'rotation-session', silentMs: 500 };
    const line = expectedLine('debug', T0, entry);
    const L = Buffer.byteLength(line, 'utf8');
    const limit = 2 * L + 1;
    const active = join(root, 'health.jsonl');
    const archive = join(root, 'health.1.jsonl');
    const writer = createHealthWriter(root, configFor('health.jsonl', limit));

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(active, 'utf8')).toBe(line);
    expect(existsSync(archive)).toBe(false);

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(active, 'utf8')).toBe(line + line);
    expect(existsSync(archive)).toBe(false);
    expect(statSync(active).size).toBe(2 * L);
    expect(statSync(active).size).toBeLessThan(limit);

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(archive, 'utf8')).toBe(line + line);
    expect(readFileSync(active, 'utf8')).toBe(line);
    expect(statSync(archive).size).toBeLessThanOrEqual(limit);
    expect(statSync(active).size).toBeLessThanOrEqual(limit);
    expect(statSync(archive).size + statSync(active).size).toBeLessThanOrEqual(2 * limit);
  });

  it('appends a line that reaches the limit exactly and allows exactly twice the limit in total', () => {
    const entry = { event: 'watchdog-quiet', sessionId: 'exact-limit', silentMs: 500 };
    const line = expectedLine('debug', T0, entry);
    const L = Buffer.byteLength(line, 'utf8');
    const limit = 2 * L;
    const active = join(root, 'health.jsonl');
    const archive = join(root, 'health.1.jsonl');
    const writer = createHealthWriter(root, configFor('health.jsonl', limit));

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(active, 'utf8')).toBe(line);
    expect(existsSync(archive)).toBe(false);

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(active, 'utf8')).toBe(line + line);
    expect(statSync(active).size).toBe(limit);
    expect(existsSync(archive)).toBe(false);

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(archive, 'utf8')).toBe(line + line);
    expect(readFileSync(active, 'utf8')).toBe(line);

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(archive, 'utf8')).toBe(line + line);
    expect(readFileSync(active, 'utf8')).toBe(line + line);
    expect(statSync(archive).size).toBe(limit);
    expect(statSync(active).size).toBe(limit);
    expect(statSync(archive).size + statSync(active).size).toBe(2 * limit);
  });

  it('measures the rotation bound in UTF-8 bytes rather than character count', () => {
    const entry = { event: 'watchdog-quiet', sessionId: 'séance-😀', silentMs: 500 };
    const line = expectedLine('debug', T0, entry);
    const bytes = Buffer.byteLength(line, 'utf8');
    expect(bytes).toBeGreaterThan(line.length);
    const limit = bytes + line.length;
    const active = join(root, 'health.jsonl');
    const archive = join(root, 'health.1.jsonl');
    const writer = createHealthWriter(root, configFor('health.jsonl', limit));

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(active, 'utf8')).toBe(line);

    writeAt(T0, writer, 'debug', entry);
    expect(readFileSync(archive, 'utf8')).toBe(line);
    expect(readFileSync(active, 'utf8')).toBe(line);
    expect(statSync(archive).size).toBe(bytes);
    expect(statSync(active).size).toBe(bytes);
  });

  it('keeps exactly one complete untruncated record per file at a one-byte limit', () => {
    const older = { event: 'watchdog-abort', sessionId: 'older-session', reason: 'stuck' };
    const newer = { event: 'watchdog-abort', sessionId: 'newer-session', reason: 'absolute-timeout' };
    const olderLine = expectedLine('warn', T0, older);
    const newerLine = expectedLine('warn', T1, newer);
    const active = join(root, 'health.jsonl');
    const archive = join(root, 'health.1.jsonl');
    const writer = createHealthWriter(root, configFor('health.jsonl', 1));

    writeAt(T0, writer, 'warn', older);
    writeAt(T1, writer, 'warn', newer);

    const archived = readFileSync(archive, 'utf8');
    const current = readFileSync(active, 'utf8');
    expect(archived).toBe(olderLine);
    expect(current).toBe(newerLine);
    expect(archived.endsWith('\n')).toBe(true);
    expect(current.endsWith('\n')).toBe(true);
    expect(archived.slice(0, -1).includes('\n')).toBe(false);
    expect(current.slice(0, -1).includes('\n')).toBe(false);
    expect(JSON.parse(archived).sessionId).toBe('older-session');
    expect(JSON.parse(current).sessionId).toBe('newer-session');
  });

  it('writes an oversized record intact into a fresh active file and rotates it on the next append', () => {
    const fitting = { event: 'watchdog-quiet', sessionId: 'fitting', silentMs: 1 };
    const oversized = {
      event: 'watchdog-abort',
      sessionId: 'oversized',
      reason: 'stuck',
      detail: 'x'.repeat(256),
    };
    const next = { event: 'watchdog-quiet', sessionId: 'next', silentMs: 2 };
    const fittingLine = expectedLine('debug', T0, fitting);
    const oversizedLine = expectedLine('warn', T1, oversized);
    const nextLine = expectedLine('debug', T2, next);
    const limit = Buffer.byteLength(fittingLine, 'utf8');
    expect(Buffer.byteLength(oversizedLine, 'utf8')).toBeGreaterThan(limit);
    const active = join(root, 'health.jsonl');
    const archive = join(root, 'health.1.jsonl');
    const writer = createHealthWriter(root, configFor('health.jsonl', limit));

    writeAt(T0, writer, 'debug', fitting);
    expect(readFileSync(active, 'utf8')).toBe(fittingLine);
    expect(existsSync(archive)).toBe(false);

    writeAt(T1, writer, 'warn', oversized);
    expect(readFileSync(archive, 'utf8')).toBe(fittingLine);
    expect(readFileSync(active, 'utf8')).toBe(oversizedLine);
    expect(statSync(active).size).toBeGreaterThan(limit);

    writeAt(T2, writer, 'debug', next);
    expect(readFileSync(archive, 'utf8')).toBe(oversizedLine);
    expect(readFileSync(active, 'utf8')).toBe(nextLine);
  });

  it('replaces the old archive on a second rotation and keeps only active and .1', () => {
    const records = [
      { level: 'warn', timestamp: T0, entry: { event: 'watchdog-abort', sessionId: 'one', reason: 'stuck' } },
      { level: 'warn', timestamp: T1, entry: { event: 'watchdog-abort', sessionId: 'two', reason: 'stuck' } },
      { level: 'warn', timestamp: T2, entry: { event: 'watchdog-abort', sessionId: 'three', reason: 'stuck' } },
    ];
    const lines = records.map(record => expectedLine(record.level, record.timestamp, record.entry));
    const writer = createHealthWriter(root, configFor('health.jsonl', 1));

    for (const record of records) writeAt(record.timestamp, writer, record.level, record.entry);

    expect(readFileSync(join(root, 'health.1.jsonl'), 'utf8')).toBe(lines[1]);
    expect(readFileSync(join(root, 'health.jsonl'), 'utf8')).toBe(lines[2]);
    expect(existsSync(join(root, 'health.2.jsonl'))).toBe(false);
    expect(readdirSync(root).sort()).toEqual(['health.1.jsonl', 'health.jsonl']);
  });

  it('does not rotate a symlinked log path and appends to its target', () => {
    const initial = '{"existing":true}\n';
    const target = join(root, 'target.jsonl');
    writeFileSync(target, initial);
    const link = join(root, 'health.jsonl');
    symlinkSync('target.jsonl', link);
    const entry = { event: 'watchdog-quiet', sessionId: 'symlink-session', silentMs: 5 };
    const line = expectedLine('debug', T0, entry);
    const writer = createHealthWriter(root, configFor('health.jsonl', 1));

    expect(() => writeAt(T0, writer, 'debug', entry)).not.toThrow();

    expect(lstatSync(link).isSymbolicLink()).toBe(true);
    expect(readlinkSync(link)).toBe('target.jsonl');
    expect(existsSync(join(root, 'health.1.jsonl'))).toBe(false);
    expect(readFileSync(target, 'utf8')).toBe(initial + line);
  });

  it('still appends without throwing when renaming to the archive path fails', () => {
    const initial = '{"existing":true}\n';
    const active = join(root, 'health.jsonl');
    writeFileSync(active, initial);
    const archive = join(root, 'health.1.jsonl');
    mkdirSync(archive);
    writeFileSync(join(archive, 'keep'), 'sentinel');
    const entry = { event: 'watchdog-abort', sessionId: 'rename-failure', reason: 'stuck' };
    const line = expectedLine('warn', T0, entry);
    const writer = createHealthWriter(root, configFor('health.jsonl', 1));

    expect(() => writeAt(T0, writer, 'warn', entry)).not.toThrow();

    expect(readFileSync(active, 'utf8')).toBe(initial + line);
    expect(statSync(archive).isDirectory()).toBe(true);
    expect(readFileSync(join(archive, 'keep'), 'utf8')).toBe('sentinel');
  });

  it('adopts a pre-existing oversized log as the archive until the next rotation replaces it', () => {
    const legacy = Buffer.from('{"legacy":"old"}\n'.repeat(50), 'utf8');
    const active = join(root, 'health.jsonl');
    const archive = join(root, 'health.1.jsonl');
    writeFileSync(active, legacy);
    const first = { event: 'watchdog-abort', sessionId: 'after-legacy-one', reason: 'stuck' };
    const second = { event: 'watchdog-abort', sessionId: 'after-legacy-two', reason: 'stuck' };
    const firstLine = expectedLine('warn', T0, first);
    const secondLine = expectedLine('warn', T1, second);
    const limit = Buffer.byteLength(firstLine, 'utf8');
    expect(legacy.byteLength).toBeGreaterThan(limit);
    const writer = createHealthWriter(root, configFor('health.jsonl', limit));

    writeAt(T0, writer, 'warn', first);
    expect(readFileSync(archive)).toEqual(legacy);
    expect(readFileSync(active, 'utf8')).toBe(firstLine);
    expect(statSync(archive).size).toBe(legacy.byteLength);

    writeAt(T1, writer, 'warn', second);
    expect(readFileSync(archive, 'utf8')).toBe(firstLine);
    expect(readFileSync(active, 'utf8')).toBe(secondLine);
  });

  it('derives rotated sibling paths with extname for custom and extensionless paths', () => {
    const cases = [
      { logPath: 'health.jsonl', archivePath: 'health.1.jsonl' },
      { logPath: 'health', archivePath: 'health.1' },
      { logPath: 'custom/health.jsonl', archivePath: 'custom/health.1.jsonl' },
      { logPath: 'logs/health', archivePath: 'logs/health.1' },
    ];
    const entry = { event: 'watchdog-quiet', sessionId: 'path-session', silentMs: 5 };
    const line = expectedLine('debug', T0, entry);

    cases.forEach(({ logPath, archivePath }, index) => {
      const caseRoot = join(root, `case-${index}`);
      const writer = createHealthWriter(caseRoot, configFor(logPath, 1));

      writeAt(T0, writer, 'debug', entry);
      writeAt(T0, writer, 'debug', entry);

      expect(readFileSync(join(caseRoot, archivePath), 'utf8')).toBe(line);
      expect(readFileSync(join(caseRoot, logPath), 'utf8')).toBe(line);
    });
  });
});
