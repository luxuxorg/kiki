import { existsSync, readFileSync, statSync } from 'fs';

/** Choices offered for one differing installed prompt body. */
export type PromptRefreshChoice = 'overwrite' | 'keep' | 'all';

/** `eof` is only produced by the production stdin reader or an injected test. */
export type PromptRefreshAnswer = PromptRefreshChoice | 'eof';

export interface PromptRefreshInfo {
  name: string;
  file?: string;
  diff: string;
}

/** Injected so tests can simulate answers (including EOF) without a terminal. */
export type PromptRefreshChooser = (info: PromptRefreshInfo) => PromptRefreshAnswer;

export interface InstalledPromptInput {
  name: string;
  file?: string;
  /** Exact installed markdown text read from disk. */
  text: string;
}

export type PromptRefreshOutcome = 'unchanged' | 'overwritten' | 'kept';

export interface PromptRefreshResult {
  name: string;
  file?: string;
  outcome: PromptRefreshOutcome;
  diff: string;
  /** Full resulting markdown file content (frontmatter rendered, body selected). */
  content: string;
}

export interface RefreshInstalledPromptsOptions {
  /** Both stdin and stdout must be a TTY for a question to be asked. */
  interactive?: boolean;
  /** `--overwrite-prompts`: overwrite every difference without asking. */
  overwriteAll?: boolean;
  choose?: PromptRefreshChooser;
  /** Test seam for the production answer reader. Returns undefined on EOF. */
  readLine?: () => string | undefined;
  /** Snapshots of every planned target file, revalidated after the decisions. */
  targets?: TargetFileState[];
  print?: (line: string) => void;
}

/** Existence, exact bytes and recorded mode of one planned target file. */
export interface TargetFileState {
  file: string;
  existed: boolean;
  content?: Buffer;
  mode?: number;
}

/** Capture the reviewed state of every planned target file (deduplicated). */
export function snapshotTargetFiles(files: readonly string[]): TargetFileState[] {
  return [...new Set(files)].map((file) => {
    if (!existsSync(file)) return { file, existed: false };
    return {
      file,
      existed: true,
      content: readFileSync(file),
      mode: statSync(file).mode & 0o777,
    };
  });
}

/** Files whose existence, bytes or recorded mode changed since the snapshot. */
export function changedTargetFiles(states: readonly TargetFileState[]): string[] {
  return states.filter((state) => {
    if (!existsSync(state.file)) return state.existed;
    if (!state.existed) return true;
    const now = readFileSync(state.file);
    return !now.equals(state.content!) || (statSync(state.file).mode & 0o777) !== state.mode;
  }).map(state => state.file);
}

/** Abort before backup/writes if any planned target drifted during review. */
export function assertTargetFilesUnchanged(states: readonly TargetFileState[]): void {
  const changed = changedTargetFiles(states);
  if (!changed.length) return;
  throw new Error(
    'Prompt update aborted: target files changed during review; no changes applied: '
    + changed.map(escapeTerminalControl).join(', '),
  );
}

/** Seams for the synchronous prompt-answer reader; injectable for tests. */
export interface PromptLineSeams {
  /** Next byte (0..255) or -1 for EOF; may throw EAGAIN/EWOULDBLOCK. */
  readByte: () => number;
  /** Short blocking wait used after a retryable read error. */
  wait: () => void;
  isRetryableError?: (error: unknown) => boolean;
}

/** A non-blocking TTY read can fail with these errno values; retry them. */
export function isRetryableReadError(error: unknown): boolean {
  const err = error as NodeJS.ErrnoException | undefined;
  return err?.code === 'EAGAIN' || err?.code === 'EWOULDBLOCK'
    || err?.errno === 11 || err?.errno === 35;
}

/**
 * Read one line from the prompt answer. EAGAIN/EWOULDBLOCK is a wait-and-retry
 * condition, never EOF; only a zero-byte read is EOF (discarding a partial,
 * unterminated answer). Other read errors surface with their errno.
 */
export function readPromptLineWith(seams: PromptLineSeams): string | undefined {
  const isRetryable = seams.isRetryableError ?? isRetryableReadError;
  const bytes: number[] = [];
  for (;;) {
    let byte: number;
    try {
      byte = seams.readByte();
    } catch (error) {
      if (isRetryable(error)) {
        seams.wait();
        continue;
      }
      const err = error as NodeJS.ErrnoException | undefined;
      throw new Error(
        `Failed to read prompt answer (${err?.code ?? err?.errno ?? 'unknown error'}).`,
      );
    }
    if (byte < 0) return undefined;
    if (byte === 0x0a) return Buffer.from(bytes).toString('utf8');
    if (byte !== 0x0d) bytes.push(byte);
  }
}

interface DiffLine {
  text: string;
  eol: '\n' | '\r\n' | '';
}

/**
 * Escape nonprinting terminal controls (C0, DEL, C1 and bidi controls) for a
 * preview. This never changes the bytes used for comparison or application.
 */
export function escapeTerminalControl(text: string): string {
  return text.replace(
    // C0, DEL, C1 plus bidi/format controls (ALM, zero-width, marks,
    // separators, overrides/isolates, word joiner range, BOM).
    /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g,
    (char) => {
      const code = char.codePointAt(0)!;
      if (code === 0x09) return '\\t';
      if (code <= 0xff) return `\\x${code.toString(16).padStart(2, '0')}`;
      return `\\u{${code.toString(16)}}`;
    },
  );
}

/** Split into logical lines without inventing a phantom line for a final LF. */
function splitText(text: string): DiffLine[] {
  const lines: DiffLine[] = [];
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] !== '\n') continue;
    const crlf = index > start && text[index - 1] === '\r';
    lines.push({
      text: text.slice(start, crlf ? index - 1 : index),
      eol: crlf ? '\r\n' : '\n',
    });
    start = index + 1;
  }
  if (start < text.length) lines.push({ text: text.slice(start), eol: '' });
  return lines;
}

function lineKey(line: DiffLine): string {
  return `${line.text}\u0000${line.eol}`;
}

function displayLine(line: DiffLine): string {
  // Make a CRLF terminator visible so LF/CRLF changes are not silently hidden.
  return `${escapeTerminalControl(line.text)}${line.eol === '\r\n' ? '\\r' : ''}`;
}

interface DiffOp {
  sign: ' ' | '-' | '+';
  line: DiffLine;
  aIndex?: number;
  bIndex?: number;
}

/**
 * Small internal line diff (LCS over lines). No dependency. A trailing newline
 * is a terminator, not an extra blank line; an unterminated final line emits
 * the standard `\ No newline at end of file` marker. All preview text and
 * labels are control-character escaped.
 */
export function unifiedLineDiff(
  before: string,
  after: string,
  beforeLabel: string,
  afterLabel: string,
): string {
  const a = splitText(before);
  const b = splitText(after);
  const keyA = a.map(lineKey);
  const keyB = b.map(lineKey);

  let start = 0;
  while (start < a.length && start < b.length && keyA[start] === keyB[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && keyA[endA - 1] === keyB[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }

  const middleA = a.slice(start, endA);
  const middleB = b.slice(start, endB);
  const n = middleA.length;
  const m = middleB.length;
  const table: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] = keyA[start + i] === keyB[start + j]
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const ops: DiffOp[] = [];
  for (let index = 0; index < start; index += 1) {
    ops.push({ sign: ' ', line: a[index], aIndex: index, bIndex: index });
  }
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (keyA[start + i] === keyB[start + j]) {
      ops.push({
        sign: ' ', line: a[start + i], aIndex: start + i, bIndex: start + j,
      });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      ops.push({ sign: '-', line: a[start + i], aIndex: start + i });
      i += 1;
    } else {
      ops.push({ sign: '+', line: b[start + j], bIndex: start + j });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ sign: '-', line: a[start + i], aIndex: start + i });
    i += 1;
  }
  while (j < m) {
    ops.push({ sign: '+', line: b[start + j], bIndex: start + j });
    j += 1;
  }
  for (let index = endA; index < a.length; index += 1) {
    ops.push({
      sign: ' ', line: a[index], aIndex: index, bIndex: endB + (index - endA),
    });
  }

  const CONTEXT = 3;
  const changeIndices = ops
    .map((op, index) => (op.sign === ' ' ? -1 : index))
    .filter(index => index >= 0);
  const groups: Array<{ start: number; end: number }> = [];
  for (const change of changeIndices) {
    const current = groups.at(-1);
    // Merge changes whose context windows touch (standard `-U3` behaviour).
    if (current && change - current.end - 1 <= CONTEXT * 2) {
      current.end = change;
    } else {
      groups.push({ start: change, end: change });
    }
  }

  const rendered: string[] = [];
  for (const group of groups) {
    const hunkStart = Math.max(0, group.start - CONTEXT);
    const hunkEnd = Math.min(ops.length - 1, group.end + CONTEXT);
    const hunkOps = ops.slice(hunkStart, hunkEnd + 1);
    const aBefore = ops.slice(0, hunkStart).filter(op => op.sign !== '+').length;
    const bBefore = ops.slice(0, hunkStart).filter(op => op.sign !== '-').length;
    const aCount = hunkOps.filter(op => op.sign !== '+').length;
    const bCount = hunkOps.filter(op => op.sign !== '-').length;
    const aStart = aCount > 0 ? aBefore + 1 : aBefore;
    const bStart = bCount > 0 ? bBefore + 1 : bBefore;
    rendered.push(`@@ -${aStart},${aCount} +${bStart},${bCount} @@`);
    for (const op of hunkOps) {
      rendered.push(`${op.sign}${displayLine(op.line)}`);
      const missingA = op.aIndex !== undefined && op.aIndex === a.length - 1
        && a[op.aIndex].eol === '';
      const missingB = op.bIndex !== undefined && op.bIndex === b.length - 1
        && b[op.bIndex].eol === '';
      if (missingA || missingB) rendered.push('\\ No newline at end of file');
    }
  }

  return [
    `--- ${escapeTerminalControl(beforeLabel)}`,
    `+++ ${escapeTerminalControl(afterLabel)}`,
    ...rendered,
  ].join('\n');
}
