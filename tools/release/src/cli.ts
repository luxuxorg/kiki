#!/usr/bin/env node
import { release } from './commands/release.js';

release(process.argv.slice(2)).catch(err => {
  console.error(err instanceof Error ? err.message : 'Kiki command failed.');
  process.exitCode = 1;
});
