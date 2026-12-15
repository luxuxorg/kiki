import type { Plugin } from '@opencode/plugin';

type EventStream = ReturnType<Plugin.Context['event']['subscribe']>;

/** The published `OpenCodeEvent` union, extracted through the subscribe result. */
export type OpenCodeEvent = EventStream extends AsyncIterable<infer Event> ? Event : never;

/** Client-observed token counters, preserving the original V1 field semantics. */
export interface TokenCounters {
  input: number;
  output: number;
  reasoning: number;
  cacheRead: number;
  cacheWrite: number;
}
