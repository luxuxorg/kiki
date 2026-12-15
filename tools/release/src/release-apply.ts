import { createHash, randomBytes } from 'node:crypto';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import type { Candidate, TreeSnapshot } from './release-candidate.js';

export interface ApplyHooks {
  /** Test-only injection point, called after a target file is written. */
  afterWrite?: (relativePath: string) => Promise<void>;
  /** Test-only injection point, called after all writes and before verification. */
  beforeVerify?: () => Promise<void>;
}

export interface ApplyResult {
  backupRoot: string;
}

const TARGET_FILES = ['package.json', 'package-lock.json', 'src/cli/config.ts', 'CHANGELOG.md'] as const;
const TARGET_FILE_SET = new Set<string>(TARGET_FILES);

interface TargetPresentState {
  present: true;
  mode: number;
  absolute: string;
}

type TargetState = { present: false } | TargetPresentState;

interface BackupFileState {
  present: boolean;
  mode?: number;
  sha256?: string;
}

interface BackupManifest {
  targets: Record<string, BackupFileState>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isWithin(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function hashBytes(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function summarizePaths(paths: string[]): string {
  const unique = [...new Set(paths)].sort();
  const shown = unique.slice(0, 20).join(', ');
  return unique.length > 20 ? `${shown}, ... (${unique.length} total)` : shown;
}

function safeJoin(root: string, relativePath: string): string {
  if (
    typeof relativePath !== 'string' ||
    relativePath === '' ||
    relativePath.includes('\0') ||
    isAbsolute(relativePath) ||
    relativePath.split('/').includes('..')
  ) {
    throw new Error(`release: unsafe relative path '${String(relativePath)}'.`);
  }
  const absolute = join(root, ...relativePath.split('/'));
  if (!isWithin(root, absolute) || absolute === root) {
    throw new Error(`release: path '${relativePath}' escapes the release root.`);
  }
  return absolute;
}

async function resolveCheckoutRoot(checkout: string): Promise<string> {
  if (typeof checkout !== 'string' || checkout === '') {
    throw new Error('release: apply requires a non-empty checkout path.');
  }
  const resolved = resolve(checkout);
  let info;
  try {
    info = await lstat(resolved);
  } catch {
    throw new Error(`release: checkout '${checkout}' does not exist.`);
  }
  if (!info.isDirectory() && !info.isSymbolicLink()) {
    throw new Error(`release: checkout '${checkout}' is not a directory.`);
  }
  const real = await realpath(resolved);
  const realInfo = await lstat(real);
  if (!realInfo.isDirectory()) {
    throw new Error(`release: checkout '${checkout}' is not a directory.`);
  }
  return real;
}

async function inspectTargetPath(root: string, relativePath: string): Promise<TargetState> {
  if (!TARGET_FILE_SET.has(relativePath)) {
    throw new Error(`release: '${relativePath}' is not an apply target.`);
  }
  const segments = relativePath.split('/');
  let absolute = root;
  for (let index = 0; index < segments.length; index++) {
    absolute = join(absolute, segments[index]);
    let info;
    try {
      info = await lstat(absolute);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      if (index < segments.length - 1) {
        throw new Error(`release: target parent directory is missing for '${relativePath}'.`);
      }
      return { present: false };
    }
    if (info.isSymbolicLink()) {
      throw new Error(`release: refusing symlinked target '${relativePath}'; apply never follows links.`);
    }
    if (index < segments.length - 1) {
      if (!info.isDirectory()) {
        throw new Error(`release: target parent for '${relativePath}' is not a directory.`);
      }
      continue;
    }
    if (!info.isFile()) {
      throw new Error(`release: target '${relativePath}' is not a regular file.`);
    }
    return { present: true, mode: info.mode & 0o777, absolute };
  }
  throw new Error(`release: target '${relativePath}' could not be inspected.`);
}

async function assertSafeTargetParent(root: string, relativePath: string): Promise<void> {
  const segments = relativePath.split('/');
  let absolute = root;
  for (let index = 0; index < segments.length - 1; index++) {
    absolute = join(absolute, segments[index]);
    let info;
    try {
      info = await lstat(absolute);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`release: target parent directory is missing for '${relativePath}'.`);
      }
      throw error;
    }
    if (info.isSymbolicLink()) {
      throw new Error(`release: refusing symlinked target parent for '${relativePath}'.`);
    }
    if (!info.isDirectory()) {
      throw new Error(`release: target parent for '${relativePath}' is not a directory.`);
    }
  }
}

async function collectTargetFiles(root: string): Promise<{
  files: Map<string, Buffer>;
  targetModes: Map<string, number>;
}> {
  const files = new Map<string, Buffer>();
  const targetModes = new Map<string, number>();

  for (const relativePath of TARGET_FILES) {
    const state = await inspectTargetPath(root, relativePath);
    if (!state.present) continue;
    let data: Buffer;
    try {
      data = await readFile(state.absolute);
    } catch (error) {
      throw new Error(`release: cannot read current source file '${relativePath}': ${errorMessage(error)}`);
    }
    files.set(relativePath, data);
    targetModes.set(relativePath, state.mode);
  }

  return { files, targetModes };
}

function expectedWriteSet(before: TreeSnapshot): Map<string, Buffer> {
  if (!(before instanceof Map)) {
    throw new Error('release: candidate snapshot is missing; refusing apply.');
  }
  const expected = new Map<string, Buffer>();
  for (const [relativePath, data] of before) {
    if (typeof relativePath !== 'string' || !Buffer.isBuffer(data)) {
      throw new Error('release: candidate snapshot contains an invalid entry; refusing apply.');
    }
    if (TARGET_FILE_SET.has(relativePath)) {
      expected.set(relativePath, data);
    }
  }
  return expected;
}

function assertSourceUnchanged(
  expected: Map<string, Buffer>,
  current: Map<string, Buffer>,
  phase: string,
): void {
  const paths = new Set<string>([...expected.keys(), ...current.keys()]);
  const changed: string[] = [];
  for (const relativePath of [...paths].sort()) {
    const expectedBytes = expected.get(relativePath);
    const currentBytes = current.get(relativePath);
    if (
      expectedBytes === undefined ||
      currentBytes === undefined ||
      !expectedBytes.equals(currentBytes)
    ) {
      changed.push(relativePath);
    }
  }
  if (changed.length > 0) {
    throw new Error(
      `release: source changed ${phase} for ${summarizePaths(changed)}; refusing to overwrite concurrent edits.`,
    );
  }
}

async function assertTargetUnchanged(
  root: string,
  relativePath: string,
  expected: Map<string, Buffer>,
  initialModes: Map<string, number>,
): Promise<TargetState> {
  const expectedBytes = expected.get(relativePath);
  const state = await inspectTargetPath(root, relativePath);
  if (expectedBytes === undefined) {
    if (state.present) {
      throw new Error(
        `release: source changed immediately before writing '${relativePath}'; refusing to overwrite concurrent edits.`,
      );
    }
    return state;
  }
  if (!state.present) {
    throw new Error(
      `release: source changed immediately before writing '${relativePath}'; refusing to overwrite concurrent edits.`,
    );
  }
  let currentBytes: Buffer;
  try {
    currentBytes = await readFile(state.absolute);
  } catch (error) {
    throw new Error(
      `release: cannot read current source file '${relativePath}': ${errorMessage(error)}`,
    );
  }
  if (!currentBytes.equals(expectedBytes)) {
    throw new Error(
      `release: source changed immediately before writing '${relativePath}'; refusing to overwrite concurrent edits.`,
    );
  }
  const initialMode = initialModes.get(relativePath);
  if (initialMode !== undefined && state.mode !== initialMode) {
    throw new Error(
      `release: target mode changed immediately before writing '${relativePath}'; refusing to overwrite concurrent edits.`,
    );
  }
  return state;
}

async function resolveCandidateRoot(candidate: Candidate): Promise<string> {
  if (candidate === null || typeof candidate !== 'object') {
    throw new Error('release: candidate is required for apply.');
  }
  if (typeof candidate.root !== 'string' || typeof candidate.runRoot !== 'string') {
    throw new Error('release: candidate roots are invalid; refusing apply.');
  }
  if (!(candidate.before instanceof Map) || !Array.isArray(candidate.tracked)) {
    throw new Error('release: candidate snapshot is invalid; refusing apply.');
  }
  const resolved = resolve(candidate.root);
  const real = await realpath(resolved);
  const info = await lstat(real);
  if (!info.isDirectory()) {
    throw new Error('release: candidate root is not a directory; refusing apply.');
  }
  return real;
}

async function createBackupRoot(candidate: Candidate, checkoutRoot: string): Promise<string> {
  const runRoot = resolve(candidate.runRoot);
  const real = await realpath(runRoot);
  const info = await lstat(real);
  if (!info.isDirectory()) {
    throw new Error('release: candidate run root is not a directory; refusing apply.');
  }
  if (isWithin(checkoutRoot, real)) {
    throw new Error('release: candidate run root is inside the checkout; refusing apply.');
  }
  const backupRoot = await mkdtemp(join(real, 'apply-backup-'));
  if (!isWithin(real, backupRoot)) {
    throw new Error('release: backup root escaped the run-owned temporary root.');
  }
  return backupRoot;
}

async function writeBackup(
  root: string,
  backupRoot: string,
): Promise<BackupManifest> {
  const manifest: BackupManifest = { targets: {} };

  for (const relativePath of TARGET_FILES) {
    const state = await inspectTargetPath(root, relativePath);
    if (!state.present) {
      manifest.targets[relativePath] = { present: false };
      continue;
    }
    let data: Buffer;
    try {
      data = await readFile(state.absolute);
    } catch (error) {
      throw new Error(`release: cannot read target '${relativePath}' for backup: ${errorMessage(error)}`);
    }
    const destination = safeJoin(join(backupRoot, 'targets'), relativePath);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, data);
    await chmod(destination, state.mode);
    manifest.targets[relativePath] = {
      present: true,
      mode: state.mode,
      sha256: hashBytes(data),
    };
  }

  await writeFile(join(backupRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

async function writeAtomicFile(
  root: string,
  relativePath: string,
  data: Buffer,
  mode: number,
): Promise<void> {
  await assertSafeTargetParent(root, relativePath);
  const absolute = safeJoin(root, relativePath);
  const parent = dirname(absolute);
  const parentInfo = await lstat(parent);
  if (parentInfo.isSymbolicLink() || !parentInfo.isDirectory()) {
    throw new Error(`release: target parent for '${relativePath}' is not a safe directory.`);
  }
  const temporary = join(
    parent,
    `.${basename(absolute)}.kiki-apply-${randomBytes(6).toString('hex')}.tmp`,
  );
  let handle: Awaited<ReturnType<typeof open>> | undefined;
  try {
    handle = await open(temporary, 'wx', 0o600);
    await handle.writeFile(data);
    await handle.sync();
    await handle.close();
    handle = undefined;
    await chmod(temporary, mode);
    await rename(temporary, absolute);
  } catch (error) {
    if (handle !== undefined) {
      try {
        await handle.close();
      } catch {
        // Preserve the original write failure.
      }
    }
    try {
      await rm(temporary, { force: true });
    } catch {
      // Preserve the original write failure.
    }
    throw error;
  }
}

async function readCandidateFile(
  candidateRoot: string,
  relativePath: string,
): Promise<{ data: Buffer; mode: number }> {
  const absolute = safeJoin(candidateRoot, relativePath);
  let info;
  try {
    info = await lstat(absolute);
  } catch {
    throw new Error(`release: candidate file '${relativePath}' is missing; refusing apply.`);
  }
  if (info.isSymbolicLink()) {
    throw new Error(`release: candidate file '${relativePath}' is a symlink; refusing apply.`);
  }
  if (!info.isFile()) {
    throw new Error(`release: candidate file '${relativePath}' is not a regular file.`);
  }
  try {
    return { data: await readFile(absolute), mode: info.mode & 0o777 };
  } catch (error) {
    throw new Error(`release: candidate file '${relativePath}' is unreadable: ${errorMessage(error)}`);
  }
}

async function verifyApplied(
  root: string,
  candidateRoot: string,
  manifest: BackupManifest,
): Promise<void> {
  const problems: string[] = [];

  for (const relativePath of TARGET_FILES) {
    const expected = await readCandidateFile(candidateRoot, relativePath);
    let state: TargetState;
    try {
      state = await inspectTargetPath(root, relativePath);
    } catch (error) {
      problems.push(`${relativePath}: ${errorMessage(error)}`);
      continue;
    }
    if (!state.present) {
      problems.push(`${relativePath}: missing after apply`);
      continue;
    }
    let actual: Buffer;
    try {
      actual = await readFile(state.absolute);
    } catch (error) {
      problems.push(`${relativePath}: unreadable after apply (${errorMessage(error)})`);
      continue;
    }
    if (!actual.equals(expected.data)) {
      problems.push(`${relativePath}: bytes differ from candidate`);
    }
    const backedUpTarget = manifest.targets[relativePath];
    if (backedUpTarget === undefined) {
      problems.push(`${relativePath}: backup mode policy is missing`);
      continue;
    }
    const expectedMode = backedUpTarget.present ? backedUpTarget.mode : expected.mode;
    if (expectedMode !== undefined && state.mode !== expectedMode) {
      problems.push(`${relativePath}: mode differs after apply`);
    }
  }

  if (problems.length > 0) {
    throw new Error(`release: post-apply verification failed: ${summarizePaths(problems)}`);
  }
}

async function verifyRestoration(
  root: string,
  manifest: BackupManifest,
  restoredTargets: Set<string>,
): Promise<void> {
  const problems: string[] = [];

  for (const relativePath of TARGET_FILES) {
    if (!restoredTargets.has(relativePath)) continue;
    const expected = manifest.targets[relativePath];
    if (expected === undefined) {
      problems.push(`${relativePath}: backup state missing`);
      continue;
    }
    let state: TargetState;
    try {
      state = await inspectTargetPath(root, relativePath);
    } catch (error) {
      problems.push(`${relativePath}: ${errorMessage(error)}`);
      continue;
    }
    if (!expected.present) {
      if (state.present) problems.push(`${relativePath}: should be absent after restore`);
      continue;
    }
    if (!state.present) {
      problems.push(`${relativePath}: missing after restore`);
      continue;
    }
    if (expected.mode !== state.mode) {
      problems.push(`${relativePath}: mode differs after restore`);
    }
    let actual: Buffer;
    try {
      actual = await readFile(state.absolute);
    } catch (error) {
      problems.push(`${relativePath}: unreadable after restore (${errorMessage(error)})`);
      continue;
    }
    if (expected.sha256 !== hashBytes(actual)) {
      problems.push(`${relativePath}: bytes differ after restore`);
    }
  }

  if (problems.length > 0) {
    throw new Error(`release: rollback verification failed: ${summarizePaths(problems)}`);
  }
}

async function restoreFromBackup(
  root: string,
  backupRoot: string,
  manifest: BackupManifest,
  restoredTargets: Set<string>,
): Promise<void> {
  for (const relativePath of TARGET_FILES) {
    if (!restoredTargets.has(relativePath)) continue;
    const expected = manifest.targets[relativePath];
    if (expected === undefined) {
      throw new Error(`release: backup state for '${relativePath}' is missing.`);
    }
    const absolute = safeJoin(root, relativePath);
    if (!expected.present) {
      await rm(absolute, { recursive: true, force: true });
      continue;
    }
    const backupFile = safeJoin(join(backupRoot, 'targets'), relativePath);
    const data = await readFile(backupFile);
    await writeAtomicFile(root, relativePath, data, expected.mode ?? 0o644);
  }

  await verifyRestoration(root, manifest, restoredTargets);
}

/**
 * Applies a validated candidate to the checkout.
 *
 * Precondition: the caller has run the candidate gates and they all passed.
 * This function writes only the four release source files with their snapshot
 * and rollback; generated dist output is rebuilt by the caller after success.
 * It deliberately does not run gates or expose a skip flag; a caller that
 * invokes it before validation is bypassing the release policy.
 */
export async function applyCandidate(
  checkout: string,
  candidate: Candidate,
  hooks?: ApplyHooks,
): Promise<ApplyResult> {
  if (hooks !== undefined && (hooks === null || typeof hooks !== 'object')) {
    throw new Error('release: apply hooks must be an object when provided.');
  }
  if (hooks?.afterWrite !== undefined && typeof hooks.afterWrite !== 'function') {
    throw new Error('release: afterWrite hook must be a function.');
  }
  if (hooks?.beforeVerify !== undefined && typeof hooks.beforeVerify !== 'function') {
    throw new Error('release: beforeVerify hook must be a function.');
  }

  const root = await resolveCheckoutRoot(checkout);
  const candidateRoot = await resolveCandidateRoot(candidate);
  if (isWithin(root, candidateRoot)) {
    throw new Error('release: candidate root is inside the checkout; refusing apply.');
  }

  const writtenTargets = new Set<string>();
  let backupRoot: string | undefined;
  let manifest: BackupManifest | undefined;
  let writesStarted = false;

  try {
    const expected = expectedWriteSet(candidate.before);
    const initial = await collectTargetFiles(root);
    assertSourceUnchanged(expected, initial.files, 'since candidate validation');

    backupRoot = await createBackupRoot(candidate, root);
    manifest = await writeBackup(root, backupRoot);

    const current = await collectTargetFiles(root);
    assertSourceUnchanged(expected, current.files, 'immediately before writing');

    writesStarted = true;
    for (const relativePath of TARGET_FILES) {
      const candidateFile = await readCandidateFile(candidateRoot, relativePath);
      const targetState = await assertTargetUnchanged(
        root,
        relativePath,
        expected,
        initial.targetModes,
      );
      const mode = targetState.present ? targetState.mode : candidateFile.mode;
      await writeAtomicFile(root, relativePath, candidateFile.data, mode);
      writtenTargets.add(relativePath);
      await hooks?.afterWrite?.(relativePath);
    }

    await hooks?.beforeVerify?.();
    await verifyApplied(root, candidateRoot, manifest);
  } catch (error) {
    if (!writesStarted || backupRoot === undefined || manifest === undefined) {
      const suffix = backupRoot === undefined ? '' : `; backup retained at ${backupRoot}`;
      throw new Error(`release: apply failed before writing: ${errorMessage(error)}${suffix}`, {
        cause: error,
      });
    }

    try {
      await restoreFromBackup(root, backupRoot, manifest, writtenTargets);
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        `release: apply failed (${errorMessage(error)}); rollback failed (${errorMessage(rollbackError)}); manual recovery required from backup at ${backupRoot}; checkout restoration was NOT verified.`,
      );
    }

    const restoredTargets = TARGET_FILES.filter(relativePath => writtenTargets.has(relativePath));
    const restored =
      restoredTargets.length > 0
        ? `target writes restored (${restoredTargets.join(', ')})`
        : 'no checkout writes required restoration';
    throw new Error(
      `release: apply failed (${errorMessage(error)}); ${restored}; backup retained at ${backupRoot}.`,
      { cause: error },
    );
  }

  try {
    await rm(backupRoot, { recursive: true, force: true });
  } catch {
    // Keep the verified backup when cleanup is not permitted.
  }
  return { backupRoot };
}
