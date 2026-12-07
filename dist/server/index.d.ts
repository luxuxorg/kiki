import type { Plugin } from '@opencode/plugin';
import { type KikiDiagnosticsConfig, type KikiHealthConfig } from '../cli/config.js';
/**
 * Canonical server context derived from the published SDK, as pinned by the
 * Task 2 contract. `Plugin.Context` is the exact context handed to setup.
 */
export type ServerContext = Parameters<typeof Plugin.define>[0]['setup'] extends (ctx: infer C) => unknown ? C : never;
/**
 * Sanitizes a health section exactly like the V1 runtime did: invalid values
 * fall back to the default for that field, never to an unvalidated input.
 */
export declare function sanitizeHealth(raw: unknown): KikiHealthConfig;
/** Loads only the project-scoped health settings; no global or cwd fallback. */
export declare function loadHealthConfig(directory: string): KikiHealthConfig;
/**
 * Loads only the project-scoped modern diagnostics setting. A missing,
 * unreadable or malformed config falls back to the default-off value; legacy
 * config and global settings are never consulted.
 */
export declare function loadDiagnosticsConfig(directory: string): KikiDiagnosticsConfig;
export declare function setup(ctx: ServerContext): Promise<Plugin.Cleanup>;
declare const plugin: Parameters<typeof Plugin.define>[0];
export default plugin;
//# sourceMappingURL=index.d.ts.map