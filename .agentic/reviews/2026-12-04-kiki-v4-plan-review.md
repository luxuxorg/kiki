# Plan-Review: Kiki v4 Boundaries (Plan A)

- **Plan:** `docs/superpowers/plans/2026-12-04-kiki-v4-boundaries.md`
- **Spec:** `docs/superpowers/specs/2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md` (Rev. 3, FREIGEGEBEN; G = Automations an, F = kein Watchdog, H = Overrides erweitern Rechte)
- **Ziel:** OpenCode 2.4.4 (`opencode --version` → `opencode v2.4.4`)
- **Datum:** 2026-12-04 · **Reviewer:** kiki-reviewer (nur gelesen; keine Quell-, Konfigurations- oder Prompt-Änderungen)

## Verdict: FAIL

Reason der blockierenden Punkte: **plan** (B1–B6). Es gibt keinen blockierenden Implementierungs- oder Guardrail-Befund. Zwei Spec-Hinweise (N1, N2) sind als Notizen für eine Owner-Entscheidung aufgeführt.

Der Kern des Plans ist richtig: die Rollen-Arrays, die Reihenfolge (letzte passende Regel gewinnt), die 15 Außenrand-Asks am Ende jeder Rolle, die Historian-Abgrenzung und der Reviewer-Scope entsprechen §5/§6 und der OC2-Doku. Der Plan behandelt aber **bestehende Installationen** nicht. Genau dort entstehen ein Weg zur Selbstfreigabe (B1), ein Abbruch von `kiki update` (B2) und Reste der alten `/tmp`-Rechte (B3). Außerdem beweisen die geplanten Tests die Review-Focus-Punkte nur scheinbar (B4), und die Testanpassungen sind so lückenhaft, dass Zwischenstände rot bleiben (B5).

---

## Grundlage der Prüfung

- Plan und Spec vollständig gelesen.
- Code: `src/cli/config.ts` (Z. 121–382, 453–455, 780–929), `src/cli/opencode-config.ts` (Z. 1–47, 145–248, 405–620, 775–1350), `src/cli/permission-consolidation.ts` (Kopf, Z. 6927–6985), `src/cli/commands/permissions.ts` (Z. 1–40).
- Tests: `tests/cli/config-readonly-git.test.ts`, `config-worktrees.test.ts`, `oc2-permissions.test.ts` (Z. 102–390), `permission-baseline-simplification.test.ts` (Z. 80–170), `tests/integration/oc2-security-boundaries.test.ts` (Z. 560–1005), `oc2-baseline-worktree.test.ts`, `oc2-permission-request-matcher.test.ts` (Z. 1–40, 300–330); dazu ein `grep` über `tests/` nach allen betroffenen Literalen.
- OC2-Doku: `https://opencode.ai/docs/permissions` (Matching, ` *`-Suffix, Directories, Scanner, Defaults, Agents, Approvals). Die Q6/Q7-Belege stammen aus `.agentic/reviews/2026-12-04-kiki-v4-oc2-alignment-review.md`.
- Begrenzte, nur lesende Probe gegen die gebauten `dist/`-Module: Welche heutigen Rollen-Tupel sind in `HISTORICAL_GENERATED_SEQUENCES` bekannt? Das Skript lag unter `/tmp/opencode/kiki-probe.mjs`; es hat nichts geschrieben und keinen Netzzugriff benutzt.
- Nur lesende Zählung in der Live-Konfiguration (keine Inhalte ausgegeben): `~/.config/opencode/opencode.jsonc` hat 1 Managed-Permissions-Begin-Marker, 16 Zeilen mit `"/tmp/**"` und keinen `worktree`-Schlüssel. Alle 8 Dateien `~/.config/opencode/agents/kiki-*.md` enthalten `Kiki managed permission requests`.
- Alignment: `.agentic/kiki/alignment.json` frisch gelesen. Die drei Guardrails (Secrets, parametrisierte Queries, Stacktraces) berührt der Plan nicht. OWASP und SOC 2 sind nur Kontext.

---

## Blockierende Punkte

### B1 — Die Shell-Asks verschwinden, das CLI und die installierten Prompt-Abschnitte bleiben: Agenten können sich selbst Rechte geben
- **Reason:** plan · **Severity:** critical
- **Evidence:**
  - Plan Task 2 Step 3: „Remove the two `kiki permissions add/remove` asks from `leanRoleRules`.“ Kein Task löscht das CLI. Der Scope schließt nur Phase 3/4/5 aus, und die CLI-Löschung aus Spec §9 C („`kiki permissions` CLI: löschen“) ist keinem Plan zugeordnet.
  - `src/cli/commands/permissions.ts:39`: „The native permission ask is the human approval; the CLI validates shape only.“ Das CLI bleibt über `src/cli/index.ts:47` erreichbar. Ohne den Ask läuft `kiki permissions add <res> --agent <role> --action edit --apply` unter `allow shell *` **ohne Nachfrage**. Es schreibt Projekt-Rechte, die nach H die Rolle erweitern. Die untracked Datei `opencode.jsonc` im Repo zeigt solche angehängten Allows für `kiki-implementer`.
  - Der Plan entfernt den Abschnitt nur aus *generierten* Prompts. `nativeAgentContent` behält bei bestehender Datei den alten Prompt (`src/cli/opencode-config.ts:465-469`). `refreshInstalledAgentPrompts` behält ihn ohne TTY bzw. bei „keep“ (`:571-573`, `:613-619`). Alle 8 installierten Agenten enthalten den Abschnitt heute noch, und er weist an, genau diesen Befehl mit `--apply` auszuführen.
  - Ergebnis nach Task 2: Installierte Prompts fordern einen Weg zur Selbstfreigabe, dessen menschliche Freigabe es nicht mehr gibt. Das verletzt Spec §5 („Kein Grant-Pfad für Agenten“), §9 C und Abnahmekriterium 8.
- **Erforderlich:** eine der beiden Optionen.
  - (a) Task 2 löscht CLI, Routing, `permission-requests.ts` und deren Tests, und das Update entfernt den alten Abschnitt `## Kiki managed permission requests (v1)` aktiv aus installierten Prompts. Das ist auch ohne Overwrite eine gezielte, getestete Migration des exakt bekannten Fragments.
  - (b) Die beiden Asks bleiben, bis das CLI gelöscht ist.

  In beiden Fällen braucht es einen Upgrade-Test mit einem installierten Prompt, der das alte Fragment enthält.

### B2 — `kiki update` bricht auf jeder bestehenden Installation ab (Managed-Top-Level-Fragment)
- **Reason:** plan · **Severity:** major
- **Evidence:** `inspectManagedBlock` vergleicht den markierten Block exakt mit dem *neuen* `generateGlobalPermissions()` und wirft sonst `managedDrift` (`src/cli/opencode-config.ts:951-953`, Aufruf `:1015-1022`, Preflight `:1173`). Bestehende Installationen haben den Block `[git push *]`; die Live-Konfiguration hat genau einen Begin-Marker. Nach Task 1 meldet das Update „Modified managed permissions fragment“ und schreibt nichts. Der Plan erwähnt das nicht. Die Tests in `tests/cli/managed-global-fragments.test.ts` erzeugen ihren Block mit dem aktuellen Generator und finden den Fehler deshalb nicht.
- **Erforderlich:** frühere exakte Managed-Blöcke (mindestens `[{shell, git push *, ask}]`) als ersetzbar anerkennen, mit Test „Upgrade v3.2-Block → v4-Block, byte-stabil beim zweiten Lauf“.

### B3 — Die alten `/tmp`-Rechte überleben das Update als „Custom“-Regeln
- **Reason:** plan · **Severity:** major
- **Evidence:** Die Probe gegen `HISTORICAL_GENERATED_SEQUENCES` ergibt für alle Rollen außer Implementer und GUI-Designer diese unbekannten Tupel: `edit /tmp/** allow`, `edit tmp/** allow`, `external_directory /tmp/** allow`, `external_directory tmp/** allow`. Reviewer und Escalation haben nur die beiden `edit`-Tupel unbekannt; bei Implementer und GUI-Designer ist nur `git push *` unbekannt. `classifyPermissionSources` stuft unbekannte Tupel als Custom ein (`src/cli/permission-consolidation.ts:6959-6985`). Der Installer hängt sie an das neue Array an (`src/cli/opencode-config.ts:1184-1185`; die neuen Arrays haben keinen Secret-Tail, also landen die Customs ganz am Ende). Die Live-Konfiguration enthält 16 solche Zeilen. Folgen auf jeder aktualisierten Installation:
  - `/tmp/**` und `tmp/**` bleiben bestehen, entgegen der Global Constraint des Plans und Spec §5 („entfallen“).
  - Der Reviewer kann `/tmp/**` und das projektlokale `tmp/**` beschreiben, entgegen Abnahmekriterium 5 („kann sonst nichts ändern“).
  - Ältere Spec 2026-12-03 §3: „Kein Migrationscode“. Diese Annahme trägt hier nicht.
- **Erforderlich:** Die exakte v3.2-Ausgabe von `generateAgentPermissions()` (Stand `77c627f`) als historische Sequenz aufnehmen, in `src/cli/permission-consolidation.ts` und `tests/fixtures/kiki-permission-history.json`. Dazu ein Test „Upgrade aus v3.2-Arrays → exakt v4-Arrays, keine Customs“.

### B4 — Die Tests zu Review Focus 1/2 bestätigen nur scheinbar, und die Nachweis-Reihenfolge widerspricht Spec §12
- **Reason:** plan · **Severity:** major
- **Evidence:**
  - Task 4 Step 1: „Keep the existing compound-push case. Add a case for `git -C <fixture> push …` … Add a case for `lftp …`“. Der bestehende Fall `git-compound-push` (`tests/integration/oc2-security-boundaries.test.ts:846`) läuft mit `permissions: [ask, allowExact('stub-safe'), allowExact('git status --short')]` (`:826-829`), also mit `shell * ask`. Auch `security_gate_rejects_unsafe_execution` nutzt `[ask, allowExact('stub-safe')]` (`:578-580`). Dort würde `git -C … push` und `lftp` auch dann `ask-rejected` liefern, wenn `git * push *` oder `lftp *` fehlte. Der Plan legt nicht fest, dass diese Fälle mit `generateAgentPermissions(DEFAULT_CONFIG)['kiki-implementer']` laufen müssen, also `allow shell *` und Asks am Ende. Ebenso fehlt eine Positivkontrolle unter demselben Array (`git status`, `git -C <dir> status` → `executed`).
  - Spec §12 Phase 2: „Abnahmekriterien 1, 3, 4, 5, 7 nachweisen; **danach** den `kiki permissions`-Agentenweg entfernen.“ Der Plan entfernt den Weg in Task 2 und weist erst in Task 4 nach. Für Kriterium 1 (Null-Freigaben für src/tests/package.json/Lockfile/Skript), 3 („genau eine“ Nachfrage, „einmal“ führt aus, Child-Session), 4 (`/tmp/opencode/**` lesen/schreiben ohne Nachfrage) und 5 (Reviewer/Historian zur Laufzeit) plant er keinen echten Laufzeitnachweis. Die Self-Review-Zeile „acceptance criteria 1–8 → Tasks 3–4“ behauptet zu viel.
- **Erforderlich:** Alle Außenrand-Fälle (compound, `git -C`, `lftp` als Stub, bare `git push`) und die Positivkontrollen laufen gegen das generierte Rollen-Array. Kriterium 1/4/5 bekommt Edit-Probes mit dem Fixture-Provider unter dem generierten Array: Implementer → `package.json`, `scripts/x`, `/tmp/opencode/x` `completed`; Reviewer → `src/x` `error`; Historian → `docs/superpowers/x`, `.agentic/reviews/x`, `.agentic/kiki/TASK_REGISTRY.json` `error`. Für Kriterium 3 kann die vorhandene Plugin-Entscheidungs-Infrastruktur (`reject`/`once`) aus `tests/integration/oc2-permission-request-matcher.test.ts:300-330` dienen; sonst muss der Plan einen manuellen TUI-Nachweis ausweisen. Diese Nachweise müssen vor Task 2 liegen oder Task 2 muss ausdrücklich nachgelagert werden.

### B5 — Die Testanpassungen in Task 1 und Task 2 sind unvollständig; „Expected: PASS“ ist nicht erreichbar
- **Reason:** plan · **Severity:** major
- **Evidence:**
  - **Task 1 Step 5** nennt bei `oc2-permissions.test.ts` nur `expectedTerritories`. Danach bleiben rot:
    - Z. 236-240: die erwartete Edit-Liste mit `/tmp/**` und `tmp/**`.
    - `security_shell_matrix_all_eight_roles` (Z. ~295-330): Die „Routine“-Liste erwartet `allow` für `ssh deploy@example.com`, `npm publish`, `yarn publish`, `pnpm publish`, `gh pr view 42`, `gh pr list`, `gh repo view`, `gh pr merge 42`, `gh release create v1.0.0`, außerdem die Ask-Liste in Z. 323.
    - `configured_publishing_commands_run_under_the_shell_baseline` (Z. 335-355, `npm publish` → `allow`).
    - Z. 380 (`external_directory`).

    `tests/cli/permission-baseline-simplification.test.ts` fehlt ganz, obwohl Z. 86 (`[pushAsk]`), 96 (Summe 106), 105-113 (`external_directory`-Anzahl, `/tmp`-Grants, `.worktree`-Verbot) und 120-124 (Ask-Liste) brechen. Das sind Vertragsentscheidungen, zum Beispiel dass `gh pr view` jetzt nachfragt (G1). Der Planer muss sie treffen, nicht der Ausführende.
  - **Task 2 Step 4** führt `config-v4-boundaries.test.ts` aus, bevor Step 5 `PERMISSION_ASKS` entfernt. Nach Step 3 fehlen die Asks, der Test erwartet sie noch, also rot statt „PASS“.
  - **Task 2 Step 1/3:** Der neue Test prüft die Automations-Zeile in *allen* `generateAllTemplates`, auch `workflow`. Der Workflow erhält aber keinen Baseline-Abschnitt (`src/cli/config.ts:790`: nur `withPermissionRequestPrompt`). Mit „Add the automation rule to the shared baseline behavior text“ bleibt der Test rot.
  - **Task 2 Step 3:** „remove the `withPermissionRequestPrompt` import and its call in `nativeAgentContent`“. Es gibt aber drei Aufrufe (`src/cli/opencode-config.ts:468`, `:485`, `:572`). `PERMISSION_REQUEST_BODY` existiert nicht; die exportierte Konstante heißt `PERMISSION_REQUEST_FRAGMENT` (`src/cli/config.ts:363`) und wird von `tests/cli/loop-controls.test.ts:7`, `install-transaction.test.ts:35` und `permission-baseline-simplification.test.ts:4` importiert.
  - Die Suchregel in Task 2 Step 5 (nur `Kiki managed permission requests` und `kiki permissions add`) findet die Fälle `generateGlobalPermissions`, Summe, `/tmp`, Shell-Matrix nicht. `npx vitest run tests/cli` bleibt rot.
- **Erforderlich:** Für Task 1 und Task 2 alle betroffenen Testdateien und Fälle mit der neuen Soll-Aussage benennen, Step 4 und Step 5 in Task 2 tauschen, den Workflow-Fall entscheiden, die drei Aufrufstellen und den richtigen Konstantennamen nennen.

### B6 — `worktree.directory` wird global gesetzt, ohne `.gitignore`-Schutz in den Projekten
- **Reason:** plan · **Severity:** major
- **Evidence:** Task 3 ruft `ensureWorktreeDirectory(targetFile)` in `installGlobalFiles` auf, also auf `~/.config/opencode/opencode.jsonc`. Laut Doku (Q7) gilt der relative Wert damit für **jedes** Projekt des Nutzers, auch für Nicht-Kiki-Projekte. Kein Code legt `.worktrees/` in `.gitignore` an; `grep gitignore src/cli` findet nur Backup-Verzeichnisse. In Projekten ohne Eintrag erscheinen native Worktrees als untracked. `git add -A`/`git add .`, die Builder routinemäßig ausführen, nimmt ein eingebettetes Git-Verzeichnis als Gitlink auf. Der Plan wählt den globalen Ort ohne Begründung und ohne diese Nebenwirkung.
- **Erforderlich:** Der Planer entscheidet global oder Projekt (`kiki init`) und regelt `.worktrees/` in `.gitignore`, etwa über `kiki init` oder einen Hinweis in `kiki doctor`. Dazu Tests auf Install-Ebene: gesetzt, vorhandener Wert bleibt, Rollback bei Verifikationsfehler.

---

## Notizen (nicht blockierend)

- **N1 (Spec, Owner-Entscheidung): `.worktrees/**` für Builder ist zu breit.** Damit dürfen Implementer und GUI-Designer in Worktree-Kopien auch `docs/superpowers/**`, `.agentic/reviews/**` und die Registry ändern, und diese Änderungen kommen per Merge zurück. Das widerspricht G2 und Anti-Ziel 1. Die bestehende Probe `tests/integration/oc2-baseline-worktree.test.ts` (Z. 84-160) zeigt: Läuft eine Sitzung *im* Worktree, greift `src/**` über die cwd-Auflösung. Gebraucht wird der Allow nur für Sitzungen im Haupt-Checkout. Enger und gleichwertig wäre `.worktrees/*/src/**`, `.worktrees/*/tests/**` usw. (OC2-`*` umfasst `/`). Der Kommentar in `tests/cli/config-worktrees.test.ts:16-31` mit der Begründung „no fallback“ muss bei jeder Variante neu formuliert werden.
- **N2 (Spec, G1-Reibung):** `gh pr *`, `gh api *` und `gh repo *` fragen auch bei Lesebefehlen (`gh pr view/list/checks`, `gh repo view`, `gh api` GET). `git * push *` passt laut Doku-Wildcard auch auf `git commit -m "fix the push path"`. Beides sollte in README/Tests als akzeptiert dokumentiert oder durch die Spec verengt werden.
- **N3 (Wrapper):** `sh -c 'git push'`, `bash -c …` und `eval "git push"` werden laut Doku („Scanner“) als ganzer Befehl geprüft. Unter `allow shell *` ist unbelegt, ob sie fragen. Die bestehenden Wrapper-Fälle laufen unter `shell * ask` und belegen das nicht. Empfehlung: unter dem v4-Array messen und das Ergebnis dokumentieren. Zur Vorsicht: Jede `shell`-`deny`-Regel würde das Scanner-Verhalten bei nicht analysierbaren Befehlen ändern.
- **N4 (Spec-Phasen):**
  - `steps` steht in Spec §12 unter Phase 1. Der Plan verschiebt es begründet; das sollte als bewusste Abweichung oder per Owner-Zustimmung festgehalten werden.
  - Phase 0 (Q12, Laufzeitprüfung von Automations) steht laut Spec vor Phase 1. Der Plan erwähnt sie nicht. Der Fallback (Prompt-Regel) ist zwar umgesetzt, aber der Plan sollte den Stand nennen: offen, Fallback aktiv.
- **N5 (Prompt-Reste):**
  - `src/cli/config.ts:429-433` schreibt nach `/tmp/kiki-*.patch`, im Widerspruch zu „`/tmp/opencode/**` is the only scratch path“.
  - `:738` (Escalation) verweist auf „existing external-directory access“, den es nach v4 nicht mehr gibt.
  - Die Spec-§5-Regeln „Worktrees nativ anlegen, kein `git worktree add`“ und „Review im Haupt-Checkout“ stehen in keinem Prompt.
  - Die Automations-Zeile ist englisch in einem sonst deutschen Baseline-Abschnitt. Zulässig, aber uneinheitlich.
- **N6 (Commits):**
  - Die Commit-Listen von Task 2 und 3 enthalten die geänderten Tests nicht (z. B. `config-v4-boundaries`, `config-readonly-git`, `loop-controls`, `install-transaction`, `prompt-refresh`, `install`, `permission-baseline-simplification`). Task 4 lässt das versionierte `dist/` aus, obwohl `77c627f` es mitführt.
  - Der Arbeitsbaum ist unsauber: `src/cli/config.ts` enthält eine ungestagete Prompt-Änderung (Comparison-Runs), dazu `tests/cli/loop-controls.test.ts`, `README.md` und `TASK_REGISTRY.json`. `git add src/cli/config.ts` in Task 1 würde die fremde Änderung mitnehmen. Der Plan sollte einen sauberen Ausgangszustand verlangen.
- **N7 (Testdetails):**
  - Die Liste „removed“ in `config-readonly-git.test.ts` nutzt `ssh*` und `npm publish*` ohne Leerzeichen. „Verschieben“ in die Ask-Liste muss `ssh *` usw. heißen.
  - Der lokale Evaluator `effectFor`/`globToRegExp` (`tests/cli/oc2-permissions.test.ts:102-131`) bildet die OC2-Regel „` *` passt auch ohne Argumente“ nicht ab. Bare `npm publish` ergibt dort `allow`, in OC2 `ask`.
  - Der Historian-Test prüft nur die Abwesenheit von `.agentic/**`, nicht die Wirkung auf `.agentic/reviews/x` und die Registry. Mit `effectFor` wäre das in einer Zeile semantisch prüfbar; dasselbe gilt für den Reviewer-Scope (`src/x` → deny).
  - Der `lftp`-Fall sollte einen Stub nutzen statt eines echten `lftp localhost`.
  - Task 3: Temp-Verzeichnisse werden nicht aufgeräumt; „modify `tests/cli/install-*` or add …“ ist unbestimmt.
- **N8 (README):** Neben `--auto` gehört die Spec-§6-Grenze „Immer erlauben speichert eine dauerhafte Projektregel“ samt `GET/PATCH/DELETE /api/permission/saved` hinein. Ebenso: Die Top-Level-Spiegelung der 15 Asks wirkt auch auf Nicht-Kiki-Agenten (`build` usw.).
- **N9 (Opt-out):** „only when absent“ setzt `worktree.directory` bei jedem `kiki update` erneut, wenn der Nutzer den Schlüssel bewusst entfernt hat. Ein Abschalten geht nur über einen anderen Wert. Das sollte dokumentiert werden.
- **N10 (Metadaten):** Die Tasks haben keine Angaben zu `risk`, `parallel` oder `depends_on`, die der Kiki-Workflow verlangt. Sie laufen faktisch sequenziell. Eine Parallelisierungsprüfung entfällt.
- **N11:** Der Typ von `OUTBOUND_ASKS: PermissionRule[] = [...].map(...)` sollte durch den kontextuellen Rückgabetyp kompilieren. Andernfalls hilft ein kleiner Helfer `ask()` analog zu `allow`/`deny`.

---

## Antworten auf den Prüfauftrag

1. **Ausführbarkeit:**
   - Diese Teile sind vorhanden und passend: `allow`/`deny` (`config.ts:155-161`), `dirGlob`/`fileGlob` (`:121-135`, liefert `src/**`, `docs/superpowers/**`, `README*`, `CHANGELOG*`), `patchValue` und `writeAtomic` (modulintern, `opencode-config.ts:216-239`, aus `ensureWorktreeDirectory` im selben Modul nutzbar), `parseJsonc` (Alias für `jsonc-parser.parse`, `:5`), `installGlobalFiles` (`:1154`, mit `needsChange` `:1243`, `try` `:1297`, Verifikation `:1313-1325`), `baselineAgents` (`:416`). `readSettings` ist exportiert. `PermissionRule` liegt in `opencode-config.ts:43`.
   - Abweichungen: `PERMISSION_REQUEST_BODY` gibt es nicht. Es gibt drei Aufrufe von `withPermissionRequestPrompt` statt einem. Die Testlisten sind unvollständig (B5). Die Testbefehle `npx vitest run <file>` sind korrekt; `npm test` = `vitest run` schließt die Integration ein, die bei vorhandenem Binary läuft.
2. **Reihenfolge:** Das Prinzip ist konsistent (Task 1 behält die Asks, Task 2 entfernt sie). Es entstehen aber rote Zwischenstände: nach Task 1 `permission-baseline-simplification` und Teile von `oc2-permissions`; in Task 2 Step 4 vor Step 5 der Test `config-v4-boundaries` (B5).
3. **OC2-Semantik:**
   - Letzte Regel gewinnt: ✓ (Doku).
   - Asks am Ende jeder Rollenliste: ✓ im Generator, für aktualisierte Installationen aber nur unter den Shell-Regeln (Customs werden angehängt, B3).
   - `git * push *` deckt `git -C … push`: ✓ laut Doku (`*` umfasst Leerzeichen; ` *` passt auch ohne Argumente). Zur Laufzeit ist das noch nicht unter dem v4-Array bewiesen (B4).
   - `/tmp/opencode/**` als Edit-Allow genügt: ✓ (Doku: `external_directory` ist per Basis-Policy erlaubt; Edit-Ressource ist der kanonische absolute Pfad). Einen Laufzeitnachweis plant der Plan nicht (B4).
   - `external_directory` nicht nötig: ✓, solange keine andere Ebene es auf ask/deny setzt.
   - Historian-`deny docs/superpowers/**` nach dem Allow: ✓.
   - Reviewer nur `.agentic/reviews/*` + `/tmp/opencode/**`: ✓ im Generator; OC2-`*` umfasst `/` und entspricht damit `**`. Auf Upgrade-Installationen kommen `/tmp/**` und `tmp/**` hinzu (B3).
4. **Spec-Abgleich:**
   - §5 Gebiete: ✓, mit Hinweis N1.
   - §6 Liste: ✓, alle 15 Asks.
   - §7 Entfernen des Agentenwegs: unvollständig, weil CLI und installierte Prompts fehlen (B1).
   - Worktree-Ort: ✓ im Ansatz, aber Scope und `.gitignore` offen (B6).
   - Abnahmekriterien: 1, 3, 4 und 5 haben keinen Laufzeitnachweis; 8 nur für generierte Prompts; 2 nur strukturell und durch N1 geschwächt; 6 bleibt durch bestehende Tests gedeckt; 7 teilweise (Task 4 Step 3 ist unbestimmt, siehe unten).
   - Spec §12: Phase-2-Reihenfolge (B4) und Phase 0/`steps` (N4).
5. **Testqualität:**
   - Compound-Push und `git -C`-Push: nur scheinbar bestätigt (B4).
   - Worktree-Edit: Probe unbestimmt (cwd im Worktree oder Haupt-Checkout; nativer Helfer „or“ `--worktree`; Fixture braucht ein echtes Git-Repo mit Commit). Im Worktree-cwd beweist sie nur, was `oc2-baseline-worktree` schon zeigt. Der relevante Fall für Subagenten aus dem Haupt-Checkout bleibt offen.
   - Historian und Reviewer: strukturell richtig, aber ohne Prüfung der Wirkung (N7).
   - Es fehlen Upgrade-Tests (B1–B3).
6. **Risiken:**
   - Worktree-`needsChange`/Verifikation: Die Logik ist korrekt. `parseJsonc('')` ergibt `undefined`, also gilt der Schlüssel als fehlend. Die Datei wird nach `patchAgents` neu gelesen, und die Fragment-Neuplanung liest danach wieder frisch. Rollback und Backup decken `targetFile` ab.
   - JSONC-Kommentare: `modify`/`applyEdits` erhält sie. Der neue Root-Schlüssel nach dem `policies`-Array stört die Marker-Logik nicht.
   - Migration der alten Baseline: siehe B2, B3 und B1 (Prompts).
   - `--auto`: Kein Aufruf in `src/` (`grep` leer). Die Constraint ist richtig; die README-Zeile ist eingeplant.
   - Automations (Q12): nur als Verhaltensregel; Phase 0 ist im Plan nicht behandelt (N4).
7. **Ohne Rückfragen ausführbar?** Nein. Die Unklarheiten stehen in der nächsten Liste.

---

## Vor der Ausführung zu ändern (Planer)

1. **B1:** Entscheiden, ob das CLI im Plan A gelöscht wird (inklusive Routing, `permission-requests.ts` und Tests) oder ob die Asks bis dahin bleiben. Einen Migrationsschritt ergänzen, der das exakt bekannte Fragment `## Kiki managed permission requests (v1)` aus installierten Prompts entfernt, mit Upgrade-Test.
2. **B2:** Frühere Managed-Top-Level-Blöcke (`[git push *]`) als ersetzbar anerkennen, mit Upgrade-Test.
3. **B3:** Die v3.2-Arrays (Stand `77c627f`) in `HISTORICAL_GENERATED_SEQUENCES` und in die Fixture aufnehmen, mit Upgrade-Test „keine Customs“.
4. **B4:** Außenrand-Integrationsfälle unter `generateAgentPermissions(DEFAULT_CONFIG)[role]`, mit Positivkontrollen. Laufzeit-Edit-Probes für Kriterium 1, 4 und 5. Nachweis für Kriterium 3 (Plugin `once`/`reject` oder manueller TUI-Schritt). Die Nachweise vor das Entfernen des Agentenwegs legen oder Task 2 ausdrücklich nachordnen.
5. **B5:** Vollständige Liste der Testanpassungen für Task 1 und Task 2 mit Soll-Aussagen (inklusive `permission-baseline-simplification.test.ts`, Shell-Matrix, `configured_publishing`, `external_directory`, Summe). Step 4 und Step 5 in Task 2 tauschen. Festlegen, ob der Workflow die Automations-Zeile bekommt oder aus dem Test fällt. Alle drei Aufrufstellen und `PERMISSION_REQUEST_FRAGMENT` korrekt benennen. Festlegen, welche Helfer-Tests in `loop-controls.test.ts` gelöscht werden.
6. **B6:** Scope von `worktree.directory` festlegen (global oder Projekt) und `.gitignore` regeln. Tests auf Install-Ebene ergänzen.
7. Commit-Listen vervollständigen (Tests, `dist/`) und einen sauberen Arbeitsbaum als Vorbedingung nennen (N6).
8. Task 4 Step 3 präzisieren: Erzeugungsweg, cwd der Sitzung, Rolle und Array, echtes Git-Fixture (Abschnitt 5 oben).
9. Prompt-Reste bereinigen (`/tmp/kiki-*`, Escalation-Text zu external-directory) und die §5-Worktree- und Review-Ort-Regeln in die Prompts aufnehmen oder ausdrücklich Phase 3 zuordnen (N5).
10. Phase 0 (Q12) und die `steps`-Verschiebung im Plan ausdrücklich festhalten (N4).

**Owner-Entscheidungen, die der Planer nicht selbst lösen soll:** N1 (`.worktrees/**` enger fassen) und N2 (`gh pr/api/repo`-Lesebefehle, `git * push *`-Übertreffer).

---

## Notwendigkeit und Scope

- **Vorhandene Quellen:**
  - Der Installer, der Klassifizierer und die Fragment-Planung existieren bereits. Der Plan muss sie nur um Altbestände erweitern (B2, B3) und braucht keine neue Abstraktion.
  - Für Prüfungen ohne Modell gibt es den lokalen `effectFor` (Unit) und die Plugin-Entscheidungs-Probe (Integration). Beide sind wiederverwendbar.
  - OC2 bietet `worktree.directory` nativ an; `ensureWorktreeDirectory` ist ein kleiner, gerechtfertigter Helfer ohne Abhängigkeit.
- **Scope-Creep:** keiner gefunden. Keine neue Abhängigkeit, keine neue Persistenz. Die Top-Level-Spiegelung folgt dem bestehenden Muster, wirkt aber breiter (N8).
- **Guardrails** (`alignment.json`): nicht berührt; kein Verstoß.

PERMISSION- und Publishing-Hinweis: Ich habe keine veröffentlichenden Befehle ausgeführt und keine Konfiguration oder Quelle geändert. Geschrieben wurden nur dieser Bericht und das kurzlebige Lese-Skript unter `/tmp/opencode/`.
