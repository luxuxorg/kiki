import { parseDispatchLabels, type DispatchRecord } from './ledger.js';

const MAX_DECLARED_MODEL_LENGTH = 200;

/**
 * Bounds the declared model string that reaches the ledger. Control characters
 * and over-long values become `unknown`.
 */
function boundedDeclaredModel(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > MAX_DECLARED_MODEL_LENGTH
  ) {
    return 'unknown';
  }
  return /[\u0000-\u001f\u007f]/.test(value) ? 'unknown' : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Projects only the observed tool-call identities, the target Kiki agent, the
 * bounded declared model and the leading label prefix. The prompt, body and any
 * other tool input never reach the dispatch record.
 */
export function dispatchRecord(
  input: unknown,
  sessionID: unknown,
  callID: unknown,
): DispatchRecord | null {
  if (!isRecord(input)) return null;
  const agent = input.agent;
  if (typeof agent !== 'string' || !agent.startsWith('kiki-')) return null;
  // No identity means no observation: an unknown parent/call ID is not invented.
  if (typeof sessionID !== 'string' || sessionID.length === 0) return null;
  if (typeof callID !== 'string' || callID.length === 0) return null;

  return {
    v: 1,
    id: `dispatch:${sessionID}:${callID}`,
    timestamp: new Date().toISOString(),
    type: 'dispatch',
    parentSessionId: sessionID,
    callId: callID,
    agent,
    declared: {
      ...parseDispatchLabels(input.description),
      model: boundedDeclaredModel(input.model),
    },
    childSessionId: 'unknown',
  };
}
