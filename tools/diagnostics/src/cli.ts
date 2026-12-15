#!/usr/bin/env node
import { stats } from './stats.js';

async function main(): Promise<void> {
  const code = await stats(process.argv[2] ?? '.');
  if (code !== 0) process.exit(code);
}

main().catch(err => {
  console.error(err instanceof Error ? err.message : 'Kiki command failed.');
  process.exitCode = 1;
});
