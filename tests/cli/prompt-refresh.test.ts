import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  chmodSync, mkdtempSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  AGENT_NAMES,
  nativeAgentContent,
  parseAgent,
  refreshInstalledAgentPrompts,
} from '../../src/cli/opencode-config';
import {
  escapeTerminalControl,
  isRetryableReadError,
  readPromptLineWith,
  snapshotTargetFiles,
  unifiedLineDiff,
} from '../../src/cli/prompt-refresh';
import { parseUpdateArgs } from '../../src/cli/commands/update';

// Pure file-level regression: writes and reads temporary `.md` files and calls
// the production refresh logic directly. No installer, no CLI, no live config.
describe('all-role installed prompt refresh', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'kiki-prompt-refresh-'));
  });
  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  function writeMd(name: string, text: string): string {
    const file = join(root, `${name}.md`);
    writeFileSync(file, text);
    return file;
  }

  function injectBeforeManaged(text: string, sentinel: string): string {
    const marker = '## Kiki baseline behavior (v1)';
    const index = text.indexOf(marker);
    if (index < 0) throw new Error('missing managed behavior section');
    return `${text.slice(0, index)}${sentinel}\n\n${text.slice(index)}`;
  }

  function statusOnly(output: string, sentinel: string): void {
    expect(output).not.toContain(sentinel);
    expect(output).not.toContain('@@ ');
    expect(output).not.toContain('--- ');
    expect(output).not.toContain('+++ ');
    expect(output).not.toContain('\n-');
    expect(output).not.toContain('\n+');
  }

  const CUSTOM_PLANNER = `---
description: Custom planner
mode: subagent
model:
  providerID: custom
  model: cheap
permissions:
  - action: edit
    resource: notes/**
    effect: allow
permission:
  shell: ask
custom:
  keep: value
---
# Custom planner

CUSTOM PLANNER SENTINEL
`;

  const CUSTOM_REVIEWER = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

CUSTOM REVIEWER SENTINEL
`;

  it('planner_diff_overwritten_preserves_frontmatter_and_strips_permission_fields', () => {
    const file = writeMd('kiki-planner', CUSTOM_PLANNER);
    let asked = 0;

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-planner', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => { asked += 1; return 'overwrite'; } },
    );

    expect(asked).toBe(1);
    expect(result.outcome).toBe('overwritten');
    expect(result.diff).toContain('\n-CUSTOM PLANNER SENTINEL');
    expect(result.diff).toMatch(/\n\+/);

    const target = writeMd('kiki-planner-updated', result.content);
    const { settings, prompt } = parseAgent(readFileSync(target, 'utf8'), 'kiki-planner');
    expect(prompt).not.toContain('CUSTOM PLANNER SENTINEL');
    expect(prompt).toContain(
      'Not being mentioned in the spec does not make a technical choice a spec change',
    );
    expect(prompt).toContain('## Project configuration');
    expect(prompt.split('## Kiki baseline behavior (v1)').length - 1).toBe(1);
    expect(prompt).not.toContain('## Kiki managed permission requests (v1)');

    expect(settings.description).toBe('Custom planner');
    expect(settings.mode).toBe('subagent');
    expect(settings.custom).toEqual({ keep: 'value' });
    expect(settings).not.toHaveProperty('model');
    expect(settings).not.toHaveProperty('permissions');
    expect(settings).not.toHaveProperty('permission');
  });

  it('identical_prompt_asks_nothing_and_is_byte_stable', () => {
    const fresh = nativeAgentContent('kiki-planner');
    const file = writeMd('kiki-planner', fresh);
    const printed: string[] = [];
    let asked = 0;

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-planner', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        choose: () => { asked += 1; return 'overwrite'; },
        print: line => printed.push(line),
      },
    );

    expect(asked).toBe(0);
    expect(result.outcome).toBe('unchanged');
    expect(result.diff).toBe('');
    expect(result.content).toBe(fresh);
    expect(printed.join('\n')).toContain('[no-op]');
    expect(printed.join('\n')).not.toContain('@@ ');
  });

  it('keep_leaves_bytes_identical_and_reports_kept', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'CUSTOM KEEP SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'keep', print: line => printed.push(line) },
    );

    expect(result.outcome).toBe('kept');
    expect(result.content).toBe(custom);
    expect(printed.join('\n')).toContain('[kept]');
    expect(printed.join('\n')).toContain('CUSTOM KEEP SENTINEL');
  });

  it('all_overwrite_skips_further_questions', () => {
    const planner = writeMd('kiki-planner', CUSTOM_PLANNER);
    const reviewer = writeMd('kiki-reviewer', CUSTOM_REVIEWER);
    let asked = 0;

    const results = refreshInstalledAgentPrompts(
      [
        { name: 'kiki-planner', file: planner, text: readFileSync(planner, 'utf8') },
        { name: 'kiki-reviewer', file: reviewer, text: readFileSync(reviewer, 'utf8') },
      ],
      { interactive: true, choose: () => { asked += 1; return 'all'; } },
    );

    expect(asked).toBe(1);
    expect(results.map(result => result.outcome)).toEqual(['overwritten', 'overwritten']);
    expect(parseAgent(results[0].content, 'kiki-planner').prompt)
      .not.toContain('CUSTOM PLANNER SENTINEL');
    expect(parseAgent(results[1].content, 'kiki-reviewer').prompt)
      .not.toContain('CUSTOM REVIEWER SENTINEL');
  });

  it('non_tty_reports_only_path_and_status_and_never_prints_body_or_diff', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'NONTTY SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: false,
        choose: () => { throw new Error('chooser must not run without a TTY'); },
        print: line => printed.push(line),
      },
    );

    expect(result.outcome).toBe('kept');
    expect(result.content).toBe(custom);
    const output = printed.join('\n');
    expect(output).toContain(file);
    expect(output).toContain('[pending]');
    expect(output).toContain('(no interactive terminal)');
    statusOnly(output, 'NONTTY SENTINEL');
  });

  it('non_tty_reports_no_op_status_for_identical_prompt', () => {
    const fresh = nativeAgentContent('kiki-reviewer');
    const file = writeMd('kiki-reviewer', fresh);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: false, print: line => printed.push(line) },
    );

    expect(result.outcome).toBe('unchanged');
    const output = printed.join('\n');
    expect(output).toContain(file);
    expect(output).toContain('[no-op]');
    expect(output).not.toContain('@@ ');
  });

  it('eof_keeps_and_reports_pending', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'EOF SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'eof', print: line => printed.push(line) },
    );

    expect(result.outcome).toBe('kept');
    expect(result.content).toBe(custom);
    expect(printed.join('\n')).toContain('[pending]');
    expect(printed.join('\n')).toContain('(input ended)');
  });

  it('eof_latches_and_keeps_all_remaining_roles_without_reading_again', () => {
    const planner = writeMd('kiki-planner', CUSTOM_PLANNER);
    const reviewer = writeMd('kiki-reviewer', CUSTOM_REVIEWER);
    const printed: string[] = [];
    let reads = 0;

    const results = refreshInstalledAgentPrompts(
      [
        { name: 'kiki-planner', file: planner, text: readFileSync(planner, 'utf8') },
        { name: 'kiki-reviewer', file: reviewer, text: readFileSync(reviewer, 'utf8') },
      ],
      {
        interactive: true,
        readLine: () => { reads += 1; return undefined; },
        print: line => printed.push(line),
      },
    );

    expect(reads).toBe(1);
    expect(results.map(result => result.outcome)).toEqual(['kept', 'kept']);
    expect((printed.join('\n').match(/\(input ended\)/g) ?? []).length).toBe(2);
  });

  it('reader_retries_eagain_then_returns_the_answer', () => {
    let reads = 0;
    let waits = 0;

    const line = readPromptLineWith({
      readByte: () => {
        reads += 1;
        if (reads <= 2) throw Object.assign(new Error('again'), { code: 'EAGAIN' });
        return reads === 3 ? 0x6b : 0x0a; // 'k' then newline
      },
      wait: () => { waits += 1; },
    });

    expect(line).toBe('k');
    expect(waits).toBe(2);
  });

  it('reader_repeated_eagain_waits_instead_of_returning_eof', () => {
    let waits = 0;

    expect(() => readPromptLineWith({
      readByte: () => { throw Object.assign(new Error('again'), { code: 'EWOULDBLOCK' }); },
      wait: () => {
        waits += 1;
        if (waits === 3) throw new Error('stop-after-three-waits');
      },
    })).toThrow(/stop-after-three-waits/);

    expect(waits).toBe(3);
  });

  it('reader_zero_read_is_eof_and_discards_a_partial_answer', () => {
    let reads = 0;
    let waits = 0;

    const line = readPromptLineWith({
      readByte: () => {
        reads += 1;
        return reads === 1 ? 0x6f : -1; // 'o' then EOF, no newline
      },
      wait: () => { waits += 1; },
    });

    expect(line).toBeUndefined();
    expect(waits).toBe(0);
  });

  it('reader_surfaces_non_retryable_errors_with_the_errno', () => {
    let waited = false;

    expect(() => readPromptLineWith({
      readByte: () => { throw Object.assign(new Error('bad fd'), { code: 'EBADF' }); },
      wait: () => { waited = true; },
    })).toThrow(/EBADF/);

    expect(waited).toBe(false);
    expect(isRetryableReadError(Object.assign(new Error('again'), { code: 'EAGAIN' }))).toBe(true);
    expect(isRetryableReadError(Object.assign(new Error('bad'), { code: 'EBADF' }))).toBe(false);
  });

  it('eof_ends_the_question_line_before_pending_status', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'EOF NEWLINE SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

    try {
      refreshInstalledAgentPrompts(
        [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
        { interactive: true, readLine: () => undefined, print: line => printed.push(line) },
      );

      const stdout = write.mock.calls.map(call => String(call[0])).join('');
      expect(stdout).toContain('[o/k/a] \n');
      expect(printed.join('\n')).toContain('[pending]');
    } finally {
      write.mockRestore();
    }
  });

  it('answered_question_does_not_add_a_spurious_newline', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'ANSWERED NEWLINE SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

    try {
      refreshInstalledAgentPrompts(
        [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
        { interactive: true, readLine: () => 'k', print: () => {} },
      );

      const stdout = write.mock.calls.map(call => String(call[0])).join('');
      expect(stdout).toContain('[o/k/a] ');
      expect(stdout).not.toContain('[o/k/a] \n');
    } finally {
      write.mockRestore();
    }
  });

  it('reconciles_one_conflicting_managed_section', () => {
    const custom = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

KEEP CUSTOM BODY

## Kiki baseline behavior (v1)

Old managed content.
`;
    const file = writeMd('kiki-reviewer', custom);
    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'keep', print: () => {} },
    );
    expect(result.outcome).toBe('kept');
    const { prompt } = parseAgent(result.content, 'kiki-reviewer');
    expect(prompt).toContain('KEEP CUSTOM BODY');
    expect(prompt).not.toContain('Old managed content.');
    expect(prompt.split('## Kiki baseline behavior (v1)').length - 1).toBe(1);
    expect(prompt).toContain('Verhaltensregel: Web-Recherche, MCP und Code Mode sind für lesende Prüfungen erlaubt. Keine Änderungen am Prüfgegenstand, keine Delegation, keine Umgehung von Berechtigungen.');
  });

  it('preserves_a_custom_legacy_permission_request_section', () => {
    const custom = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

CUSTOM PERMISSION BODY

## Kiki managed permission requests (v1)

Different managed text.
`;
    const file = writeMd('kiki-reviewer', custom);
    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'keep', print: () => {} },
    );
    const { prompt } = parseAgent(result.content, 'kiki-reviewer');
    expect(prompt).toContain('CUSTOM PERMISSION BODY');
    expect(prompt).toContain('Different managed text.');
    expect(prompt.split('## Kiki managed permission requests (v1)').length - 1).toBe(1);
  });

  it('non_tty_reconciles_one_conflicting_managed_section_and_stays_status_only', () => {
    const custom = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

NONTTY CUSTOM BODY

## Kiki baseline behavior (v1)

Old managed content.
`;
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];
    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: false, print: line => printed.push(line) },
    );
    expect(result.outcome).toBe('kept');
    const output = printed.join('\n');
    statusOnly(output, 'NONTTY CUSTOM BODY');
    const { prompt } = parseAgent(result.content, 'kiki-reviewer');
    expect(prompt).toContain('NONTTY CUSTOM BODY');
    expect(prompt).not.toContain('Old managed content.');
  });

  it('duplicate_managed_section_still_throws', () => {
    const duplicate = `---
description: Custom reviewer
mode: subagent
---
# Existing

## Kiki baseline behavior (v1)

First.

## Kiki baseline behavior (v1)

Second.
`;
    const file = writeMd('kiki-reviewer', duplicate);
    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'overwrite' },
    )).toThrow(/managed|conflict|duplicate/i);
  });

  it('keep_reports_when_managed_safety_sections_were_reconciled', () => {
    const custom = `---
description: custom
mode: subagent
---
# Custom

KEEP RECONCILE SENTINEL
`;
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'keep', print: line => printed.push(line) },
    );

    expect(result.outcome).toBe('kept');
    expect(result.content).not.toBe(custom);
    const { prompt } = parseAgent(result.content, 'kiki-reviewer');
    expect(prompt).toContain('## Kiki baseline behavior (v1)');
    expect(prompt).not.toContain('## Kiki managed permission requests (v1)');
    expect(prompt).toContain('KEEP RECONCILE SENTINEL');
    expect(printed.join('\n')).toContain('managed safety sections reconciled');
  });

  it('drift_during_keep_aborts_before_any_write', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT KEEP SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const changed = `${custom}\nconcurrent edit\n`;
    const targets = snapshotTargetFiles([file]);

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        targets,
        choose: () => { writeFileSync(file, changed); return 'keep'; },
      },
    )).toThrow(/changed during review/i);

    expect(readFileSync(file, 'utf8')).toBe(changed);
  });

  it('drift_during_overwrite_aborts_before_any_write', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT OVERWRITE SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const changed = `${custom}\nconcurrent edit\n`;
    const targets = snapshotTargetFiles([file]);

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        targets,
        choose: () => { writeFileSync(file, changed); return 'overwrite'; },
      },
    )).toThrow(/changed during review/i);

    expect(readFileSync(file, 'utf8')).toBe(changed);
  });

  it('drift_during_eof_aborts_before_any_write', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT EOF SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const changed = `${custom}\nconcurrent edit\n`;
    const targets = snapshotTargetFiles([file]);

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        targets,
        readLine: () => { writeFileSync(file, changed); return undefined; },
      },
    )).toThrow(/changed during review/i);

    expect(readFileSync(file, 'utf8')).toBe(changed);
  });

  it('drift_during_overwrite_flag_aborts_before_any_write', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT FLAG SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const changed = `${custom}\nconcurrent edit\n`;
    const targets = snapshotTargetFiles([file]);
    let mutated = false;

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        overwriteAll: true,
        targets,
        print: () => {
          if (!mutated) {
            mutated = true;
            writeFileSync(file, changed);
          }
        },
      },
    )).toThrow(/changed during review/i);

    expect(mutated).toBe(true);
    expect(readFileSync(file, 'utf8')).toBe(changed);
  });

  it('newly_created_target_during_chooser_aborts', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT CREATE SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const extra = join(root, 'opencode.jsonc');
    const targets = snapshotTargetFiles([file, extra]);

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        targets,
        choose: () => { writeFileSync(extra, '{"created":true}\n'); return 'keep'; },
      },
    )).toThrow(/changed during review/i);

    expect(readFileSync(extra, 'utf8')).toBe('{"created":true}\n');
  });

  it('deleted_target_during_chooser_aborts', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT DELETE SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const targets = snapshotTargetFiles([file]);

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        targets,
        choose: () => { unlinkSync(file); return 'keep'; },
      },
    )).toThrow(/changed during review/i);

    expect(() => readFileSync(file)).toThrow();
  });

  it('mode_change_during_chooser_aborts', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'DRIFT MODE SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const targets = snapshotTargetFiles([file]);

    expect(() => refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      {
        interactive: true,
        targets,
        choose: () => {
          const mode = statSync(file).mode & 0o777;
          chmodSync(file, mode === 0o600 ? 0o640 : 0o600);
          return 'keep';
        },
      },
    )).toThrow(/changed during review/i);
  });

  it('preview_escapes_terminal_and_bidi_controls_without_changing_bytes', () => {
    const evil = 'evil \x1b[2J \x07 \u200e\u200f\u202a\u202e\u2066\u2069 text';
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), evil);
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: true, choose: () => 'keep', print: line => printed.push(line) },
    );

    const output = printed.join('\n');
    for (const control of ['\x1b', '\x07', '\u200e', '\u200f', '\u202a', '\u202e', '\u2066', '\u2069']) {
      expect(output, JSON.stringify(control)).not.toContain(control);
    }
    expect(output).toContain('\\x1b');
    expect(output).toContain('\\x07');
    expect(output).toContain('\\u{200e}');
    expect(output).toContain('\\u{200f}');
    expect(output).toContain('\\u{202a}');
    expect(output).toContain('\\u{2069}');
    // Application bytes are untouched by the display escaping.
    expect(result.outcome).toBe('kept');
    expect(result.content).toContain('\x1b[2J');
    expect(result.content).toContain('\u200e');
  });

  it('escape_controls_covers_the_full_bidi_set', () => {
    const controls = [
      '\u200e', '\u200f', '\u202a', '\u202b', '\u202c', '\u202d', '\u202e',
      '\u2066', '\u2067', '\u2068', '\u2069',
    ];
    for (const control of controls) {
      const escaped = escapeTerminalControl(`x${control}y`);
      expect(escaped, JSON.stringify(control)).not.toContain(control);
      expect(escaped, JSON.stringify(control)).toContain('\\u{');
    }
  });

  it('diff_counts_terminated_lines_exactly_and_handles_unterminated_and_empty', () => {
    expect(unifiedLineDiff('old\n', 'new\n', 'a', 'b').split('\n')).toEqual([
      '--- a', '+++ b', '@@ -1,1 +1,1 @@', '-old', '+new',
    ]);
    expect(unifiedLineDiff('old', 'new', 'a', 'b').split('\n')).toEqual([
      '--- a', '+++ b', '@@ -1,1 +1,1 @@',
      '-old', '\\ No newline at end of file',
      '+new', '\\ No newline at end of file',
    ]);
    expect(unifiedLineDiff('', 'new\n', 'a', 'b').split('\n')).toEqual([
      '--- a', '+++ b', '@@ -0,0 +1,1 @@', '+new',
    ]);
    expect(unifiedLineDiff('line\r\n', 'line\n', 'a', 'b')).toContain('-line\\r');

    const labelled = unifiedLineDiff('a\n', 'b\n', 'before\x1b[2J\u202e', 'after\x07\u2066');
    expect(labelled).not.toContain('\x1b');
    expect(labelled).not.toContain('\x07');
    expect(labelled).not.toContain('\u202e');
    expect(labelled).not.toContain('\u2066');
    expect(labelled).toContain('\\x1b');
    expect(labelled).toContain('\\x07');
    expect(labelled).toContain('\\u{202e}');
  });

  function longBody(count: number, overrides: Record<number, string> = {}): string {
    return `${Array.from({ length: count }, (_, index) => (
      overrides[index + 1] ?? `line${String(index + 1).padStart(2, '0')}`
    )).join('\n')}\n`;
  }

  it('one_line_change_in_a_long_body_shows_only_that_line_and_context', () => {
    const before = longBody(60, { 2: 'INSTALLED SECOND LINE' });
    const after = longBody(60, { 2: 'GENERATED SECOND LINE' });

    const diff = unifiedLineDiff(before, after, 'installed', 'generated');

    expect(diff).toContain('@@ -1,5 +1,5 @@');
    expect(diff).toContain('\n- INSTALLED SECOND LINE'.replace('- ', '-'));
    expect(diff).toContain('\n+ GENERATED SECOND LINE'.replace('+ ', '+'));
    // Only the changed line and three lines of context; the rest is omitted.
    expect(diff).not.toContain('line10');
    expect(diff).not.toContain('line30');
    expect(diff).not.toContain('line60');
    expect(diff.split('\n').filter(line => line.startsWith('@@')).length).toBe(1);
  });

  it('local_line_at_the_start_of_a_long_installed_body_is_a_small_hunk', () => {
    const generated = longBody(60);
    const installed = `TEST\n${generated}`;

    const diff = unifiedLineDiff(installed, generated, 'installed', 'generated');

    expect(diff).toContain('@@ -1,4 +1,3 @@');
    expect(diff).toContain('\n-TEST');
    expect(diff).not.toContain('line10');
    expect(diff).not.toContain('line60');
    expect(diff.split('\n').filter(line => line.startsWith('@@')).length).toBe(1);
  });

  it('two_separated_changes_in_a_long_body_emit_two_bounded_hunks', () => {
    const before = longBody(60, { 5: 'OLD FIVE', 50: 'OLD FIFTY' });
    const after = longBody(60, { 5: 'NEW FIVE', 50: 'NEW FIFTY' });

    const diff = unifiedLineDiff(before, after, 'installed', 'generated');
    const hunks = diff.split('\n').filter(line => line.startsWith('@@'));

    expect(hunks).toEqual(['@@ -2,7 +2,7 @@', '@@ -47,7 +47,7 @@']);
    expect(diff).toContain('\n-OLD FIVE');
    expect(diff).toContain('\n+NEW FIVE');
    expect(diff).toContain('\n-OLD FIFTY');
    expect(diff).toContain('\n+NEW FIFTY');
    // The untouched middle of the body is not rendered.
    expect(diff).not.toContain('line20');
    expect(diff).not.toContain('line35');
  });

  it('overwrite_all_option_overwrites_without_questions_and_status_only_in_a_tty', () => {
    const planner = writeMd('kiki-planner', CUSTOM_PLANNER);
    const reviewer = writeMd('kiki-reviewer', CUSTOM_REVIEWER);
    const printed: string[] = [];
    let asked = 0;

    const results = refreshInstalledAgentPrompts(
      [
        { name: 'kiki-planner', file: planner, text: readFileSync(planner, 'utf8') },
        { name: 'kiki-reviewer', file: reviewer, text: readFileSync(reviewer, 'utf8') },
      ],
      {
        interactive: true,
        overwriteAll: true,
        choose: () => { asked += 1; return 'keep'; },
        print: line => printed.push(line),
      },
    );

    expect(asked).toBe(0);
    expect(results.map(result => result.outcome)).toEqual(['overwritten', 'overwritten']);
    const output = printed.join('\n');
    expect(output).toContain('[updated]');
    expect(output).not.toContain('CUSTOM PLANNER SENTINEL');
    expect(output).not.toContain('CUSTOM REVIEWER SENTINEL');
    expect(output).not.toContain('@@ ');
  });

  it('overwrite_all_option_overwrites_and_is_status_only_without_a_tty', () => {
    const custom = injectBeforeManaged(nativeAgentContent('kiki-reviewer'), 'FORCE NONTTY SENTINEL');
    const file = writeMd('kiki-reviewer', custom);
    const printed: string[] = [];

    const [result] = refreshInstalledAgentPrompts(
      [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
      { interactive: false, overwriteAll: true, print: line => printed.push(line) },
    );

    expect(result.outcome).toBe('overwritten');
    const output = printed.join('\n');
    expect(output).toContain('[updated]');
    expect(output).not.toContain('[pending]');
    statusOnly(output, 'FORCE NONTTY SENTINEL');
  });

  it('overwrite_prompts_flag_is_parsed_once', () => {
    expect(parseUpdateArgs([])).toEqual({ help: false, overwritePrompts: false });
    expect(parseUpdateArgs(['--overwrite-prompts', '--global']))
      .toEqual({ help: false, overwritePrompts: true });
    expect(parseUpdateArgs(['--overwrite-prompts', '--help']))
      .toEqual({ help: true, overwritePrompts: true });
    expect(() => parseUpdateArgs(['--overwrite-prompts', '--overwrite-prompts'])).toThrow(/once/);
    expect(() => parseUpdateArgs(['--overwrite-prompts', 'positional'])).toThrow(/unsupported/);
  });

  it('refreshes_every_canonical_role_with_a_custom_body', () => {
    const agents = AGENT_NAMES.map((name) => {
      const custom = injectBeforeManaged(nativeAgentContent(name), `CUSTOM ${name}`);
      return { name, file: writeMd(name, custom), text: custom };
    });

    const results = refreshInstalledAgentPrompts(
      agents,
      { interactive: true, overwriteAll: true },
    );

    expect(results.map(result => result.outcome))
      .toEqual(AGENT_NAMES.map(() => 'overwritten'));
    for (const [index, name] of AGENT_NAMES.entries()) {
      expect(parseAgent(results[index].content, name).prompt, name)
        .not.toContain(`CUSTOM ${name}`);
    }
  });
});
