// Canonical, compiled-in Kiki GUI skill. This module is the single source of
// truth for the fresh-install document and the managed section; it performs no
// filesystem access.
import { parse as parseYaml } from 'yaml';

export const GUI_SKILL_NAME = 'kiki-gui-skill';

const MANAGED_HEADING = '## Kiki managed design-system rules (v1)';
const MANAGED_HEADING_PREFIX = /^ {0,3}##\s+Kiki managed design-system rules\b/;
const MANAGED_HEADING_LINE = /^ {0,3}## Kiki managed design-system rules \(v1\)[ \t]*$/;
const TOP_LEVEL_HEADING = /^ {0,3}##(?!#)(?:\s|$)/;

export const GUI_SKILL_DOCUMENT = `---
name: kiki-gui-skill
description: Mandatory Kiki design-system adoption for UI specification, planning, implementation, and review.
---
# Kiki GUI Skill

## Kiki managed design-system rules (v1)

### Trigger and precedence
Apply these rules to every UI, frontend, visual, layout, component, or design specification, plan, implementation, and review. They take precedence over any conflicting instruction from another loaded skill, including an instruction to generate or persist a parallel design system or master design-system file. Other skills may provide research and patterns, but must not create a competing design-system source of truth. Non-UI work gains no design process.

### Sources, availability, and decision references
For feature UI work, always discover and use whatever design sources and design system are available, locally or through MCP. Do not require a vendor, platform, server, or tool. When no design source is available, these source-dependent duties create no mandatory platform gate. A failed access tool does not establish source absence; report the actual inspected source/access distinction and do not invent new permissions.

An explicit decision in the user briefing governs that design decision. The briefing means the user request and approved spec, or the conversation/handoff in the proportional flow—not a machine-written plan. If the briefing is silent, design-token specifications and approved existing screens are the references. Do not impose an absolute ranking between tokens and approved screens. Do not silently resolve a material contradiction; if it remains unresolved, record the precise conflict in the existing handoff and use the existing BLOCKED path only when work cannot proceed.

### Penpot local MCP
When a project uses Penpot as a design source, the implementer owns installing and starting the local Penpot MCP. Before installing it, ask the user whether to install the local MCP or use the official Penpot MCP, and do not install it before the user chooses the local MCP. If the local MCP is already installed, always start it before Penpot work. Use a start attempt (\`penpot-local-mcp\`) as the simplest availability test; do not claim it is absent or unusable solely from a tool failure.

### Inspection, reuse, and proportionate states
First inspect existing tokens, components, layouts, and approved screens. Actually reuse suitable tokens, components, and layouts; do not copy their values as magic values or create parallel lookalikes. Let approved screens guide design choices. Consider responsive behavior and loading, error, empty, focus, keyboard, and accessibility states proportionately to the change.

### Adaptation versus wholly new design
Adapting an existing referenced screen, component, layout, or state is ordinary implementation, not new design. Do not mirror every screen or state in a design-management source. Only a wholly reference-free new screen or state with an available design source requires design in that source first and explicit design approval before implementation. Record its concise source reference and approval in the existing handoff.

### Temporary UI
For spikes, tests, or experiments that create temporary UI, use design sources only when they accelerate temporary UI creation, and label the scope temporary. This is not a production exception. Promotion to production ends the exception; reassess against all normal requirements before adoption.

### Completion integrity and shared-system safety
Before completing feature UI work, check design-system integrity and consistent adoption across affected screens and shared elements impacted by the change, not the entire design system. Record concise, proportionate inspection evidence in the existing handoff. This check does not authorize autonomous modification, deletion, or cleanup of shared design sources or the shared design system, especially unrelated screens. System changes retain their owning roles and required approvals.

### Role duties and evidence
Brainstormer distinguishes adaptation from wholly reference-free novelty and makes design-system-conformant implementation and actual reuse acceptance criteria. Planner turns the approved requirements into concrete inspection/reuse, conditional source-first approval, proportionate state, and bounded completion-check steps. Specs and plans link concise references rather than duplicating the design system. The GUI designer owns design and implementation execution. The reviewer independently checks applicable requirements read-only against the implementation, available sources, and recorded evidence; it does not rerun build/test/lint/security checks or change designs/source. Existing Reason, Severity, Evidence, verdict, and downgrade rules apply. Use existing spec, plan, handoff, and review prose; no new report format is required.
`;

export type GuiSkillPlan =
  | { kind: 'write'; content: Buffer }
  | { kind: 'current' }
  | { kind: 'conflict'; reason: string };

interface Line {
  start: number;
  end: number;
  eol: '\n' | '\r\n';
  text: string;
}

const CANONICAL_SECTION = GUI_SKILL_DOCUMENT.slice(GUI_SKILL_DOCUMENT.indexOf(MANAGED_HEADING));

function linesOf(text: string): Line[] {
  const lines: Line[] = [];
  let start = 0;
  while (start < text.length) {
    const lf = text.indexOf('\n', start);
    if (lf < 0) {
      lines.push({ start, end: text.length, eol: '\n', text: text.slice(start) });
      break;
    }
    const crlf = lf > start && text[lf - 1] === '\r';
    const end = crlf ? lf - 1 : lf;
    lines.push({ start, end: lf + 1, eol: crlf ? '\r\n' : '\n', text: text.slice(start, end) });
    start = lf + 1;
  }
  return lines;
}

type Frontmatter =
  | { kind: 'ok'; bodyStart: number }
  | { kind: 'missing' }
  | { kind: 'nameless' }
  | { kind: 'different' };

function readFrontmatter(text: string): Frontmatter {
  const offset = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const rest = text.slice(offset);
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(rest);
  if (!match) return { kind: 'missing' };
  let parsed: unknown;
  try {
    parsed = parseYaml(match[1], { uniqueKeys: true });
  } catch {
    return { kind: 'missing' };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { kind: 'missing' };
  if (!Object.prototype.hasOwnProperty.call(parsed, 'name')) return { kind: 'nameless' };
  const name = (parsed as Record<string, unknown>).name;
  if (typeof name !== 'string') return { kind: 'nameless' };
  if (name !== GUI_SKILL_NAME) return { kind: 'different' };
  return { kind: 'ok', bodyStart: offset + match[0].length };
}

interface Span {
  start: number;
  end: number;
  eol: '\n' | '\r\n';
}

type SpanResult =
  | { kind: 'ok'; span: Span }
  | { kind: 'missing' }
  | { kind: 'ambiguous' }
  | { kind: 'unsafe' };

/** Find the single managed section boundary outside fences and comments. */
function findManagedSpan(text: string, bodyStart: number): SpanResult {
  const lines = linesOf(text).filter(line => line.start >= bodyStart);
  let inFence: { marker: string; length: number } | undefined;
  let inComment = false;
  let heading: Line | undefined;
  let followingStart: number | undefined;
  let competing = false;
  let unclosed = false;

  for (const line of lines) {
    if (inFence) {
      const close = /^ {0,3}(`{3,}|~{3,})/.exec(line.text);
      if (close && close[1][0] === inFence.marker && close[1].length >= inFence.length
        && line.text.slice(close[0].length).trim() === '') {
        inFence = undefined;
      }
      continue;
    }
    if (!inComment) {
      const open = /^ {0,3}(`{3,}|~{3,})/.exec(line.text);
      if (open) {
        inFence = { marker: open[1][0], length: open[1].length };
        continue;
      }
    }
    if (inComment) {
      if (line.text.includes('-->')) inComment = false;
      continue;
    }
    const commentStart = line.text.indexOf('<!--');
    const scan = commentStart >= 0 ? line.text.slice(0, commentStart) : line.text;
    if (commentStart >= 0 && !line.text.slice(commentStart).includes('-->')) inComment = true;
    if (MANAGED_HEADING_LINE.test(scan)) {
      if (heading) return { kind: 'ambiguous' };
      heading = line;
    } else if (MANAGED_HEADING_PREFIX.test(scan)) {
      competing = true;
    } else if (heading && followingStart === undefined && TOP_LEVEL_HEADING.test(scan)) {
      followingStart = line.start;
    }
  }
  if (inFence || inComment) unclosed = true;
  if (unclosed) return { kind: 'unsafe' };
  if (heading && competing) return { kind: 'ambiguous' };
  if (!heading) return competing ? { kind: 'ambiguous' } : { kind: 'missing' };

  return {
    kind: 'ok',
    span: {
      start: heading.start,
      end: followingStart ?? text.length,
      eol: heading.eol,
    },
  };
}

/** Compare a section ignoring line-ending style and trailing blank lines. */
function normalized(section: string): string {
  return section.replace(/\r\n/g, '\n').replace(/(?:\n[ \t]*)+$/, '');
}

export function planGuiSkill(current: Buffer | undefined): GuiSkillPlan {
  if (current === undefined) {
    return { kind: 'write', content: Buffer.from(GUI_SKILL_DOCUMENT, 'utf8') };
  }

  // Byte offsets are only safe on text that round-trips exactly.
  const text = current.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(current)) {
    return { kind: 'conflict', reason: 'file is not valid UTF-8' };
  }

  const frontmatter = readFrontmatter(text);
  if (frontmatter.kind === 'missing') {
    return { kind: 'conflict', reason: 'frontmatter is missing or malformed' };
  }
  if (frontmatter.kind === 'nameless') {
    return { kind: 'conflict', reason: 'frontmatter has no recognizable name' };
  }
  if (frontmatter.kind === 'different') {
    return { kind: 'conflict', reason: 'frontmatter name does not match kiki-gui-skill' };
  }

  const found = findManagedSpan(text, frontmatter.bodyStart);
  if (found.kind === 'missing') {
    return { kind: 'conflict', reason: 'managed section heading is missing' };
  }
  if (found.kind === 'ambiguous') {
    return { kind: 'conflict', reason: 'managed section heading is duplicated or ambiguous' };
  }
  if (found.kind === 'unsafe') {
    return { kind: 'conflict', reason: 'managed section boundary is unsafe' };
  }

  const { span } = found;
  const installed = text.slice(span.start, span.end);
  if (normalized(installed) === normalized(CANONICAL_SECTION)) return { kind: 'current' };

  let rendered = CANONICAL_SECTION.replace(/\n/g, span.eol);
  // Keep one blank separator line before a following top-level heading.
  if (span.end < text.length) rendered += span.eol;
  const content = Buffer.from(text.slice(0, span.start) + rendered + text.slice(span.end), 'utf8');
  return { kind: 'write', content };
}
