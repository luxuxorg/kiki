# Plan-Review Runde 2: Kiki v4 Boundaries (Plan A)

- **Plan:** `docs/superpowers/plans/2026-12-04-kiki-v4-boundaries.md` (99 Zeilen, Tasks 0–4)
- **Spec:** `docs/superpowers/specs/2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md` (Kopf: Rev. 3, FREIGEGEBEN)
- **Vorbericht:** `.agentic/reviews/2026-12-04-kiki-v4-plan-review.md` (FAIL, B1–B6)
- **Vom Nutzer gebilligte Präzisierungen:**
  - Worktree projektlokal plus Ignore-Eintrag
  - engere Worktree- und Befehlsmuster
  - altes CLI in Plan A entfernen
  - Nachweis vor dem Entfernen
  - F: kein eigener Watchdog (später)
  - G: Automations bleiben an
  - H: lokale Overrides dürfen Rechte erweitern
- **Ziel-Binary:** `opencode --version` → `opencode v2.4.4`
- **Datum:** 2026-12-04 · **Reviewer:** kiki-reviewer (Opus). Ich habe nur gelesen. Ich habe keine Tests ausgeführt, keine bezahlten Modellaufrufe gemacht und Code, Konfiguration, Plan und Spec nicht geändert.

## Verdict: PASS_WITH_NOTES

**Basis:** Ich habe den Plan vollständig gegen die Spec und gegen B1–B6 des Vorberichts geprüft und die einschlägigen Code-Stellen bei HEAD `77c627f` und im Arbeitsbaum gelesen.

- **B1–B6:** Alle sechs blockierenden Punkte sind im Plan sachlich behoben.
- **Blocker:** Es bleibt kein kritischer oder schwerer Befund mit vollständiger Evidenz.
- **Notizen:** Die Befunde unten sind klein oder hängen von der Ausführung ab. Sie blockieren nicht. Vor allem N1 (rote Zwischenstände in zwei nicht genannten Testdateien) sollte der Planer oder Ausführende kennen.

---

## Grundlage

- **Plan:** vollständig gelesen.
- **Spec:** vollständig gelesen, besonders §5, §6, §9, §11 und §12.
- **Vorbericht:** vollständig gelesen.
- **Code:**
  - `src/cli/config.ts:160-239` (`leanRoleRules`, `TMP_GRANTS`, `REVIEW_EDIT_GLOBS`, Ask-Paar Z. 203-204) und `:355-382` (`PERMISSION_REQUEST_FRAGMENT`, `withPermissionRequestPrompt`)
  - `src/cli/opencode-config.ts:170-240` (`configTarget`, `writeAtomic`, `patchValue`), `:440-629` (`nativeAgentContent`, `generatedNativePrompt`, `refreshInstalledAgentPrompts`), `:1184-1185` (Custom-Einordnung), `:1237-1240` (Workflow-Überschreiben), `:1357-1360` (`initializeProjectAgents`)
  - `src/cli/permission-consolidation.ts:30-41` und `:6920-6981` (Klassifizierer auf Tupel-Ebene)
  - `src/cli/commands/install.ts` und `init.ts:187` (`installProjectConfig` ist der gemeinsame Einstieg)
  - `src/cli/commands/permissions.ts:1-40`
- **Historie, nur lesend:**
  - `git show 77c627f:src/cli/config.ts`: `generateGlobalPermissions()` liefert `[{ ...GIT_PUSH_ASK }]`. Laut `git log -S` ist das seit `a59f12a` die einzige Fassung.
  - `generateAgentPermissions` ist zwischen `afad453` und `77c627f` identisch (md5). Der einzige Unterschied zu 3.2.0 (`7ddaf94`) ist der Zusatz `TMP_GRANTS`.
  - Der Hash von `PERMISSION_REQUEST_FRAGMENT` ist bei `7ddaf94`, `afad453` und `77c627f` gleich.
- **Tests (grep):**
  - Welche Tests betroffene Literale oder Generator-Aufrufe enthalten.
  - `tests/helpers/oc2-fixture.ts:140-268`
  - `tests/integration/oc2-security-boundaries.test.ts`: Probe-Agent `security-probe` und Arrays je Fall
  - `tests/integration/oc2-permission-request-matcher.test.ts:87-412`: Plugin-Antworten `reject`/`once` auf eine echte Child-Session
  - `tests/integration/oc2-baseline-worktree.test.ts:84-111`: einfaches Verzeichnis, kein echter Git-Worktree
  - Nachgelesen: `tests/cli/install.test.ts:255-298`, `tests/cli/permission-baseline-reconciliation.test.ts:120-215`
- **Lokale Proben (sicher, begrenzt):**
  - `opencode run --help` zeigt `--worktree, -w [=name]`, `--auto`, `--standalone` und `--agent`.
  - `opencode --help` zeigt `serve` und `api`.
  - `/home/lutz/.local/bin/kiki` ist `exec node /home/lutz/lprojekte/kiki/dist/cli/index.js`.
  - Alle 8 installierten Prompts enthalten das Fragment genau einmal.
  - Im Repo-`opencode.jsonc` (untracked) stehen `kiki-implementer`- und `kiki-brainstormer`-Einträge mit 2 Allows. Ich habe nur gezählt, keine Inhalte ausgegeben.
- **Alignment:** `.agentic/kiki/alignment.json` frisch gelesen. Die Guardrails (Secrets, parametrisierte Queries, Stacktraces) berührt der Plan nicht. OWASP und SOC 2 sind nur Kontext.

---

## Prüfung B1–B6

| # | Status | Evidenz (Plan) | Evidenz (Code/Historie) |
|---|---|---|---|
| **B1** Selbstfreigabe über das CLI | **behoben** | Task 4 (Z. 83-95): „Remove the public `kiki permissions` dispatch and mutation implementation“. Die Asks fallen „only together with the command retirement, targeted installed-prompt migration and rebuilt package artifacts“. Task 1 (Z. 55): „keep the two legacy grant asks effective during this transition“. Task 4 Z. 93: „Apply the migration even when an existing body is kept, inside the existing atomic update“, über alle drei Aufrufstellen. Z. 91: Test „installed CLI rejects the removed subcommand“. | Die drei Aufrufe in `opencode-config.ts:468/485/572` sind korrekt benannt. Der Keep-Pfad nutzt `reconciled` (`:571-573`, `:613-620`), dort greift die Migration. Das Fragment ist seit 3.2.0 bytegleich, ein exakter Abgleich trifft also alle installierten Prompts. Der Workflow wird ohnehin ganz überschrieben (`:1239`). `permission-requests.ts` wird nur von `commands/permissions.ts` importiert. `oc2-permissions.ts` bleibt, wie im Plan festgelegt. |
| **B2** Managed-Top-Level-Block | **behoben** | Task 1 Z. 49 und Z. 55: exakte Altform `[{shell, git push *, ask}]` wird ersetzt. Getestet werden Ablehnung bei unbekanntem Drift, Rollback und ein zweiter Lauf ohne Änderung. | Laut Historie gibt es nur diese eine Altform. |
| **B3** Alte `/tmp`-Rechte überleben | **behoben** | Task 1 Z. 49 und Z. 55: die acht Arrays von `77c627f` erfassen, „including the old scratch and second review-path grants“, mit Provenienz in Quelle und Fixture. Customs stehen vor dem Outbound-Tail. | Der Klassifizierer arbeitet auf Tupel-Ebene (`permission-consolidation.ts:6964-6976`). Die Erfassung bei `77c627f` deckt deshalb auch 3.2.0 ab, denn dessen Arrays sind eine Teilmenge. Alle entfallenden Tupel sind konfigurationsunabhängig: `/tmp/**`, `tmp/**`, `.agentic/**`, `.opencode/docs/reviews/*` und das Ask-Paar. Konfigurierte Pfade bleiben im v4-Baseline enthalten und damit bekannt. |
| **B4** Scheinbestätigung und Reihenfolge | **behoben** | Task 3 Z. 78: „with the generated role array … No blanket shell ask“. Positivkontrollen: `git status`, `git -C <fixture> status`, Commit-Text mit „push“, `gh`-Lese-Stub. Negativkontrolle: „Demonstrate the test fails if the corresponding generated ask is omitted“. Für die Child-Session: `reject`, `once`, neue Nachfrage beim nächsten Mal, leere gespeicherte Freigaben. Z. 79 fordert echte Datei-Tool-Aufrufe für Kriterien 1, 4 und 5. Task 4 hängt von Task 3 ab; Z. 81: „a skipped test does not meet the gate“. Z. 95: Task-3-Gate erneut gegen die finalen Arrays. Das entspricht Spec §12 Phase 2. | Die Antwort-Infrastruktur existiert: `oc2-permission-request-matcher.test.ts:117-125` (`ctx.permission.reply`), `:327-412` (`reject`, dann `once`, mit Marker). |
| **B5** Unvollständige Testanpassungen | **im Kern behoben, Rest siehe N1** | Konstantenname `PERMISSION_REQUEST_FRAGMENT`, drei Aufrufstellen und „nine generator wrappers“ sind korrekt. Geprüft: 9 Aufrufe in `config.ts:455…790`. Die Automations-Aussage gilt nur für Agenten-Prompts (Z. 91). Der Evaluator passt jetzt auch auf Befehle ohne Argumente (Z. 48). Der Vertrag ist ausformuliert: 20 Outbound-Muster, `gh`-Lesebefehle ohne Nachfrage. Task 4 Z. 95 verlangt alle Erwartungen vor dem Testlauf und `npm test`. | Zwei betroffene Dateien fehlen in Task 1 (N1). |
| **B6** Worktree global ohne `.gitignore` | **behoben** | Task 2 (Z. 58-68): projektlokal über `installProjectConfig`, ein effektiv gesetzter oder geerbter Wert bleibt erhalten. `/.worktrees/` wird nur angehängt, wenn es noch nicht ignoriert ist, geprüft mit `git check-ignore`. Getestet werden zweiter Lauf, Rollback beider Writes und „global-only install does not set a directory“. | `installProjectConfig` ist der gemeinsame Einstieg von `install --project` und `init` (`install.ts:8/30/36`, `init.ts:187`). `configTarget` liefert die letzte Projektdatei oder `<project>/opencode.jsonc` (`opencode-config.ts:212-214`). `patchValue` und `writeAtomic` sind vorhanden. |

---

## Schwerpunkte des Auftrags

1. **Upgrade-Transaktion:**
   - Die Pfade für Arrays, Top-Level-Block und Prompts liegen alle in der bestehenden Transaktion von `installGlobalFiles` mit Backup und Rollback.
   - Abgedeckt sind die exakte Altform, die Historie, die Ordnung „Customs vor Outbound-Tail“, Idempotenz und Drift-Ablehnung.
   - **Statisch:** Die Ordnung „letzte Regel gewinnt“ belegen OC2-Doku und bestehende Probes (`rules-ask-then-allow-prefix`, `oc2-security-boundaries.test.ts:661-662`).
   - **Geprüft durch den Plan:** Tasks 1 und 3.
   - Hinweis N4: Die neue Ordnung ändert die Wirkung bestehender globaler Customs.
2. **Alte Prompts und altes CLI:**
   - Installierte Prompts werden auch beim Pfad „keep“ und ohne TTY migriert, innerhalb derselben Transaktion.
   - Das CLI im Paket wird entfernt.
   - Das Live-Binary zeigt auf `dist/` im Haupt-Checkout. Es ändert sich also erst nach dem Merge plus Rebuild, nicht schon bei der Arbeit im Worktree.
   - Fremd installierte Alt-Binaries entfernt der Plan nicht, und er behauptet es auch nicht (Z. 92). Das Restrisiko ist nicht größer als der von der Spec akzeptierte Shell-Rand (§3): Ein Agent kann `opencode.jsonc` auch direkt per Shell schreiben.
   - Abweichende, vom Nutzer editierte Fragmente sind nur teilweise geregelt (N3).
3. **Tatsächliche Rolle im Integrationstest:**
   - Der Plan nutzt das generierte Array, nicht einen pauschalen Shell-Ask, mit Positiv- und Negativkontrollen. Das genügt für die Regelsemantik.
   - Offen bleibt: Er prüft die Arrays aus `generateAgentPermissions(DEFAULT_CONFIG)` (Z. 76) unter einem Probe-Agenten. Er prüft nicht das Array, das der echte Installationspfad (`kiki install` im Fixture, `--agent kiki-implementer`) samt Top-Level-Block, Customs und Policies erzeugt.
   - Statisch sind beide gleichwertig, weil die Agent-Regeln nach den globalen Regeln ausgewertet werden. Den Installer-Pfad deckt nur der Unit-Test aus Task 1 ab (N2).
4. **Dateigrenzen in beiden Locations:**
   - Task 3 Z. 80 prüft vom Haupt-Checkout und vom Worktree aus, mit einem echten Git-Fixture und einem nativ angelegten Worktree. Der lokale Nachweis von `--worktree` liegt vor (`opencode run --help`).
   - Positiv wird `src` im Worktree geprüft. Negativ werden Plans, Specs, Reviews und Registry geprüft, dazu der verschachtelte Pfad `.worktrees/demo/docs/superpowers/src/x.ts`.
   - Das ist besser als die bestehende Probe (`oc2-baseline-worktree.test.ts:93-98`, einfaches Verzeichnis).
   - Restlücke der Spiegelmuster: N5.
5. **Reihenfolge:**
   - 0 → 1 → 2 → 3 → 4, alle `parallel false`, `depends_on` linear, kein Zyklus.
   - Task 2 liefert die projektlokale Konfiguration, die Task 3 braucht.
   - Der Ask-Abbau kommt erst nach dem Gate.
   - Die Abhängigkeit von Task 1 auf Task 0 ist inhaltlich nicht nötig, schadet aber nicht.
6. **Ausführbarkeit gegen OC2 2.4.4:**
   - **Konkret belegt:** `run --worktree`, `--standalone`, `--agent` (Help-Text). Plugin-Antwort an eine Child-Session (bestehender Test). Isolierte Fixture-Wurzeln mit eigenem Service-Port (`oc2-fixture.ts:205-230`). Fixture-Provider mit gescripteten Werkzeugaufrufen.
   - **Nicht belegt:** ob die Automation-API im Fixture bedienbar ist (Task 0). Der Plan sieht dafür einen gültigen Fallback vor: Lücke protokollieren, keine Behauptung (Z. 38).

---

## Notizen (nicht blockierend)

- **N1 (Plan, minor): In Task 1 fehlen zwei betroffene Testdateien, dadurch wird ein roter Zwischenstand committet.**
  - `tests/cli/install.test.ts:262-270`: Erwartet wird `rules.slice(canonical.length) === [custom]`, mit `custom = edit scripts/** allow`. In v4 ist `scripts/**` kanonisch für den Implementer und wird deshalb nicht mehr als Custom erkannt. Außerdem stehen Customs vor dem Tail.
  - `tests/cli/permission-baseline-reconciliation.test.ts:132-135, 207-210`: `expectedTarget` und die Slice-Prüfungen setzen „Canonical, danach Customs“ voraus.
  - Beide Dateien fehlen in Task 1 (Z. 44, Z. 56). `install.test.ts` fällt erst in Task 2 auf (Z. 68), die zweite Datei erst bei `npm test` in Task 4.
  - **Risiko:** Ein Ausführender könnte die sicherheitsrelevante Ordnung zurückdrehen, damit der Alt-Test grün wird. Dagegen sprechen allerdings der ausdrückliche Vertrag in Z. 55 und der neue Test in Z. 49.
  - **Empfehlung:** Beide Dateien in Task 1 aufnehmen und vor dem Commit `npx vitest run tests/cli` ausführen.
  - Ähnlich, aber durch `npm test` in Task 4 abgefangen: Task 4 nennt `prompt-refresh.test.ts`, `install.test.ts`, `config-worktrees.test.ts` und `oc2-permissions.test.ts` nicht. Alle vier enthalten Fragment- oder `kiki permissions`-Literale.
- **N2 (Plan, minor):** Für das Gate in Task 3 mindestens einen Außenrand-Fall und eine Datei-Probe über den echten Installationspfad laufen lassen: `runCli(['install'])` im Fixture, `--agent kiki-implementer`. Dann ist auch die Installer-Ordnung mit Customs vor dem Tail am echten Binary belegt.
- **N3 (Plan, minor):** Für editierte Fragmente fehlt eine Regel. Z. 93 sagt „do not silently delete user-edited prose“, legt aber nicht fest, was dann geschieht: melden, fail-closed oder stehen lassen. Heute ersetzt `withPermissionRequestPrompt` einen abweichenden Abschnitt unter der Managed-Überschrift still (`config.ts:376-378`). Abnahmekriterium 8 ist für solche Prompts nicht erfüllt. Ein Rechte-Weg entsteht dadurch nicht, weil das CLI fehlt. Empfehlung: einen Hinweis im Update-Output oder in `kiki doctor` ausgeben.
- **N4 (Doku, minor): Die neue Ordnung ändert die Semantik bestehender Rechte. Das gehört in README und CHANGELOG:**
  - Globale Customs in Kikis eigenen Arrays können Outbound-Asks nicht mehr übersteuern. Bisher wurden sie hinter `git push *` angehängt (`opencode-config.ts:1185`, Alt-Arrays ohne Secret-Tail). Wer das will, braucht nach H einen projektlokalen Override.
  - Die 20 Top-Level-Asks gelten auch für Nicht-Kiki-Agenten wie `build` oder `plan`.
  - Projekt-Rechte, die das CLI früher geschrieben hat (`agents.kiki-*.permissions` in `opencode.jsonc`, im Repo vorhanden), bleiben wirksam. Nach dem Löschen des CLI gibt es für sie keinen Kiki-Entfernungsweg mehr.
  - Spec §7 und §9 C nennen `/api/permission/saved` als Ersatz für `kiki permissions remove`. Das deckt aber nur gespeicherte Freigaben ab, keine Konfigurationsregeln. Das ist eine kleine Spec-Ungenauigkeit; Rücknahme heißt für diese Regeln manuell editieren.
- **N5 (Plan, minor): Die Spiegelmuster sind breiter als die Gebiete im Haupt-Checkout.**
  - Weil OC2-`*` auch `/` umfasst, passt `.worktrees/*/tests/**`, `…/package.json` oder `…/.github/**` auch auf `.worktrees/x/docs/tests/…`, `.worktrees/x/docs/package.json` usw. Das ist Historian-Gebiet, und die späteren Denies decken nur Specs/Plans, Reviews und Registry ab (Z. 52).
  - Umgekehrt sperrt `.worktrees/*/docs/superpowers/**` auch legitime Pfade wie `.worktrees/x/src/docs/superpowers/…`. Das schlägt auf der sicheren Seite fehl.
  - Es betrifft nur seltene verschachtelte Namen. Abwägung und Grenze sollten in der Doku stehen; optional kommen spätere Denies für `.worktrees/*/docs/**`, `README*` und `CHANGELOG*` hinzu.
- **N6 (Plan, minor):** Task 0 sagt nicht, wo die Ergebnisse festgehalten werden („verification notes“). Vorschlag: ein Bericht in einem Pfad, den der Ausführende schreiben darf, etwa `.superpowers/sdd/…`, verlinkt im Abschlussbericht. Vor dem Anlegen sollte der Test prüfen, dass er gegen den Fixture-Server spricht (eigener Port aus `service.json`) und nie gegen den Live-Service.
- **N7 (Plan, minor):** In Task 2 fehlt das Verhalten für Projekte ohne Git (`git check-ignore` scheitert). Ebenso fehlt das Aufräumen der Probedateien unter dem echten `/tmp/opencode` in Task 3.
- **N8 (Spec, minor, Dokumentation):**
  - Die Spec trägt weiter „Revision: 3“. Sie enthält aber schon die engen Muster (§6) und den Satz „keine pauschale `.worktrees/**`-Freigabe“ (§5). Plan Z. 11 („supersede the corresponding broad examples in Rev. 3“) verweist damit auf Text, der nicht mehr dasteht.
  - Empfehlung: Revision und Prüfhistorie nachziehen und die Nutzerbilligung vermerken.
  - Inhaltlich besteht kein Widerspruch zwischen Plan und Spec.
- **N9 (Spec, minor):** Q5 und Kriterium 9 (Reload-Verhalten) sind in Plan A weder nachgewiesen noch ausdrücklich Plan B oder C zugeordnet. Kriterium 11 geht laut Handoff an Plan C. Laut Spec ist das unkritisch (keine Laufzeit-Grants), sollte aber im Handoff genannt werden.
- **N10 (Spec/Plan, Hinweis):** `git -C * push *` fragt laut Wildcard-Semantik auch bei `git -C . commit -m "… push …"`. Die Positivkontrolle in Task 3 sollte ein einfaches `git commit` verwenden, und der Fehltreffer gehört in die Dokumentation.

---

## Statisch belegt vs. geprüft

| Annahme | Stand |
|---|---|
| Letzte passende Regel gewinnt; Agent-Regeln hinter globalen | geprüft (bestehende Integrations-Probes, Z. 646-662), Version dort nicht von mir neu bestätigt |
| ` *` passt auch ohne Argumente; `*` umfasst `/` und Leerzeichen | statisch (OC2-Doku, Vorbericht); Laufzeitbeleg kommt in Task 3 |
| Datei-Ressourcen in einer im Worktree verankerten Sitzung sind relativ zum Worktree | teilweise geprüft (Probe mit einfachem Verzeichnis); für echte native Worktrees kommt der Beleg in Task 3 |
| Zugriff vom Haupt-Checkout auf `.worktrees/*/…` liegt innerhalb des Projekts | statisch; Beleg in Task 3 |
| `external_directory` bzw. explizites Allow für `/tmp/opencode/**` genügt | statisch; Beleg in Task 3 (alle 8 Rollen) |
| Child-Session-Asks über die Permission-API beantwortbar | geprüft (bestehender Test `oc2-permission-request-matcher`) |
| Automations prüfen `ask` zur Laufzeit | **unbelegt**; Task 0 charakterisiert, die Verhaltensregel bleibt (Spec §6/§8) |
| `opencode run --worktree` in 2.4.4 | geprüft (Help-Text) |

---

## Notwendigkeit und Scope

- **Vorhandenes wird wiederverwendet:**
  - Installer-Transaktion, Klassifizierer und Historie, Fixture, Plugin-Antworten, `patchValue` und `writeAtomic`
  - native Worktree-Anlage von OC2
  - keine neue Abhängigkeit, keine neue Abstraktion
  - Die einzige neue Datenmenge (Arrays von `77c627f`) folgt dem bestehenden, belegpflichtigen Historienmuster. Ohne sie blieben alte Rechte als Customs erhalten (B3).
- **Null-Alternative:** Ohne Plan A bliebe der Selbstfreigabe-Weg mit `/tmp/**`-Rechten bestehen, und der Außenrand bestünde nur aus `git push *`. Die Arbeit ist gerechtfertigt.
- **Scope-Creep:** keiner.
  - Projekt-Config und `.gitignore` in Task 2, das CLI-Entfernen und der vorgezogene Nachweis sind vom Nutzer gebilligt.
  - Die expliziten `read`- und `external_directory`-Allows für `/tmp/opencode/**` gehen minimal über Spec §5 hinaus („Lesen über Basis-Policy“), bleiben aber in deren Grenze.
  - Watchdog, `steps` und der Prompt-Updater bleiben korrekt in Plan B/C.
- **Guardrails** (`alignment.json`): nicht berührt, kein Verstoß.

Ich habe keine veröffentlichenden Befehle ausgeführt, keine Rechte angefragt und keine Konfiguration, keinen Code und keinen Plan geändert. Geschrieben wurde nur dieser Bericht.
