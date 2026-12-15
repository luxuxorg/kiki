import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ProjectConfigValues {
  diagnosticsEnabled: boolean;
  healthLogPath: string;
  taskRegistryPath: string;
}

// These defaults mirror DEFAULT_HEALTH.logPath and DEFAULT_PATHS.taskRegistry
// in the core; a contract test keeps both sides aligned.
const DEFAULT_HEALTH_LOG_PATH = '.agentic/kiki/health_log.jsonl';
const DEFAULT_TASK_REGISTRY_PATH = '.agentic/kiki/TASK_REGISTRY.json';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the three project-scoped diagnostics values directly from the project
 * configuration. Missing, unreadable or malformed input falls back to the
 * safe defaults; only an explicit boolean `true` enables collection.
 */
export function loadProjectConfig(projectPath: string): ProjectConfigValues {
  const result: ProjectConfigValues = {
    diagnosticsEnabled: false,
    healthLogPath: DEFAULT_HEALTH_LOG_PATH,
    taskRegistryPath: DEFAULT_TASK_REGISTRY_PATH,
  };
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      readFileSync(join(projectPath, '.agentic', 'kiki', 'config.json'), 'utf8'),
    );
  } catch {
    return result;
  }
  if (!isRecord(parsed)) return result;

  if (
    isRecord(parsed.diagnostics) &&
    parsed.diagnostics.enabled === true
  ) {
    result.diagnosticsEnabled = true;
  }
  if (
    isRecord(parsed.health) &&
    typeof parsed.health.logPath === 'string' &&
    parsed.health.logPath.length > 0
  ) {
    result.healthLogPath = parsed.health.logPath;
  }
  if (
    isRecord(parsed.paths) &&
    typeof parsed.paths.taskRegistry === 'string' &&
    parsed.paths.taskRegistry.length > 0
  ) {
    result.taskRegistryPath = parsed.paths.taskRegistry;
  }
  return result;
}
