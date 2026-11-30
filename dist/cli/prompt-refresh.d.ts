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
export declare function snapshotTargetFiles(files: readonly string[]): TargetFileState[];
/** Files whose existence, bytes or recorded mode changed since the snapshot. */
export declare function changedTargetFiles(states: readonly TargetFileState[]): string[];
/** Abort before backup/writes if any planned target drifted during review. */
export declare function assertTargetFilesUnchanged(states: readonly TargetFileState[]): void;
/** Seams for the synchronous prompt-answer reader; injectable for tests. */
export interface PromptLineSeams {
    /** Next byte (0..255) or -1 for EOF; may throw EAGAIN/EWOULDBLOCK. */
    readByte: () => number;
    /** Short blocking wait used after a retryable read error. */
    wait: () => void;
    isRetryableError?: (error: unknown) => boolean;
}
/** A non-blocking TTY read can fail with these errno values; retry them. */
export declare function isRetryableReadError(error: unknown): boolean;
/**
 * Read one line from the prompt answer. EAGAIN/EWOULDBLOCK is a wait-and-retry
 * condition, never EOF; only a zero-byte read is EOF (discarding a partial,
 * unterminated answer). Other read errors surface with their errno.
 */
export declare function readPromptLineWith(seams: PromptLineSeams): string | undefined;
/**
 * Escape nonprinting terminal controls (C0, DEL, C1 and bidi controls) for a
 * preview. This never changes the bytes used for comparison or application.
 */
export declare function escapeTerminalControl(text: string): string;
/**
 * Small internal line diff (LCS over lines). No dependency. A trailing newline
 * is a terminator, not an extra blank line; an unterminated final line emits
 * the standard `\ No newline at end of file` marker. All preview text and
 * labels are control-character escaped.
 */
export declare function unifiedLineDiff(before: string, after: string, beforeLabel: string, afterLabel: string): string;
//# sourceMappingURL=prompt-refresh.d.ts.map