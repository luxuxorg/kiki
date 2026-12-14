# Review: Einfachheit, Aktualität und Notwendigkeit des aktuellen Kiki-Projekts

**Reviewer:** kiki-reviewer · **Datum:** 2026-12-14
**Ort:** Kiki-Main-Checkout `/home/lutz/lprojekte/kiki` (HEAD `b2db367`, Arbeitsbaum mit einer geänderten und 19 unversionierten Dateien)
**Auftrag (Wortlaut des Nutzers):**
> «Ich möchte gerne ein review machen. Ist alles was gerade Teil von Kiki ist, einfach, simpel, aktuell und notwendig um den Zweck von Kiki zu erfüllen. Erstelle einen Vorschlag, der bei gleicher Leistungsfähigkeit die Menge an Code, Abhängigkeiten oder schlicht Komplexität reduziert.»

**Review-Art:** Schreibgeschützte Bestandsaufnahme und Vorschlag. Kein Diff, keine Spec und kein Plan waren Prüfgegenstand. Es wurden **keine** Build-, Test-, Lint- oder Sicherheitsprüfungen ausgeführt und keine Quelldatei geändert. Verwendet wurden nur Dateilisten (`git ls-files`, `find`), Zeilenzählungen (`wc`), Textsuche (`grep`), Hashes (`sha256sum`) und Dateilesevorgänge. Alle Zahlen unten sind aus dem Arbeitsbaum zum Zeitpunkt des Reviews gemessen.

## Verdict: PASS_WITH_NOTES

**Basis:** Die verlangte schreibgeschützte Bestandsaufnahme und der priorisierte Vereinfachungsvorschlag liegen mit diesem Bericht vollständig vor. Es gab kein Implementierungs-, Spec- oder Plan-Artefakt abzunehmen. Die festgestellten Komplexitäts- und Aktualitätsbefunde sind nicht blockierend für diesen Review-Auftrag, sondern Gegenstand der priorisierten Notizen/Vorschläge unten. Dieses Verdict bedeutet nicht, dass der aktuelle Repository-Zustand „sauber“ oder „aktuell“ ist; die konkreten Abweichungen sind unten belegt.

---

## 1. Verifizierte Bestandsaufnahme

### 1.1 Umfang (git-versioniert, 433 Dateien, ca. 8,3 MB, ca. 149.400 Textzeilen)

| Bereich | Dateien | Zeilen | Größe | Rolle |
|---|---:|---:|---:|---|
| `src/` | 35 | 18.590 | 0,6 MB | Produktcode |
| `tests/` | 77 | 32.464 | 1,2 MB | Tests/Helfer |
| `dist/` | 140 | 17.743 | 1,6 MB | generiertes Build-Ergebnis, **mitversioniert** |
| `docs/` | 67 | 20.540 | 1,4 MB | historische Specs/Pläne/Forschung/Migration |
| `.agentic/reviews/` | 62 | 5.306 | 0,7 MB | Review-Historie |
| `.agentic/kiki/evals/` | 35 | 44.433 | 1,8 MB | „deferred“ Reviewer-Eval-Artefakte |
| `.agentic/` sonst | 3 | 1.377 | 0,2 MB | u. a. `TASK_REGISTRY.json` (164 KB), `alignment.json`, `config.json` |
| `.superpowers/`, `.opencode/`, `scripts/`, Root | 14 | ca. 0,1k | klein | u. a. 1 Pointer-Datei, 1 Alt-Skript, Konfiguration |

Quelle: `git ls-files`, Zeilen-/Byte-Zählung je Kategorie.

**Nicht versioniert/lokal** (per `.gitignore` bzw. `.git/info`-Status): u. a. `.agentic/kiki/health_log.jsonl` (17,5 MB, 107.957 Zeilen), `.agentic/kiki/routing_log.jsonl`, `.agentic/kiki/backups/` (136 KB), `.superpowers/sdd/` (1,7 MB), `node_modules/` (523 MB) sowie die unversionierte Root-Datei `opencode.jsonc` (1.157 Bytes).

### 1.2 Die größten Brocken im Produktcode

- `src/cli/permission-consolidation.ts`: **7.010 Zeilen = 37,7 % des gesamten `src/`**. Davon sind **Zeilen 41–6916 (6.876 Zeilen, 143.585 Zeichen)** das Literal `HISTORICAL_GENERATED_SEQUENCES` mit 1.362 Regel-Objekten in 24 Sequenzen (3 pro Rolle). Die einzige produktive Verwendung ist jedoch nur die **Mengenmitgliedschaft** in `classifyPermissionSources` (ab Zeile 6988): alle Regeln aller Sequenzen werden in ein `Set` aus `(action, resource, effect)`-Tupeln aufgenommen. Verifiziert: Nach Hinzufügen der zur Laufzeit erzeugten vierten Sequenz pro Rolle (`LAST_V3_TERRITORIES`, ab Zeile 6917) gibt es **611 eindeutige Tupel pro Rolle insgesamt** bzw. **125 verschiedene Tupel global** (kompaktes JSON: 8.086 Bytes). Die Gruppierung und Reihenfolge der Sequenzen im Produktivcode ist für die Klassifikation ohne Bedeutung. Das kompilierte `dist/cli/permission-consolidation.js` enthält denselben Datenblock und ist 6.972 Zeilen groß.
- **Release-Teilsystem:** `src/cli/release-policy.ts` (426), `release-candidate.ts` (739), `release-gates.ts` (893), `release-apply.ts` (1.185), `commands/release.ts` (748) = **3.991 Quellzeilen**; dazu **12 Test-/Helfer-Dateien mit 6.701 Zeilen** (u. a. `tests/cli/release.test.ts` 1.355, `release-gates.test.ts` 1.086, `release-apply.test.ts` 788, `oc2-release-rehearsal.test.ts` 731). Kein Agent-Prompt in `src/cli/config.ts` erwähnt `kiki release`; der Befehl ist ausschließlich in `src/cli/index.ts:43` verdrahtet und in README dokumentiert.
- **Optionale Nutzungsdiagnostik:** `src/diagnostics/ledger.ts` (397), `src/server/usage-diagnostics.ts` (293), `commands/stats.ts` (564) = **1.254 Quellzeilen** plus **1.771 Testzeilen**; laut README standardmäßig deaktiviert (Opt-in über `diagnostics.enabled`), im Projekt selbst existiert keine `run_ledger.jsonl`.
- **Prompt-/Governance-Duplikation:** Die erzeugten Prompt-Vorlagen in `src/cli/config.ts` (ca. 505 Zeilen Templatetext) und die erzeugte Workflow-Vorlage (`generateWorkflowTemplate`, 138 Zeilen) spiegeln viele Regeln doppelt; die README wiederholt dieselben normativen Regeln erneut (Abschnitt „Loop controls and review governance“, README:549–784 = 236 Zeilen; „Security boundaries and approvals“, README:342–548 = 207 Zeilen).

### 1.3 Abhängigkeiten

- Laufzeit: nur `jsonc-parser` und `yaml` (`package.json:63–66`). Beide sind aus dem Code begründet: `jsonc-parser` wird für kommentarerhaltende Änderungen und AST-Prüfungen (Managed Fragments, Duplicate Keys) in `opencode-config.ts`, `oc2-registration.ts`, `release-policy.ts` genutzt; `yaml` für echtes YAML-Frontmatter (inkl. verschachtelter Modell-/Permission-Objekte) und dessen Serialisierung in `opencode-config.ts`, `gui-skill.ts`, `doctor-skills.ts`. Eine Dependency-Entfernung wäre hier nicht risikofrei und bringt wenig Gewinn.
- Dev: `@opencode/plugin` (2.2.6, nur Typ-/Testbezug), `typescript`, `eslint`, `typescript-eslint`, `vitest`. Keine davon ist offensichtlich überflüssig; `overrides` pinnen transitive Sicherheitsversionen.
- **Fazit:** Der Hebel liegt nicht bei den npm-Abhängigkeiten, sondern bei Code, mitversionierten Artefakten und Dokumentation.

### 1.4 Aktualität / tote oder veraltete Artefakte

Alles Folgende ist durch Datei- und Inhaltsprüfung belegt:

1. **README ist in zentralen Aussagen veraltet.** `README.md:3` und `:10` nennen „Kiki 3.2.0 is the current … release“, während `package.json:3`, `src/cli/config.ts:96` (`KIKI_VERSION`) und `CHANGELOG.md` auf **4.1.0** stehen. `README.md:23–28` feiert den 3.0.0-Stand; `README.md:492–547` und `:768–783` enthalten datierte Rollout-/Implementierungsprotokolle vom November 2026; `:37–39`, `:508–515`, `:536–547` wiederholen veraltete OpenCode-2.2.x/2.3.2-Verifikationsstände. Die README ist 1.052 Zeilen lang und vermischt Nutzerdokumentation mit Projektgeschichte.
2. **`package.json:4` beschreibt Funktionen, die es nicht mehr gibt:** „static routing, parallel execution…“; die Keywords enthalten `routing`/`routing`. Laut README:325–334 und :520–525 wurde `kiki routing` samt Routing-Tabelle entfernt; im Quellcode existiert nur noch `routing-logger.ts` (Logging). 
3. **`scripts/update-agents.sh` ist ein Alt-Artefakt der projektlokalen Ära:** Das Skript lädt `.opencode/agents/*.md` und `.opencode/plugins/kiki.ts` per `curl` von GitHub herunter. Beide Pfade existieren im aktuellen Kiki-Layout nicht (`.opencode/` enthält nur `docs/agentic-workflow.md` und `.gitignore`; kein `agents/` oder `plugins/`); Kiki 3/4 installiert global und erzeugt laut README:291–293 ausdrücklich keine lokalen Plugin-/Agent-Kopien. Keine Quelle/Test referenziert das Skript.
4. **`.opencode/docs/agentic-workflow.md` ist nur noch ein 6-Zeilen-Zeiger** („Retired Local Copy“) auf `generateWorkflowTemplate`; weder `src/` noch Tests lesen diesen Pfad (verglichen mit den Installations-/Doctor-Pfaden, die auf den globalen Pfad `kiki/agentic-workflow.md` zeigen). Nur historische Pläne erwähnen ihn.
5. **`.agentic/kiki/evals/reviewer-precision/` ist ein 2,0-MB-Experiment ohne aktive Nutzung:** 35 versionierte Dateien, 44.433 Zeilen; README:1050 nennt es selbst „deferred; no accepted metric cases“. Keine Quelle und kein Test referenziert `evals/`. Die Patches `cases/B1/input/case.patch` und `cases/B2/input/case.patch` sind byte-identisch (SHA-256 `ca476b32…`), also bereits intern dupliziert.
6. **Lokale Altlasten im Root:** Die unversionierte `opencode.jsonc` enthält eine `agents.kiki-implementer.permissions`-Liste mit einem Grant für das obsolete `scripts/update-agents.sh` sowie alte Secret-Denies — sie widerspricht der globalen Single-Source-Architektur und sollte aus dem Projekt entfernt/nicht weitergetragen werden. Die per `.gitignore` ignorierte `.agentic/kiki/migration.json` („security-boundaries-task5“, Version 3.0.1) ist ein liegengebliebener Migrationsrest. `health_log.jsonl` ist 17,5 MB groß und wächst lokal ohne Rotation; das ist Laufzeitzustand, kein Repo-Code, aber ein operativer Komplexitätspunkt.

### 1.5 Was tragfähig und notwendig wirkt (empfohlene Behalteliste)

Bei der Bewertung wurde bewusst nach dem eigentlichen Zweck von Kiki gefragt: Agenten-Orchestrierung (Intake → Brainstorm → Plan → Review → Implement → Review → Document → Complete) mit Installation/Aktualisierung, Rollenrechten und Nutzer-Modellwahl. Folgendes trägt diesen Zweck direkt und wurde **nicht** zur Streichung empfohlen:

- **Agenten-Prompts und Workflow-Generator** (`src/cli/config.ts`) sowie die installierte/aktualisierte Struktur — Kernprodukt und nicht ersetzbar.
- **Rollen-Baseline, Managed Top-Level-Fragments (Permissions/Policies), Secret-Denies, Pfadgrenzen** (`generateAgentPermissions`, `generateGlobalPermissions`, `generateSecretPolicies`, `opencode-config.ts`-Fragmentlogik): Sicherheitsgrenze und Kern der globalen Installation; die Komplexität dort ist durch Kommentarerhalt, Drift-Erkennung und Fail-closed-Verhalten begründet.
- **Installations-/Update-Transaktion mit Backup, Verifikation und Rollback sowie Prompt-Refresh** (`installGlobalFiles`, `refreshInstalledAgentPrompts`, `prompt-refresh.ts`): schützt bestehende Nutzerkonfiguration; Sicherheits-/Zuverlässigkeitsfunktion.
- **`kiki init`, `reset`, `status`, `doctor`**: Projekt-Setup, Wiederherstellung und Diagnose; für den Nutzer sichtbar.
- **TUI `/kiki`-Modellmenü mit DE/EN-Strings**: nutzerseitige Kernfunktion (Modellwahl ohne manuelle JSONC-Bearbeitung), klein und getestet.
- **Server-Plugins: Routing-Logger und Watchdog**: mechanische Rückfallebene für Dispatch-Beobachtung und Hänger-Erkennung; laut Architektur Teil der Orchestrierung.
- **Bundled `kiki-gui-skill` und `doctor-skills`-Erkennung**: nur die Skill-Inhalte/Rekonsiliation, nicht das gesamte Discovery-Volumen, sind Kern; Discovery ist Diagnose.
- **Tests für Sicherheitsgrenzen, Rechteklassifikation, Update-Transaktion**: notwendige Regressionssicherung; ein Großteil der 32k Testzeilen verteidigt genau die oben genannten Grenzen.

---

## 2. Priorisierte Vereinfachungsvorschläge

Die Vorschläge sind nach erwartetem Reduktionshebel und Risiko sortiert. Jeder nennt, was entfällt/verschoben wird, wie sich Code/Abhängigkeiten/Komplexität ändern, warum die Leistungsfähigkeit erhalten bleibt, Risiken/Unbekanntes und wie man es verifizieren würde. **Nichts davon wurde umgesetzt.**

### P1 — Historischen Permission-Katalog kompakt darstellen (größter reiner Code-Gewinn, geringstes Verhaltensrisiko)

**Änderung:** In `src/cli/permission-consolidation.ts` das 6.876-zeilige Literal `HISTORICAL_GENERATED_SEQUENCES` (Zeilen 41–6916) durch eine kompakte, deduplizierte Repräsentation ersetzen, die exakt dieselbe **Mengenmitgliedschaft pro Rolle** liefert. Z. B. `HISTORICAL_KNOWN_RULES: Record<string, PermissionRule[]>` mit 611 eindeutigen Tupeln (oder eine kompakte JSON-Datendatei, die zur Build-Zeit geladen wird). Die zur Laufzeit erzeugte vierte Sequenz aus `LAST_V3_TERRITORIES` kann unverändert bleiben oder direkt in die Menge einfließen. Die Sequenzlisten für die wenigen Tests, die Sequenzformen prüfen, liegen bereits versioniert in `tests/fixtures/kiki-permission-history.json` (7.076 Zeilen); Tests können diese Fixture direkt verwenden statt der Produktkonstante.

**Erwartete Reduktion:** ca. **6.300 Quellzeilen** (Datei von 7.010 auf ca. 200–350 Zeilen, −34 % des gesamten `src/`); zusätzlich ca. **6.600 Zeilen** im derzeit mitversionierten `dist/cli/permission-consolidation.js` (6.972 → ca. 300), sofern `dist/` bleibt. Deutlich kleinere Diffs, schnelleres Lesen/Kompilieren, kein 143-KB-Datenliteral im Quelltext.

**Warum gleiche Leistungsfähigkeit:** `classifyPermissionSources` (`src/cli/permission-consolidation.ts:6988–7009`) baut heute aus allen Sequenzen nur ein `Set` bekannter Tupel pro Agent und markiert jede vorhandene Regel danach als `generated` oder `custom`. Die Reihenfolge der Sequenzen und ihrer Gruppierung wird dort nicht verwendet. Bleibt die Per-Rolle-Mitgliedschaft identisch (verifiziert: 611 eindeutige Tupel insgesamt, davon 125 global), ist das Klassifikationsergebnis für jede Eingabe bitgleich. `LAST_V3_TERRITORIES` (Zeilen 6917–6934) und `splitSecretTail`/`stableCustoms` bleiben unverändert.

**Risiken/Unbekanntes:** Tests wie `tests/cli/permission-consolidation.test.ts:58–116`, `:165–205`, `tests/cli/permission-baseline-reconciliation.test.ts`, `tests/cli/project-permissions-bounded.test.ts:44–45` und `tests/cli/install-transaction.test.ts:366` greifen teils per Index auf `HISTORICAL_GENERATED_SEQUENCES[agent][0..3]` zu. Diese Tests müssen auf die Fixture bzw. eine kleine Testhilfe umgestellt werden; die Sequenzform selbst bleibt über die Fixture erhalten. Es ist ein Testumbau, keine Verhaltensänderung. Nicht geprüft wurde in diesem Review, ob weitere (nicht indexierte) Tests implizit von der Exportstruktur abhängen — vor Umsetzung per `grep`/Testlauf prüfen.

**Verifikation:** Vor der Änderung eine kleine Vergleichsprüfung (oder ein einmaliges Skript) schreiben, die für alle Sequenzen der Fixture, die eingefrorene 77c627f-Baseline und `generateAgentPermissions(DEFAULT_CONFIG)` die Klassifikation mit alter und neuer Darstellung vergleicht und Gleichheit aller `entries.kind`/`customs` fordert. Danach `npm run build`, `npm test` (mind. `permission-consolidation`, `permission-baseline-reconciliation`, `project-permissions-bounded`, `install-transaction`, `managed-global-fragments`, `install`, `update`) und `npm run lint`. Bei Entfernung von `dist/` zusätzlich `npm pack`/Pakettest.

### P2 — Release-Teilsystem aus dem Produkt-CLI trennen

**Änderung:** `kiki release` (5 Quellmodule, 3.991 Zeilen) samt der 12 zugehörigen Test-/Helferdateien (6.701 Zeilen) aus dem veröffentlichten `kiki`-Paket herausnehmen; entweder in ein separates Maintainer-Tool/Repo oder in ein repo-lokales Dev-Skript außerhalb von `src/` verschieben. Wenn kein Erhalt gewünscht ist, durch Standardwerkzeuge (`npm version`, `git tag`, `npm publish --dry-run`, `npm audit`) ersetzen und `src/cli/index.ts:43` sowie den README-Abschnitt „Release validation“ (README:880–963) entfernen.

**Erwartete Reduktion:** **3.991 Quellzeilen** (21,5 % des `src/`) plus **6.701 Testzeilen** (ca. 21 % der Testzeilen); außerdem entfallen die Release-spezifischen Build-/Validierungswege (Kandidatenkopie, `dist`-Kollisions- und Shim-Logik, `npm pack`-Rehearsal), die Pflegekomplexität und Laufzeit der Tests deutlich senken. Abhängigkeiten bleiben unverändert (keine der zwei Runtime-Deps hängt ausschließlich am Release-Code; `jsonc-parser` wird auch von `opencode-config.ts` und `oc2-registration.ts` genutzt).

**Warum gleiche Leistungsfähigkeit (für Kiki-Nutzer):** Der Zweck von Kiki ist Agenten-Orchestrierung; kein Agenten-Prompt ruft `kiki release` auf (Suche in `src/cli/config.ts` ohne Treffer), und der Befehl ist nicht Teil des Workflows der Zielgruppe (Product Owner/Solo-Builder). Die Release-Prüfung ist Maintainer-Werkzeug, nicht Nutzerfunktion. Wird sie in ein separates Tool verschoben, bleibt die Fähigkeit für Maintainer erhalten; wird sie durch Standardbefehle ersetzt, entfällt nur eine redundante Komfortfunktion. Die Leistungsfähigkeit der installierten Kiki-Agenten und Plugins ändert sich nicht.

**Risiken/Unbekanntes:** Der aktuelle Release-Workflow der Kiki-Maintainer hängt an `kiki release` (README:880–963; Changelog-/Versionsautomatik, Sicherheitsgate, `dist`-Kopieren). Ein Wegfall ohne Ersatz wäre ein Verlust für Maintainer; die Entscheidung braucht explizite Nutzerzustimmung. `tests/integration/oc2-release-rehearsal.test.ts` und die Release-Tests prüfen auch den Kandidaten-Packvorgang; nach Umzug müssen sie mitwandern oder entfallen. Es gibt keine Hinweise darauf, dass andere Tests die Release-Module importieren (verifiziert per Suche: nur `commands/release.ts` und Release-Tests).

**Verifikation:** `grep`-Nachweis über verbleibende Importe/CLI-Aufrufe; `npm run build`; verbleibendes fokussiertes Testset; `npm pack` + Paket-/Installtest; README-Link-/Abschnittsprüfung. Bei Umzug des Werkzeugs eine einmalige Beispielvalidierung gegen einen synthetischen Kandidaten.

### P3 — Unbenutzte/deferred Eval-Artefakte aus dem Repo nehmen

**Änderung:** Den Verzeichnisbaum `.agentic/kiki/evals/reviewer-precision/` (35 versionierte Dateien, 2,0 MB, 44.433 Zeilen) aus dem aktuellen Git-Stand entfernen oder in einen Archiv-Tag/Branch verschieben; den README-Verweis (README:1050) entsprechend anpassen. Die B1-/B2-Duplikate (identische `case.patch`-Dateien, SHA-256 `ca476b32…`) belegen zusätzlich unnötigen Ballast.

**Erwartete Reduktion:** **44.433 Zeilen und ca. 2,0 MB** im versionierten Repo (ca. 30 % aller versionierten Textzeilen!), 35 Dateien. Keine Abhängigkeitsänderung.

**Warum gleiche Leistungsfähigkeit:** Keine Quelle und kein Test referenziert `evals/` (Suche über `src/`, `tests/`, `package.json`, `.gitignore`). Die README bezeichnet das Eval selbst als „deferred; no accepted metric cases“. Es ist kein Kiki-Laufzeit- oder Installationsbestandteil; die Historie bleibt im Git-Archiv erhalten, falls später wieder benötigt.

**Risiken/Unbekanntes:** Falls die Eval-Artefakte später zur Reviewer-Messung genutzt werden sollen, müssen sie aus der Git-Historie/Archiv zurückgeholt werden; für eine eventuelle Nachvollziehbarkeit früherer Messungen ist ein Archiv-Tag sinnvoll. Kein Risiko für den regulären Kiki-Betrieb.

**Verifikation:** `git grep -n "reviewer-precision\|evals/"` muss nach Entfernung nur noch dokumentarische/historische Treffer zeigen; `npm run build` und `npm test` sowie `npm pack` unverändert grün; Sichtprüfung des README-Links.

### P4 — README auf Nutzerdokumentation zurückführen und Aktualitätsdrift beseitigen

**Änderung:** Die 1.052-zeilige README in eine prägnante, aktuelle Nutzer-/Betreiberdokumentation überführen (Ziel ca. 350–500 Zeilen): Version/Status auf 4.1.0 korrigieren; die datierten Status-, Rollout-, Implementierungs- und Verifikationsprotokolle (u. a. README:23–28, :492–547, :768–783) streichen und als Historie in CHANGELOG/Git/Reviews belassen; die vollständigen normativen Prompt-/Governance-Regeln nicht erneut in der README duplizieren, sondern auf die erzeugte Workflow-Datei (`kiki/agentic-workflow.md` und ihre Quelle `generateWorkflowTemplate`) und die relevanten Changelog-/Sicherheitsabschnitte verweisen. `package.json:4` und Keywords an die aktuelle Architektur anpassen (kein „static routing“/„parallel execution“ mehr).

**Erwartete Reduktion:** ca. **500–650 README-Zeilen** (Richtwert; genaue Zahl nach Redaktion), Wegfall einer dritten, bereits nachweislich veralteten Kopie von Regeln (README:342–548 und :549–784 umfassen 443 Zeilen). Reduzierte Pflegekopplung: Änderungen an Prompt-/Governance-Wörtern müssen nicht mehr synchron in README und Workflow gepflegt werden.

**Warum gleiche Leistungsfähigkeit:** Das Laufzeitverhalten der installierten Agenten ändert sich nicht; die erzeugte Workflow-Datei und die Prompts bleiben unverändert. Nutzer behalten Setup-, Modell-/Rechte-, Diagnose- und Sicherheitsübersicht sowie die Befehlsreferenz. Was entfällt, ist historische Projektprosa, die ohnehin nicht aktuell war.

**Risiken/Unbekanntes:** Einige Tests prüfen ggf. README-Verweise oder Textstellen (geprüft: `tests/cli/doctor.test.ts:58` prüft nur Pfadlisten; keine gefundene README-Textassertion in `tests/`). Links auf historische `docs/superpowers/*` müssen angepasst oder als historisch markiert werden. Über die endgültige Länge entscheidet der Nutzer; die hier genannte Spanne ist ein Vorschlag, keine Zusage. Die genaue Grenze zwischen „Nutzerdoku“ und „Archiv“ sollte der Product Owner festlegen.

**Verifikation:** Linkprüfung (alle entfernten Anker/Dateipfade), `grep` nach veralteten Versions-/Routing-Aussagen, `npm run build`, `npm test` (Doku-/Prompt-Tests), `npm run lint`. Kein Runtime-Test nötig, da kein ausgelieferter Prompt-/Code-Pfad geändert wird.

### P5 — Generiertes `dist/` nicht mehr mitversionieren

**Änderung:** `dist/` aus dem Git-Tracking nehmen (`.gitignore` ergänzen), Build über `npm run build` / `prepack` erzeugen; `package.json` `files: ["dist/"]` bleibt, sodass das veröffentlichte Paket weiterhin `dist/` enthält. Die `dist`-Paritätstests und der Release-/Paketpfad werden auf „Build vor Pack/Test“ umgestellt.

**Erwartete Reduktion:** **140 versionierte Dateien, 17.743 Zeilen und 1,6 MB Diffs/Ballast** (ca. 12 % aller versionierten Textzeilen), keine Änderung an den installierten Artefakten oder Abhängigkeiten. Jeder Quell-Diff erzeugt keine parallelen `dist`-Diffs mehr (weniger Review-Rauschen, kleinere Commits).

**Warum gleiche Leistungsfähigkeit:** `dist/` ist ausschließlich generiertes `tsc`-Ergebnis aus `src/` (tsconfig `outDir: ./dist`). Das npm-Paket und lokale Installationen erhalten `dist/` weiterhin durch Build/`prepack`; die Validierung von Quelle und Build-Ergebnis bleibt Aufgabe von Build/Tests. Kein Nutzerverhalten ändert sich.

**Risiken/Unbekanntes:** Verifiziert: `tests/integration/oc2-package.test.ts` führt `npm pack --ignore-scripts` aus und liest `repoRoot/dist` (Zeilen 71–136, 204–205), setzt also ein vorhandenes `dist/` voraus; `src/cli/release-gates.ts` und `release-apply.ts` enthalten ausdrückliche `dist`-Reset-/Kollisions-/Paritätslogik; `dist` ist derzeit in `.gitignore` nicht ausgenommen. Diese Tests/Tooling müssen angepasst werden, und `npm pack --ignore-scripts` muss ggf. auf `prepack`-Build umgestellt oder vor dem Test gebaut werden. Außerdem ist `dist` derzeit in `tests/cli/plugin-template.test.ts`/`oc2-package` als Prüfgegenstand referenziert; die Änderung ist daher kein Einzeiler, sondern ein eigener kleiner Umbau. Falls P2 (`release` entfernen) umgesetzt wird, entfällt ein Großteil dieser Kopplung.

**Verifikation:** `git rm -r --cached dist` (nicht ausführen ohne Freigabe; nur Vorschlag), `.gitignore`-Eintrag, `npm ci && npm run build && npm test`, `npm pack` und Prüfung des Tarballs auf alle Entrypoints; `git status` darf nach Build kein `dist`-Rauschen zeigen; Release-Paketpfad separat prüfen.

### P6 — Tote/veraltete Kleinartefakte und lokale Altlasten entfernen

**Änderung:**
- `scripts/update-agents.sh` löschen (63 Zeilen; verweist auf nicht existierende `.opencode/agents/` und `.opencode/plugins/kiki.ts`, umgeht die globale Installation und ist nirgends referenziert).
- `.opencode/docs/agentic-workflow.md` löschen (6-Zeilen-„Retired Local Copy“-Zeiger; keine Code-/Testnutzung; installierte Workflow-Datei liegt global).
- Lokale unversionierte `opencode.jsonc` mit veralteten `kiki-implementer`-Permission-Grants (u. a. `scripts/update-agents.sh`) und alte `.agentic/kiki/migration.json` bereinigen bzw. per `kiki reset --project .` zurücksetzen. Beides ist lokal/untracked und sollte nicht in den Produktstand wandern; die Root-`opencode.jsonc` ist zudem ein Widerspruch zur Single-Source-Allowlist.
- Optional: `package.json`-Beschreibung/Keywords bereinigen (siehe P4).

**Erwartete Reduktion:** kleine, aber eindeutige Entlastung (ca. 70 versionierte Zeilen plus 2 lokale Altdateien); vor allem Beseitigung irreführender/obsoleter Anleitungen und widersprüchlicher Berechtigungsregeln.

**Warum gleiche Leistungsfähigkeit:** Die globale Installation/Update-Funktion in `src/cli/commands/install.ts`/`update.ts` und die erzeugte Workflow-Datei ersetzen beide Artefakte vollständig; verifiziert durch fehlende Pfade und fehlende Referenzen in `src/`/`tests/`. `kiki reset --project .` stellt den Projektzustand wieder her, ohne Aufgabenregister/Reviews/Doku zu löschen (README:785–797).

**Risiken/Unbekanntes:** Externe Nutzer könnten `scripts/update-agents.sh` noch manuell aufrufen, obwohl es im aktuellen Layout nicht funktionieren kann; die Entfernung ist dennoch sicherer als ein kaputtes Skript. Die lokale `opencode.jsonc` kann nutzerspezifische Anpassungen enthalten; vor `reset` prüfen, ob sie erhalten werden sollen — Entscheidung liegt beim Nutzer.

**Verifikation:** `git grep` nach Referenzen; `npm run build`, `npm run lint`, betroffene CLI-Tests (`install`, `init`, `doctor`, `reset`), sowie `kiki doctor` gegen eine Fixture nach `reset`.

### P7 — Optionale Diagnostik (`ledger`/`stats`/`usage-diagnostics`) auf den Prüfstand stellen (zurückgestellt, Nutzerentscheidung)

**Änderung (nur zur Entscheidung):** Das Opt-in-Messsystem `src/diagnostics/ledger.ts` (397), `src/server/usage-diagnostics.ts` (293), `src/cli/commands/stats.ts` (564) sowie die zugehörigen Tests (1.771 Zeilen) und README-Abschnitt „Usage diagnostics“ (README:825–879) entfernen oder in ein separates Diagnose-Plugin verschieben.

**Erwartete Reduktion:** **1.254 Quellzeilen + 1.771 Testzeilen = 3.025 Zeilen**, ca. 6,8 % des `src/`; außerdem entfallen das Ledger-Dateiformat, der `stats`-Befehl und eine weitere optionale Plugin-Oberfläche.

**Warum Leistungsfähigkeit für den Kern gleich bleibt:** Die Funktion ist standardmäßig aus (README:825–830: „off by default“), schreibt nur bei ausdrücklichem Opt-in, und im aktuellen Projekt existiert keine `run_ledger.jsonl`. Der eigentliche Orchestrierungs- und Sicherheitszweck (Prompts, Watchdog, Routing-/Health-Log) bleibt erhalten. Wer das Opt-in nie aktiviert hat, verliert nichts.

**Risiken/Unbekanntes:** Wer die optionale Nutzungsmessung bewusst aktiviert hat, verliert `kiki stats` und die Vergleichsmarker; das ist eine Produktentscheidung, die der Nutzer treffen sollte. Die README beschreibt ausführlich Grenzen der Aussagekraft (keine Qualitäts-/Einsparungsclaims); der Nutzen ist also bereits heute begrenzt. Deshalb als **niedrigere Priorität / optionale Entscheidung** markiert, nicht als automatische Streichung.

**Verifikation:** `git grep` auf `ledger`, `usage-diagnostics`, `stats` außerhalb der Zielmodule; `npm run build`, `npm test` (ohne die drei entfernten Testdateien und mit angepassten Plugin-Factory-Tests), `npm pack`; Prüfung, dass deaktivierte Diagnostik weiterhin keine Dateien anlegt (bestehende Tests deckten das ab).

---

## 3. Zusammenfassung der Hebel

| Priorität | Vorschlag | Erwartete Reduktion (Schätzung) | Verhaltensrisiko |
|---|---|---|---:|---|
| P1 | Permission-Katalog deduplizieren | ca. 6.300 `src`-Zeilen (+ ca. 6.600 `dist`-Zeilen, falls `dist` bleibt) | sehr gering, verhaltensgleich per Set-Mitgliedschaft |
| P2 | Release-CLI aus Produkt trennen | 3.991 `src`- + 6.701 Testzeilen | gering für Nutzer, Maintainer-Prozess klären |
| P3 | Eval-Artefakte entfernen/archivieren | 44.433 Zeilen, 2,0 MB, 35 Dateien | sehr gering (deferred, unreferenziert) |
| P4 | README entschlacken/aktualisieren | ca. 500–650 Doku-Zeilen + Drift-Risiko | gering (kein Laufzeitpfad) |
| P5 | `dist/` untracken | 17.743 Zeilen, 1,6 MB, 140 Dateien | mittel (Tests/Pack/Release-Anpassung) |
| P6 | Alt-Skript/Pointer/lokale Altlasten | ca. 70 Zeilen + lokale Dateien | gering |
| P7 (optional) | Opt-in-Diagnostik zurückstellen | 3.025 Zeilen | Produktentscheidung |

**Additiv** (ohne Überschneidung grob gezählt) lassen sich mit P1–P4 und P6 rund **55.000 Textzeilen** aus dem versionierten Bestand entfernen bzw. zusammenführen — überwiegend tote/deferred Daten, historische Dokumentation und ein entkoppelbares Maintainer-Tool; der eigentliche Orchestrierungs- und Sicherheitscode bleibt dabei vollständig erhalten. P5 verschiebt weitere 17.743 generierte Zeilen aus dem Git-Bestand in den Build.

## 4. Was ich ausdrücklich nicht empfehle zu vereinfachen

- Die Permission-Generatoren und die Managed-Fragment-/Policies-Logik in `opencode-config.ts` und `config.ts` nicht „vereinfachen“, ohne die Sicherheitsgrenzen und Drift-/Rollback-Zusagen zu erhalten: sie sind die mechanische Durchsetzung der wichtigsten Garantien; ihre Komplexität ist überwiegend durch Fehlerfälle (Kommentare, Duplikate, Reihenfolge, Rollback) begründet.
- Prompt-Refresh-Bestätigung und Update-Transaktionssicherung nicht streichen; sie schützen bestehende globale Konfiguration.
- Den Watchdog und die Routing-/Health-Log-Funktion nicht ohne Ersatz entfernen; sie sind die mechanische Rückfallebene der Orchestrierung (auch wenn die lokale `health_log.jsonl` mit 17,5 MB zeigt, dass eine optionale Rotation/Größenbegrenzung operativ sinnvoll wäre — das ist ein separates, kleines Betriebsthema).
- TUI-Modellmenü, `kiki init`/`reset`/`doctor`, GUI-Skill-Rekonsiliation und die bestehenden Sicherheits-/Installationstests behalten.
- Die beiden Runtime-Abhängigkeiten `jsonc-parser` und `yaml` behalten; eine Eigenimplementierung würde mehr Code und Risiko erzeugen als sie spart.

## 5. Offene Annahmen und Grenzen

- **Nicht verifiziert (Hypothesen):** Ob extern noch jemand `scripts/update-agents.sh` aufruft; ob das Team die deferred Reviewer-Evals später wieder braucht; wie viel der Release-Automatik tatsächlich genutzt wird und ob ein Ersatz durch Standardbefehle akzeptiert wird; ob die historischen Specs/Pläne/Reviews als Audit-Trail im aktiven Baum bleiben sollen (empfohlen: als Historie archivieren oder bewusst behalten, nicht als aktive Produktdoku behandeln).
- **Nicht ausgeführt:** keine Tests, kein Build, kein Lint, kein `npm pack`, keine Live-Installation, kein `kiki update`. Die Testanzahlen stammen aus Dateizeilen, nicht aus einem Lauf; alle Verifikationsschritte sind als Vorschlag für die Umsetzung formuliert.
- Die lokalen, nicht versionierten Dateien (`opencode.jsonc`, `.agentic/kiki/migration.json`, `health_log.jsonl`) sind Arbeitsbaumzustand dieses Checkouts; sie sind nicht Teil des veröffentlichten Pakets (`.npmignore` schließt `.agentic/`, `docs/`, `tests/`, `src/` aus), wurden aber wegen der Frage „alles was gerade Teil von Kiki ist“ mit aufgenommen und als lokal gekennzeichnet.
- Guardrails: `.agentic/kiki/alignment.json` wurde frisch gelesen (drei Baseline-Guardrails, keine Custom-Regeln). Dieser Review ändert keinen Code, keine Secrets, keine Datenbankabfragen und keine API-Antworten; keine Guardrail-Verletzung. OWASP Top 10 und SOC 2 Type II sind Projektkontext, keine Zertifizierungsaussage.
