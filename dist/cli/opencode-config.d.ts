import { KikiConfig } from './config.js';
import { type InstalledPromptInput, type PromptRefreshResult, type RefreshInstalledPromptsOptions } from './prompt-refresh.js';
export type Settings = Record<string, any>;
export declare const AGENT_NAMES: string[];
export interface ModelSelection {
    providerID: string;
    model: string;
    variant?: string;
}
export interface PermissionRule {
    action: string;
    resource: string;
    effect: 'allow' | 'deny' | 'ask';
}
export interface ConfigTier {
    file: string;
    scope: 'global' | 'ancestor' | 'project';
    directory: string;
}
/** Split a UI model ID at the first `/`; variants are passed separately. */
export declare function parseModelID(id: string, variant?: string): ModelSelection;
/** Render a native model selection as the string ID used by the existing UI. */
export declare function formatModelID(model: ModelSelection): string;
export declare function globalDirectory(): string;
export declare function mergeSettings(base: Settings, extra: Settings): Settings;
export declare function readSettings(file: string): Settings;
/**
 * Discover every config file that applies to a project, lowest precedence
 * first: global, then ancestor directories from outermost to innermost, then
 * the project directory itself. V1's `config.json` is never a candidate.
 */
export declare function discoverConfigTiers(project: string, global: string): ConfigTier[];
export declare function readOpenCodeSettings(directory: string, global?: boolean): Settings;
export type ModelScope = 'global' | 'project';
export interface ModelContext {
    projectDirectory: string;
    globalConfigDirectory: string;
}
export interface AgentModelRow {
    name: string;
    model?: string;
    inherited: boolean;
    projectOverride?: string;
}
export interface ModelSaveResult {
    file: string;
    projectOverride?: string;
}
export declare function listAgentModels(scope: ModelScope, context: ModelContext): AgentModelRow[];
export declare function setAgentModel(scope: ModelScope, agent: string, model: string, availableModels: readonly string[], context: ModelContext): ModelSaveResult;
export interface ModelRemoveResult {
    file: string;
    removed?: string;
    effective?: string;
}
export interface ModelRemoveAllResult {
    files: string[];
    removed: {
        agent: string;
        model: string;
    }[];
}
export declare function removeAgentModel(scope: ModelScope, agent: string, context: ModelContext): ModelRemoveResult;
export declare function removeAllProjectModels(context: ModelContext): ModelRemoveAllResult;
export declare function parseAgent(text: string, label: string): {
    settings: Settings;
    prompt: string;
};
export declare function baselineAgents(config?: KikiConfig): Record<string, {
    settings: Settings;
    prompt: string;
}>;
export declare function nativeAgentContent(name: string, existingText?: string): string;
/**
 * Compare each installed parsed prompt body with the freshly generated default
 * for that role. Equal bodies are left alone. Differing bodies print a line
 * diff and, only in a TTY, ask per agent; `all` overwrites this and all
 * remaining diffs without further questions, and `--overwrite-prompts`
 * (`overwriteAll`) does so from the start even without a TTY. The first EOF
 * latches for the whole run: every remaining difference is kept and reported
 * without reading stdin again. Without a TTY the prompt bodies/diffs are never
 * printed, only the file path and status; a TTY shows the diff and asks. Files
 * are revalidated against the reviewed target snapshots after the decisions and
 * any existence/byte/mode drift aborts before the caller backs up or writes.
 * Installed bytes are validated with both managed helpers first, so malformed or
 * duplicate sections still fail closed even when the caller would overwrite the
 * body; a single conflicting managed section is reconciled to the current
 * generated section by those helpers.
 */
export declare function refreshInstalledAgentPrompts(agents: readonly InstalledPromptInput[], options?: RefreshInstalledPromptsOptions): PromptRefreshResult[];
interface FileSnapshot {
    file: string;
    existed: boolean;
    content?: Buffer;
    mode?: number;
}
/** Focused transaction interfaces for the scoped project permission writer. */
export declare function backupConfigFiles(files: string[], directory: string): string | undefined;
export declare function snapshotConfigFiles(files: string[]): FileSnapshot[];
export declare function restoreConfigFiles(snapshots: FileSnapshot[]): string[];
export declare function writeConfigAtomic(file: string, content: string): void;
/** Write (or remove, with undefined) one agent's permission field, preserving JSONC. */
export declare function patchAgentPermissions(file: string, agent: string, rules: PermissionRule[] | undefined): void;
export declare function duplicateAgentConfigKeys(file: string): string[];
export declare function permissionArrayHasComments(file: string, agent: string): boolean;
export type { FileSnapshot };
export declare function installGlobalFiles(directory?: string, update?: boolean, overwritePrompts?: boolean): void;
/**
 * `kiki init` is metadata-only. Validate every existing global and project
 * config tier so malformed input fails before any metadata write, but never
 * mirror baseline permissions into the project config.
 */
export declare function initializeProjectAgents(project: string, config: KikiConfig, directory?: string): void;
export declare function resetProject(project: string): void;
//# sourceMappingURL=opencode-config.d.ts.map