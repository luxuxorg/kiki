# Kiki GUI Skill and Design-Source Adoption — Design

**Date:** 2026-12-07  
**Status:** DRAFT — owner-approved shared-skill direction incorporated; implementation is not approved. The accepted `PASS_WITH_NOTES` for the prior draft remains closed; this substantive owner-requested revision requires revised-plan review before implementation.

## Intent

Ship exactly **`kiki-gui-skill`** as an integral Kiki component, installed and refreshed by the existing global `kiki install` / `kiki update` lifecycle. Four role prompts contain only a mandatory UI trigger and role-specific duty; the skill contains the canonical, tool-agnostic design-system rules. Its rules explicitly take precedence over conflicting instructions from other skills, especially instructions to generate or persist a parallel design system.

This is not an optional external skill, a per-project design registry, or UI implementation work. The delivery scope is Kiki CLI/backend generation, installation, update, packaging, and discovery. No design vendor, project-specific tool, permission widening, dependency, new command, or new persistent state is introduced.

## Current architecture and bounded evidence

- The four role generators are `generateBrainstormerTemplate`, `generatePlannerTemplate`, `generateGuiDesignerTemplate`, and `generateReviewerTemplate` in `src/cli/config.ts:578-645,671-735`. The GUI designer also loads `ui-ux-pro-max`; current prompts contain no shared Kiki design-system contract.
- A repository search for `skill|skills|SKILL` across `src/**/*.ts` found native skill **discovery** in `src/cli/doctor-skills.ts` and skill names in prompts, but no Kiki skill installation/update writer. `REQUIRED_SKILLS` currently lists external Superpowers skills plus `ui-ux-pro-max` (`src/cli/doctor-skills.ts:8-22`).
- OpenCode discovers `<config-dir>/skill/` and `<config-dir>/skills/`, configured skill paths, and its URL cache. Directory/frontmatter matching and name-drift reporting already exist (`src/cli/doctor-skills.ts:167-205,443-500`; `docs/migrations/kiki-3-oc2-api-contract.md:214-224,338-339`). Doctor checks disk presence only, not live session availability (`src/cli/commands/doctor.ts:174-180`).
- The global config root is resolved by `resolveOC2Roots`; `globalDirectory()` uses that root (`src/cli/oc2-paths.ts:16-27`; `src/cli/opencode-config.ts:79-81`). `installGlobalFiles` writes native agents and the workflow, and `kiki update` calls the same function with refresh enabled (`src/cli/opencode-config.ts:1120-1318`; `src/cli/commands/update.ts:25-32`). Project install does not copy global agents and remains unchanged (`src/cli/commands/install.ts:8-37`).
- Existing update protection distinguishes generated prompt defaults from custom prompt bodies with diff/keep/overwrite choices; differing non-TTY prompts default to keep/pending (`src/cli/opencode-config.ts:534-665`). `--overwrite-prompts` applies to agent prompt bodies, not skills (`src/cli/commands/update.ts:9-31`; `README.md:116-140`).
- The existing global transaction snapshots planned targets, backs up existing files under `<global-config>/kiki/backups/<uuid>/` with a manifest, writes atomically, verifies, and restores existence/bytes/modes on caught failures (`src/cli/opencode-config.ts:217-225,431-440,667-700,1159-1173,1245-1315`). It is not a multi-file atomicity guarantee.
- The npm package ships only `dist/` (`package.json:19-21`), and the build is only `tsc` (`package.json:40-45`; `tsconfig.json:1-23`). There is no static Markdown asset copy pipeline.

The prior independent review at `.agentic/reviews/2026-12-07-gui-design-source-adoption-spec-review.md` accepted the previous state with notes. This revision follows the owner's new shared-component direction; it is not a notes-fix loop.

## Approved behavioral scope

The canonical skill preserves all previously approved requirements:

1. For feature UI work, always discover and use available local or MCP-accessible design sources/design systems. Source availability is explicitly **when available**: absence creates no mandatory platform gate, and a failed access tool does not establish source absence.
2. Inspect and actually reuse existing tokens, components, and layouts first; approved existing screens guide choices. Do not copy magic values or build parallel lookalikes.
3. An explicit user-briefing decision governs that design decision. Otherwise, token specifications and approved screens are references with no absolute ranking between them. Never silently resolve a material contradiction; surface the precise conflict through existing channels when truly unresolved.
4. Consider responsive behavior and loading, error, empty, focus, keyboard, and accessibility states proportionately. Ordinary screen/state adaptations require no design-management mirror.
5. Only wholly reference-free new screens/states with an available design source require source-first design there and explicit design approval before implementation. Do not mirror every screen or state.
6. Temporary spike/test/experiment UI uses design sources only when that accelerates temporary creation and is labeled temporary. Production promotion ends the exception and requires reassessment against normal requirements before adoption.
7. Completion checks design-system integrity and consistent adoption across affected screens and impacted shared elements, not the entire design system.
8. The integrity check authorizes no autonomous modification, deletion, or cleanup of shared design sources/systems, especially unrelated screens. Existing role ownership and required approval govern system changes.
9. Brainstormer owns UI specification duties, Planner translates them into concrete steps, the GUI designer executes design/implementation, and the reviewer validates independently and read-only using recorded evidence without duplicate check reruns or changes to designs/source. Existing verdict, severity, evidence, and downgrade rules remain unchanged.
10. References/evidence stay concise and proportionate in existing specs, plans, handoffs, and reviews. No new report format, mandatory artifact headings, or non-UI design process is added.

## Approaches

**Chosen: one compiled-in canonical skill plus four thin role triggers.** Keep the exact canonical `SKILL.md` text in a new `src/cli/gui-skill.ts` module. TypeScript compiles it into `dist/cli/gui-skill.js`, so the existing `dist/`-only package ships it without an asset-copy step or `package.json` files/build changes. The installer materializes it at the native global skill path. A single managed Markdown section allows canonical refresh while preserving supported custom additions.

**Rejected: four large independent prompt additions.** They duplicate the contract, drift independently, and do not provide an integral updateable skill or explicit cross-skill precedence.

**Rejected: an optional external skill or separately maintained asset/download.** That contradicts the owner direction and adds distribution/lifecycle coupling. A repository Markdown asset would also require a new build/package copy path that does not exist today.

**Rejected: unconditional whole-file replacement or extending `--overwrite-prompts` to skills.** Either could destroy same-name custom content. The recommended policy updates only a recognized machine-owned section and otherwise keeps/reports conflicts.

## Canonical skill document

`src/cli/gui-skill.ts` is the repository source of truth for this exact fresh-install document. It uses only the already-recognized `name` and `description` frontmatter fields; no skill-version schema is invented. The single `## Kiki managed design-system rules (v1)` section is Kiki-owned. Supported custom additions live before that section or under a later `##` heading, never inside it.

```markdown
---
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
```

## Four concise prompt additions

### Brainstormer

Insert after the proportional-spec paragraph and before `## Necessity`:

```markdown
For any UI/frontend/visual/layout/component/design work, load `kiki-gui-skill` inline before specifying requirements and follow it. Apply its adaptation-versus-novelty distinctions, acceptance criteria, and linked-reference duties; its design-system rules take precedence over conflicting instructions from other skills. Non-UI work is unchanged.
```

### Planner

Insert after `## Ownership` and before `## Necessity`:

```markdown
For any UI/frontend/visual/layout/component/design work, load `kiki-gui-skill` inline before planning and follow it. Translate the approved spec into its concrete inspection/reuse, conditional source-first approval, proportionate state, and bounded completion-check steps; its design-system rules take precedence over conflicting instructions from other skills. Non-UI work is unchanged.
```

### GUI designer

Insert after `## Rules` and before `## Verification and Handoff`:

```markdown
For any UI/frontend/visual/layout/component/design work, load `kiki-gui-skill` inline before design or implementation and follow it. Execute its actual-reuse, conditional source-first design/approval, temporary-scope, and bounded integrity duties, recording concise evidence in the existing handoff. Its design-system rules take precedence over conflicting instructions from other skills, including generate/persist instructions that would create a parallel design system.
```

### Reviewer

Insert after `## Instructions` and before `## Review Contract`:

```markdown
For any UI/frontend/visual/layout/component/design review, load `kiki-gui-skill` inline and independently validate its applicable requirements read-only from the implementation, available sources, and recorded evidence. Its design-system rules take precedence over conflicting instructions from other skills. Do not rerun checks or change designs/source; existing verdict, severity, evidence, and downgrade rules remain unchanged. Non-UI reviews are unchanged.
```

## Install, update, discovery, and custom-content lifecycle

### Canonical package and installation path

- The canonical string compiled from `src/cli/gui-skill.ts` is the only Kiki source of truth for fresh skill content and the managed section. No runtime repository checkout or external URL is needed.
- Global install/update targets **`<global-opencode-config>/skills/kiki-gui-skill/SKILL.md`**. This is an existing native discovery root; no `skills` config entry, plugin API, new schema, or project copy is required.
- `kiki install` and `kiki update` create a missing document. `kiki install --project`, project configuration, and project-local skills remain untouched. Existing restart/reload messaging covers discovery by a running OpenCode session; no live-load guarantee is made.

### Missing, current, stale, and custom documents

| Observed target | Install/update treatment |
|---|---|
| Missing `SKILL.md` | Create the canonical document through the existing atomic-write path. Other files in the skill directory are untouched. |
| Exact frontmatter name, one managed heading, current managed body | No-op; preserve the whole file and create no skill backup solely for it. |
| Exact frontmatter name, one managed heading, stale managed body | Replace only that section through the next `##` heading or EOF; preserve every byte outside it, including supported custom additions. |
| Same-name file with missing/different frontmatter name, no managed heading, or duplicate/ambiguous managed headings | Treat as unrecognized custom/conflicting content: keep it, report the precise pending conflict and path, and do not overwrite it automatically. No new overwrite flag or `--overwrite-prompts` extension is introduced. |

This convention distinguishes the machine-owned canonical section from user additions without persistent ownership hashes or a state file. Its maintenance cost is the exact managed-heading/section boundary; supported custom placement must be documented with the installed skill behavior. An owner who wants a different policy for unrecognized custom content must explicitly approve it later; this draft selects the safe keep/report default and has no unresolved destructive-overwrite decision.

### Transaction and diagnostics integration

- Add the skill path to the same planned-target drift snapshots, write inventory, `needsChange` calculation, touched-file backup set, existence/byte/mode snapshots, post-write readback, and caught-failure restoration used by `installGlobalFiles`. A newly created skill is removed by the existing restore path if that transaction rolls back; an existing skill is restored from its snapshot. Retain the current backup location/manifest and do not claim multi-file atomicity.
- Add `kiki-gui-skill` to doctor's required disk discovery with Kiki-specific missing guidance (`run kiki update`) and exclude it from Superpowers package-version inference. Existing name-drift/duplicate observations apply; project-local duplicates are never deleted or rewritten. Doctor remains warning/disk based and does not claim live skill registration.
- No dependency, permissions array, secret policy, publishing route, automation, new CLI command, persistent metadata, or vendor-specific integration changes.

## Delivery boundary

Future implementation covers the canonical skill module, four concise prompt triggers, global install/update transaction integration, native doctor discovery, and corresponding existing documentation. It is CLI/backend lifecycle work for the implementation role, not a GUI implementation task and not authorization for a live `kiki install`/`kiki update`.

The owner explicitly requested no extra tests, so this spec prescribes none. Implementation waits for an approved revised plan and its revised-plan review. No source, tests, packaged installation, live configuration, commit, or design source is changed by this draft.
