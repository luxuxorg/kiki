import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import {
  createCandidate,
  readGit,
  type Candidate,
} from '../../src/release-candidate';
import { applyCandidate } from '../../src/release-apply';
import {
  createReleaseFixture,
  fixtureRunner,
  type ReleaseFixture,
} from '../helpers/release-fixture';

const TARGET_FILES = ['package.json', 'package-lock.json', 'src/cli/config.ts', 'CHANGELOG.md'];
const NEXT = '2.3.0';
const DATE = '2026-11-04';
const NEXT_PACKAGE = `${JSON.stringify(
  { name: 'kiki', version: NEXT, type: 'module', scripts: { test: 'vitest run' } },
  null,
  2,
)}\n`;
const NEXT_LOCK = `${JSON.stringify(
  {
    name: 'kiki',
    version: NEXT,
    lockfileVersion: 3,
    packages: { '': { name: 'kiki', version: NEXT } },
  },
  null,
  2,
)}\n`;
const NEXT_CONFIG = `export const KIKI_VERSION = '${NEXT}';\n`;
const NEXT_CHANGELOG = `# Changelog\n\n## [Unreleased]\n\n## [${NEXT}] — ${DATE}\n\n### Added\n- Release apply fixture.\n`;

interface EntryState {
  type: 'file' | 'directory' | 'symlink' | 'other' | 'absent';
  mode?: number;
  hash?: string;
  target?: string;
}

let fixture: ReleaseFixture;
let originalTmp: string | undefined;
let testTmp: string;
let candidates: Candidate[];

beforeEach(() => {
  originalTmp = process.env.TMPDIR;
  testTmp = mkdtempSync(join(tmpdir(), 'kiki-apply-test-'));
  process.env.TMPDIR = testTmp;
  candidates = [];
  fixture = createReleaseFixture();
});

afterEach(async () => {
  for (const candidate of candidates) {
    try {
      await candidate.dispose();
    } catch {
      // Test teardown only; failure paths assert retention explicitly.
    }
  }
  fixture.cleanup();
  if (originalTmp === undefined) delete process.env.TMPDIR;
  else process.env.TMPDIR = originalTmp;
  rmSync(testTmp, { recursive: true, force: true });
});

async function trackedPaths(): Promise<string[]> {
  const raw = await readGit(fixtureRunner, fixture.checkout, 'ls-files', ['-z']);
  return raw.split('\0').filter(Boolean);
}

async function newCandidate(exclude: string[] = []): Promise<Candidate> {
  const tracked = (await trackedPaths()).filter(path => !exclude.includes(path));
  const candidate = await createCandidate(fixture.checkout, tracked);
  candidates.push(candidate);
  return candidate;
}

async function transformCandidate(candidate: Candidate): Promise<void> {
  await writeFile(join(candidate.root, 'package.json'), NEXT_PACKAGE);
  await writeFile(join(candidate.root, 'package-lock.json'), NEXT_LOCK);
  await writeFile(join(candidate.root, 'src/cli/config.ts'), NEXT_CONFIG);
  await writeFile(join(candidate.root, 'CHANGELOG.md'), NEXT_CHANGELOG);
}

function hash(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function entryState(absolute: string): EntryState {
  let info;
  try {
    info = lstatSync(absolute);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { type: 'absent' };
    throw error;
  }
  if (info.isSymbolicLink()) {
    return { type: 'symlink', mode: info.mode & 0o777 };
  }
  if (info.isDirectory()) {
    return { type: 'directory', mode: info.mode & 0o777 };
  }
  if (info.isFile()) {
    return { type: 'file', mode: info.mode & 0o777, hash: hash(readFileSync(absolute)) };
  }
  return { type: 'other', mode: info.mode & 0o777 };
}

function treeState(root: string): Record<string, EntryState> {
  const state: Record<string, EntryState> = {};
  const visit = (absolute: string, relativePath: string): void => {
    const info = lstatSync(absolute);
    if (info.isSymbolicLink()) {
      state[relativePath] = { type: 'symlink', mode: info.mode & 0o777 };
      return;
    }
    state[relativePath] = {
      type: info.isDirectory() ? 'directory' : info.isFile() ? 'file' : 'other',
      mode: info.mode & 0o777,
      ...(info.isFile() ? { hash: hash(readFileSync(absolute)) } : {}),
    };
    if (info.isDirectory()) {
      for (const name of readdirSync(absolute).sort()) {
        visit(join(absolute, name), relativePath === '' ? name : `${relativePath}/${name}`);
      }
    }
  };
  visit(root, '');
  return state;
}

function checkoutState(): {
  targets: Record<string, EntryState>;
  dist: Record<string, EntryState> | null;
  sentinels: Record<string, string>;
} {
  const dist = join(fixture.checkout, 'dist');
  return {
    targets: Object.fromEntries(
      TARGET_FILES.map(relativePath => [relativePath, entryState(join(fixture.checkout, relativePath))]),
    ),
    dist: existsSync(dist) ? treeState(dist) : null,
    sentinels: {
      ignored: fixture.read('ignored-sentinel.txt').toString(),
      untracked: fixture.read('untracked-sentinel.txt').toString(),
      env: fixture.read('.env').toString(),
      routing: fixture.read('.agentic/routing_log.jsonl').toString(),
      cache: fixture.read('.agentic/cache/cache-sentinel').toString(),
      tmp: fixture.read('tmp/build.log').toString(),
      dependency: fixture.read('node_modules/fake-dep/index.js').toString(),
    },
  };
}

async function failure(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error('EXPECTED_APPLY_TO_FAIL');
}

function backupDirectories(candidate: Candidate): string[] {
  return readdirSync(candidate.runRoot)
    .filter(name => name.startsWith('apply-backup-'))
    .map(name => join(candidate.runRoot, name));
}

async function readCheckout(relativePath: string): Promise<Buffer> {
  return readFile(join(fixture.checkout, relativePath));
}

function expectRestored(before: ReturnType<typeof checkoutState>): void {
  expect(checkoutState()).toEqual(before);
}

describe('applyCandidate success', () => {
  it('applies four targets and preserves unrelated source', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    fixture.write('dist/keep.js', 'export const KEEP = true;\n');
    chmodSync(join(fixture.checkout, 'package.json'), 0o600);
    chmodSync(join(fixture.checkout, 'src/cli/config.ts'), 0o640);
    const before = checkoutState();
    const writes: string[] = [];

    const result = await applyCandidate(fixture.checkout, candidate, {
      afterWrite: async relativePath => {
        writes.push(relativePath);
      },
    });

    expect(writes).toEqual(TARGET_FILES);
    expect(resolve(result.backupRoot).startsWith(resolve(candidate.runRoot) + sep)).toBe(true);
    expect(existsSync(result.backupRoot)).toBe(false);

    expect((await readCheckout('package.json')).equals(Buffer.from(NEXT_PACKAGE))).toBe(true);
    expect((await readCheckout('package-lock.json')).equals(Buffer.from(NEXT_LOCK))).toBe(true);
    expect((await readCheckout('src/cli/config.ts')).equals(Buffer.from(NEXT_CONFIG))).toBe(true);
    expect((await readCheckout('CHANGELOG.md')).equals(Buffer.from(NEXT_CHANGELOG))).toBe(true);
    expect(statSync(join(fixture.checkout, 'package.json')).mode & 0o777).toBe(0o600);
    expect(statSync(join(fixture.checkout, 'src/cli/config.ts')).mode & 0o777).toBe(0o640);

    expect(checkoutState().dist).toEqual(before.dist);
    expect(checkoutState().sentinels).toEqual(before.sentinels);
    expect(readdirSync(fixture.checkout).filter(name => name.startsWith('.kiki-apply-'))).toEqual([]);
  });

  it('applies an absent target with the candidate mode', async () => {
    const candidate = await newCandidate(['CHANGELOG.md']);
    await transformCandidate(candidate);
    chmodSync(join(candidate.root, 'CHANGELOG.md'), 0o600);
    fixture.remove('CHANGELOG.md');

    await applyCandidate(fixture.checkout, candidate);

    expect((await readCheckout('CHANGELOG.md')).equals(Buffer.from(NEXT_CHANGELOG))).toBe(true);
    expect(statSync(join(fixture.checkout, 'CHANGELOG.md')).mode & 0o777).toBe(0o600);
  });
});

describe('apply rollback on injected failures', () => {
  it.each(TARGET_FILES)('restores every target when writing %s fails', async target => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    chmodSync(join(fixture.checkout, 'package.json'), 0o600);
    chmodSync(join(fixture.checkout, 'src/cli/config.ts'), 0o640);
    const before = checkoutState();

    const error = await failure(
      applyCandidate(fixture.checkout, candidate, {
        afterWrite: async relativePath => {
          if (relativePath === target) throw new Error(`INJECT_WRITE:${target}`);
        },
      }),
    );

    expect(error.message).toContain(`INJECT_WRITE:${target}`);
    expect(error.message).toMatch(/restored/i);
    const backups = backupDirectories(candidate);
    expect(backups).toHaveLength(1);
    expect(error.message).toContain(backups[0]);
    expect(existsSync(backups[0])).toBe(true);
    expectRestored(before);
  });

  it('restores when post-apply verification finds a corrupted target byte', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    const before = checkoutState();

    const error = await failure(
      applyCandidate(fixture.checkout, candidate, {
        beforeVerify: async () => {
          await writeFile(join(fixture.checkout, 'package.json'), 'CORRUPTED_BY_HOOK\n');
        },
      }),
    );

    expect(error.message).toMatch(/verification/i);
    expect(error.message).toMatch(/restored/i);
    expect(backupDirectories(candidate)).toHaveLength(1);
    expectRestored(before);
  });

  it('restores when post-apply verification finds a corrupted target mode', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    chmodSync(join(fixture.checkout, 'package.json'), 0o640);
    const before = checkoutState();
    expect(before.targets['package.json'].mode).toBe(0o640);

    const error = await failure(
      applyCandidate(fixture.checkout, candidate, {
        beforeVerify: async () => {
          await chmod(join(fixture.checkout, 'package.json'), 0o600);
        },
      }),
    );

    expect(error.message).toMatch(/verification/i);
    expect(error.message).toMatch(/mode/i);
    expect(error.message).toMatch(/restored/i);
    expect(backupDirectories(candidate)).toHaveLength(1);
    expectRestored(before);
  });

  it('removes a target that was absent before apply when a later step fails', async () => {
    const candidate = await newCandidate(['CHANGELOG.md']);
    await transformCandidate(candidate);
    fixture.remove('CHANGELOG.md');
    const before = checkoutState();
    expect(before.targets['CHANGELOG.md'].type).toBe('absent');

    const error = await failure(
      applyCandidate(fixture.checkout, candidate, {
        beforeVerify: async () => {
          throw new Error('INJECT_AFTER_TARGETS');
        },
      }),
    );

    expect(error.message).toMatch(/restored/i);
    expectRestored(before);
    expect(existsSync(join(fixture.checkout, 'CHANGELOG.md'))).toBe(false);
  });
});

describe('apply preconditions and refusal', () => {
  it('refuses concurrent target edits since candidate validation without overwriting them', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    fixture.write('package.json', 'CONCURRENT_TARGET_EDIT\n');
    const before = checkoutState();

    const error = await failure(applyCandidate(fixture.checkout, candidate));

    expect(error.message).toMatch(/changed|concurrent/i);
    expectRestored(before);
    expect(backupDirectories(candidate)).toHaveLength(0);
  });

  it('rechecks each target immediately before writing and preserves a later external target edit', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    const before = checkoutState();
    let injected = false;

    const error = await failure(
      applyCandidate(fixture.checkout, candidate, {
        afterWrite: async relativePath => {
          if (!injected && relativePath === 'package.json') {
            injected = true;
            fixture.write('CHANGELOG.md', 'EXTERNAL_LATER_EDIT\n');
          }
        },
      }),
    );

    expect(error.message).toMatch(/changed|concurrent/i);
    expect(error.message).toContain('CHANGELOG.md');
    expect(error.message).toMatch(/target writes restored/i);
    expect(backupDirectories(candidate)).toHaveLength(1);
    const after = checkoutState();
    expect(fixture.read('CHANGELOG.md').toString()).toBe('EXTERNAL_LATER_EDIT\n');
    expect(after.targets['package.json']).toEqual(before.targets['package.json']);
    expect(after.targets['package-lock.json']).toEqual(before.targets['package-lock.json']);
    expect(after.targets['src/cli/config.ts']).toEqual(before.targets['src/cli/config.ts']);
    expect(after.dist).toEqual(before.dist);
    expect(after.sentinels).toEqual(before.sentinels);
  });

  it('refuses a symlinked target without following or overwriting its target', async () => {
    const candidate = await newCandidate(['package.json']);
    await transformCandidate(candidate);
    fixture.remove('package.json');
    fixture.write('outside-target.txt', 'OUTSIDE_TARGET\n');
    fixture.symlink('../outside-target.txt', 'package.json');
    const before = checkoutState();

    const error = await failure(applyCandidate(fixture.checkout, candidate));

    expect(error.message).toMatch(/symlink|link|unsafe/i);
    expect(fixture.read('outside-target.txt').toString()).toBe('OUTSIDE_TARGET\n');
    expectRestored(before);
    expect(backupDirectories(candidate)).toHaveLength(0);
  });

  it('leaves source unchanged when the run-owned backup cannot be created', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    const before = checkoutState();
    chmodSync(candidate.runRoot, 0o555);

    try {
      const error = await failure(applyCandidate(fixture.checkout, candidate));
      expect(error.message).toMatch(/apply failed before writing|permission|EACCES/i);
    } finally {
      chmodSync(candidate.runRoot, 0o755);
    }

    expectRestored(before);
  });

  it('leaves source unchanged when a pre-write snapshot cannot be read', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    const originalPackage = readFileSync(join(fixture.checkout, 'package.json'));
    const originalLock = readFileSync(join(fixture.checkout, 'package-lock.json'));
    chmodSync(join(fixture.checkout, 'package-lock.json'), 0o000);

    try {
      const error = await failure(applyCandidate(fixture.checkout, candidate));
      expect(error.message).toMatch(/cannot read|unreadable|permission|EACCES/i);
    } finally {
      chmodSync(join(fixture.checkout, 'package-lock.json'), 0o644);
    }

    expect(readFileSync(join(fixture.checkout, 'package.json')).equals(originalPackage)).toBe(true);
    expect(readFileSync(join(fixture.checkout, 'package-lock.json')).equals(originalLock)).toBe(true);
    expect(backupDirectories(candidate)).toHaveLength(0);
  });
});

describe('rollback failure reporting', () => {
  const maybeIt = process.getuid?.() === 0 ? it.skip : it;

  maybeIt('reports a truthful rollback failure, retains the backup and never claims restoration', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);
    const originalPackage = readFileSync(join(fixture.checkout, 'package.json'));

    let error: Error;
    try {
      error = await failure(
        applyCandidate(fixture.checkout, candidate, {
          beforeVerify: async () => {
            chmodSync(fixture.checkout, 0o555);
            writeFileSync(join(fixture.checkout, 'package.json'), 'CORRUPTED_BEFORE_ROLLBACK\n');
          },
        }),
      );
    } finally {
      chmodSync(fixture.checkout, 0o755);
    }

    expect(error.message).toMatch(/rollback failed|manual recovery/i);
    expect(error.message).not.toMatch(/checkout restored/i);
    const backups = backupDirectories(candidate);
    expect(backups).toHaveLength(1);
    expect(error.message).toContain(backups[0]);
    expect(existsSync(backups[0])).toBe(true);
    expect(readFileSync(join(backups[0], 'targets/package.json')).equals(originalPackage)).toBe(true);
  });
});

describe('rollback verification failure reporting', () => {
  it('fails truthfully when the retained backup cannot restore verified bytes', async () => {
    const candidate = await newCandidate();
    await transformCandidate(candidate);

    const error = await failure(
      applyCandidate(fixture.checkout, candidate, {
        beforeVerify: async () => {
          const backups = backupDirectories(candidate);
          expect(backups).toHaveLength(1);
          await writeFile(join(backups[0], 'targets/package.json'), 'CORRUPTED_BACKUP\n');
          await writeFile(join(fixture.checkout, 'package.json'), 'FORCE_VERIFY_FAILURE\n');
        },
      }),
    );

    expect(error.message).toMatch(/rollback failed/i);
    expect(error.message).toMatch(/rollback verification failed/i);
    expect(error.message).toMatch(/manual recovery/i);
    expect(error.message).not.toMatch(/checkout restored/i);
    const backups = backupDirectories(candidate);
    expect(backups).toHaveLength(1);
    expect(error.message).toContain(backups[0]);
    expect(existsSync(backups[0])).toBe(true);
  });
});

describe('source safety invariants', () => {
  it('keeps apply free of production git writers and subprocess runners', () => {
    const source = readFileSync(new URL('../../src/release-apply.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/node:child_process|execFile|spawnSync|\bspawn\(|readGit\(/);
    expect(source).not.toMatch(/scanDistCollisions/);
    expect(source).toMatch(/export async function applyCandidate/);
  });
});
