# Kiki-Vereinfachung: Historie archivieren, Release-Werkzeug und optionale Diagnostik auslagern, Permission-Katalog und `dist/` entschlacken, Health-Log begrenzen — Design

**Datum:** 2026-12-14, ergänzt am 2026-12-15 · **Status:** FREIGEGEBEN durch den Eigentümer am 2026-12-14. Der Spec-Review der Runde 3 endete mit PASS_WITH_NOTES und einer offenen Detailnotiz zur Begrenzung des Health-Logs. Der Eigentümer gab die Spezifikation unter der Bedingung frei, die einmalige Übernahme der bereits 17,7 MB großen Altdatei als ausdrückliche Ausnahme zu benennen. Diese Bedingung ist erfüllt (Abschnitte 3, 4, 5, 6 und 9). Am 2026-12-15 hat der Eigentümer nach dem Architektenreview des Plans zwei Punkte entschieden, die in dieser Fassung eingearbeitet sind: die Prüfung vor dem Anhängen mit der Ausnahme für einen einzelnen Datensatz (P8) und den Suchumfang der P6-Abnahme (Abschnitte 6, 9 und 11).

**Basis:** Review `.agentic/reviews/2026-12-14-kiki-simplicity-necessity-review.md` (Verdict PASS_WITH_NOTES, Vorschläge P1–P7), Spec-Reviews `.agentic/reviews/2026-12-14-kiki-simplification-spec-review.md`, `.agentic/reviews/2026-12-14-kiki-simplification-spec-review-round-2.md` und `.agentic/reviews/2026-12-14-kiki-simplification-spec-review-round-3.md` sowie die mit dem Eigentümer getroffenen Entscheidungen (Abschnitt 11). Die Review-Dateien bleiben während dieser Änderung im Arbeitsbaum (siehe P0). Dieser Entwurf beschreibt die Umsetzung; er enthält keine Implementierung, und nichts daraus wurde gebaut.

**Auftrag (Wortlaut):** «Ich möchte gerne ein review machen. Ist alles was gerade Teil von Kiki ist, einfach, simpel, aktuell und notwendig um den Zweck von Kiki zu erfüllen. Erstelle einen Vorschlag, der bei gleicher Leistungsfähigkeit die Menge an Code, Abhängigkeiten oder schlicht Komplexität reduziert.»

## 1. Entscheidung und Umfang

Kiki wird um Code, versionierte Artefakte und Dokumentation erleichtert, ohne dass eine Funktion des orchestrierten Arbeitsablaufs (Intake → Brainstorm → Plan → Review → Implement → Review → Document → Complete), der Installation/Aktualisierung, der Rechte- und Sicherheitsgrenzen oder der Modellwahl entfällt. Die Fähigkeiten, die nicht zur Agenten-Orchestrierung gehören, bleiben als eigenständige, vom Kern getrennte Bestandteile erhalten. Neu kommt eine Größenbegrenzung für das Health-Log hinzu.

Die Nummern P1–P7 entsprechen den Vorschlägen im Review. P3 (Eval-Artefakte) ist im Archivschritt P0 aufgegangen; P8 wurde nachträglich beauftragt.

| Paket | Entscheidung des Eigentümers (Wortlaut) | Ergebnis |
|---|---|---|
| P0 Archiv | «Annotierter Tag (Empfohlen)»; P3: «Entfernen + Archiv-Tag (Empfohlen)»; «In Archiv-Tag/Branch auslagern»; «Alle drei ebenfalls archivieren» | Annotierter Tag `archive/pre-simplification-2026-12-14`; historische Spezifikationen, Pläne, Reviews, Migrationen, Recherchen, Aufgaben und Eval-Artefakte verlassen den Arbeitsbaum |
| P1 Permission-Katalog | «Beide aufnehmen (Empfohlen)» | Das 6.876-zeilige Datenliteral wird durch eine kompakte Darstellung mit identischer Mengenmitgliedschaft je Rolle ersetzt |
| P2 Release-CLI | «In Maintainer-Tool auslagern (Empfohlen)»; «Repo-lokal unter `tools/` (Empfohlen)» | `kiki release` wird aus dem Paket genommen und lebt als Maintainer-Werkzeug unter `tools/release/` |
| P4 README | «Ca. 350–500 Zeilen (Empfohlen)» | README wird eine aktuelle Nutzer- und Betreiberdokumentation; `package.json`-Beschreibung und Keywords werden korrigiert |
| P5 `dist/` | «Beide aufnehmen (Empfohlen)» | Das generierte `dist/` wird nicht mehr versioniert und durch Build erzeugt |
| P6 tote Artefakte und lokale Altlasten | «Beide löschen (Empfohlen)»; «Bereinigen/entfernen (Empfohlen)» | Zwei tote Dateien und zwei lokale Altlasten entfallen |
| P7 Diagnostik | «In separates Plugin auslagern»; «Repo-lokal als eigenes Plugin/Paket (Empfohlen)»; «prompt-regeln -> wie bisher aber erst aktiv, wenn plugin aktiv» | Die optionale Nutzungsmessung wird ein eigenes, optional registrierbares Plugin unter `tools/diagnostics/`; die zwei zugehörigen Regeln im Orchestrator-Prompt gelten nur noch, wenn das Projekt sich dafür entschieden hat |
| P8 Health-Log | «health-log-rotation mit rein» | Das Health-Log wird ab einer konfigurierbaren Größe rotiert; der Platzbedarf bleibt begrenzt |

**Was sich nicht ändert:** die Rechte-Generatoren und Managed Fragmente, die Installations-/Update-Transaktion mit Prompt-Refresh, `kiki init`/`reset`/`status`/`doctor`, das `/kiki`-Modellmenü, der gebündelte `kiki-gui-skill` sowie die beiden Laufzeitabhängigkeiten `jsonc-parser` und `yaml`. Vom Server-Plugin bleiben die Watchdog-Auswertung (`src/server/watchdog.ts`) und der Routing-Log-Eintrag `{ timestamp, agent, model }` unverändert; verändert werden dort nur der Health-Log-Schreiber (P8) und das Entfernen der Diagnostik-Verdrahtung (P7). Von den Agenten-Prompts ändert sich allein der Orchestrator, und dort nur der Abschnitt «Dispatch Labels and Requested Comparisons» (P7).

## 2. Ausgangslage und Belege

Alle Angaben wurden am 2026-12-14 im Haupt-Checkout `/home/lutz/lprojekte/kiki` (HEAD `b2db367`) mit schreibgeschützten Sonden erhoben: Dateilisten, Zeilenzählungen, Textsuche, `git check-ignore`, ein Leseskript gegen den vorhandenen Build `dist/cli/permission-consolidation.js` sowie `--help`-/Liste-Aufrufe. Es wurde kein Build, kein Test, kein Lint und kein `npm pack` ausgeführt.

**Umfang.** `src/` umfasst 35 Dateien mit 18.590 Zeilen; `dist/` ist mit 140 Dateien versioniert; `docs/` enthält 67, `.agentic/reviews/` 62 und `.agentic/kiki/evals/reviewer-precision/` 35 versionierte Dateien mit 44.433 Zeilen. Die README hat 1.052 Zeilen. Die npm-Abhängigkeiten sind begründet und bleiben unverändert (Review, Abschnitt 1.3).

**Permission-Katalog (P1).**
- `src/cli/permission-consolidation.ts` hat 7.010 Zeilen. Die Zeilen 41–6916 sind das Literal `HISTORICAL_GENERATED_SEQUENCES` mit 1.453 Regel-Objekten in 8 Rollen à 4 Sequenzen; die vierte Sequenz je Rolle wird zur Ladezeit aus `LAST_V3_TERRITORIES` angehängt (Zeilen 6920–6944).
- Der einzige produktive Leser ist `classifyPermissionSources` (Zeilen 6988–7010). Dort wird aus allen Sequenzen der Rolle nur eine Menge bekannter `(action, resource, effect)`-Tupel gebaut (Zeilen 6993–6996); Reihenfolge und Gruppierung der Sequenzen fließen nirgends ein.
- Je Rolle gibt es 72 bis 85 verschiedene Tupel (Summe über alle Rollen 611), global nur 125 verschiedene. Würde man die 125 globalen Tupel für jede Rolle verwenden, änderten sich 389 Rollen-Tupel-Paare in ihrer Klassifikation. Die kompakte Darstellung muss daher die Mitgliedschaft **je Rolle** erhalten.
- `tests/fixtures/kiki-permission-history.json` (7.076 Zeilen, drei Sequenzen je Rolle mit Provenienz) plus `tests/fixtures/kiki-permission-baseline-77c627f.json` ergeben zusammen exakt das Produktionsliteral (per Skript geprüft).
- Vier Testdateien greifen auf die Sequenzstruktur zu: `tests/cli/permission-consolidation.test.ts:58, 99, 176, 187–213`, `tests/cli/permission-baseline-reconciliation.test.ts:121, 166, 182, 211, 234, 241, 247`, `tests/cli/project-permissions-bounded.test.ts:44–45`, `tests/cli/install-transaction.test.ts:366`.

**Release-Teilsystem (P2).** Fünf Module mit zusammen 3.991 Zeilen: `release-policy.ts` (426), `release-candidate.ts` (739), `release-gates.ts` (893), `release-apply.ts` (1.185), `commands/release.ts` (748). Sie importieren ausschließlich Node-Module, `jsonc-parser` und einander; kein Modul importiert den Kern. Dazu gehören 11 Testdateien und `tests/helpers/release-fixture.ts` mit zusammen 6.701 Zeilen; auch sie hängen nur an den Release-Modulen und an ihrem eigenen Helfer. Im Produkt ist der Befehl nur in `src/cli/index.ts:8, 43–45, 58` verdrahtet. Die Prompt-Quelle `src/cli/config.ts` erwähnt `kiki release` und `kiki stats` in keiner Zeile; die beiden Befehle sind damit in keinem Agenten-Arbeitsablauf verankert.

**Diagnostik (P7).** `src/diagnostics/ledger.ts` (397), `src/server/usage-diagnostics.ts` (293) und `src/cli/commands/stats.ts` (564) haben zusammen 1.254 Zeilen. Die Kopplungen an den Kern:
- `src/server/index.ts:10–12, 75–84, 133–152, 187, 212, 220–227` (Konfigurationsleser, Verdrahtung des Collectors, Stop im Cleanup),
- `src/server/routing-logger.ts:3–4, 20–35, 58–81, 96, 122–129` (`parseDispatchLabels`, der Typ `DispatchRecord` und der `onDispatch`-Beobachter),
- `src/cli/config.ts:30–32, 45, 73–88, 109, 148` (`diagnostics`-Konfiguration) und `src/cli/commands/init.ts:7, 135` (Gerüst),
- `src/cli/commands/stats.ts:3–8` importiert `DEFAULT_HEALTH`, `DEFAULT_PATHS`, `loadConfig` und den Typ `KikiConfig` aus der Kernkonfiguration und nutzt sie für `diagnostics.enabled` (Zeilen 373–382), `health.logPath` mit Standard (Zeilen 459–461), `paths.taskRegistry` mit Standard (Zeilen 493–495) und `loadConfig(projectPath)` (Zeile 549),
- `src/diagnostics/ledger.ts:3` importiert den Typ `TokenCounters` aus `./watchdog-events.js` (genutzt in den Zeilen 50 und 165); dasselbe gilt für `src/server/usage-diagnostics.ts:7` zusammen mit `OpenCodeEvent`. `TokenCounters` ist ein Interface mit fünf Zahlenfeldern (`src/server/watchdog-events.ts:9–15`); `OpenCodeEvent` wird aus dem Typ des SDK abgeleitet (`watchdog-events.ts:3–6`).
- zwei Regeln im Orchestrator-Prompt (`src/cli/config.ts:504, 508`): das Label-Format `[task:<taskId> <kind>]` für Dispatch-Beschreibungen und die Vergleichsmarke über `createLedgerWriter`. Beide stehen im Abschnitt «Dispatch Labels and Requested Comparisons» (Zeilen 503–509).
- Die Rollenregel desselben Prompts (`src/cli/config.ts:486–489`): «You are the Kiki Orchestrator. You are **COORDINATION-ONLY**. … Do not write code, implementation files, docs, or run commands. … You run no project checks». Der Orchestrator führt also keine Befehle aus; Dateien lesen darf er.
- Tests: `tests/diagnostics/ledger.test.ts` (350), `tests/cli/stats.test.ts` (583), `tests/plugin/usage-diagnostics.test.ts` (838), `tests/integration/oc2-diagnostics.test.ts` (364), `tests/cli/config-diagnostics.test.ts` (136); anteilig `tests/plugin/routing-logger.test.ts` (282), `tests/plugin/server-lifecycle.test.ts` (377), `tests/cli/loop-controls.test.ts:17, 1180–1226` und `tests/cli/update.test.ts:8, 37–56`. `oc2-diagnostics.test.ts` importiert außer den Helfern aus `tests/helpers/` auch `./fixtures/oc2-provider` (Zeilen 13–20); diese Fixture wird von elf Integrationstests genutzt.
- `tests/cli/config-diagnostics.test.ts` prüft den Kern-Sanitizer (Zeilen 15–37), `DEFAULT_CONFIG.diagnostics` (57), das Laden ohne Datei (63), ein aktiviertes Projekt (68), ungültige Eingaben (73), das Zusammenspiel mit Pfaden und Health-Einstellungen (81), den Gerüstbau durch `kiki init` (95) und das Nicht-Überschreiben einer vorhandenen Konfiguration (125).
- Suchmuster `run_ledger|createLedgerWriter|parseDispatchLabels|usage-diagnostics` über `src/`: Treffer nur in `src/cli/config.ts:508` und in den drei Diagnostikmodulen bzw. ihren beiden Importeuren (`src/server/index.ts`, `src/server/routing-logger.ts`).

**`dist/` (P5).** `dist/` ist das unveränderte `tsc`-Ergebnis von `src/` (`tsconfig.json`: `outDir: ./dist`). Tests führen den Build aus (`tests/helpers/oc2-fixture.ts:251`, `tests/integration/watchdog-plugin-syntax.test.ts:5`) und packen ihn (`tests/integration/oc2-package.test.ts:71–73`, dort mit `--ignore-scripts`). `package.json` hat weder `prepack` noch `pretest`. Zwei Betriebsbelege sind für P5 entscheidend: Der globale Starter `/home/lutz/.local/bin/kiki` führt `node /home/lutz/lprojekte/kiki/dist/cli/index.js` aus, und die globale OpenCode-Konfiguration registriert das Server-Plugin als `"/home/lutz/lprojekte/kiki"` (`~/.config/opencode/opencode.jsonc:79`; `opencode plugin list` meldet `kiki local /home/lutz/lprojekte/kiki`). Das global genutzte Kiki läuft also direkt aus dem `dist/` dieses Checkouts.

**Release-Werkzeug und `dist/`.** Der Kandidat entsteht aus versionierten Dateien; das Build-Gate leert und baut `dist/` im Kandidaten und toleriert ein fehlendes Verzeichnis (`src/cli/release-gates.ts:287–305, 822–845`). Erst `--apply` kopiert `dist/` in den Checkout zurück (`src/cli/release-apply.ts:1117–1131`). `--apply` verlangt einen sauberen Arbeitsbaum einschließlich unversionierter Dateien (`src/cli/commands/release.ts:583–587`).

**Historie (P0, P4).**
- `docs/superpowers/` enthält 28 Spezifikationen, 29 Pläne und `BENCHMARK_MAPPING.md`; dazu `docs/migrations/` (3), `docs/research/` (5) und `docs/tasks/` (1).
- Zum Zeitpunkt der Messung sind 23 Dateien in den Archivpfaden unversioniert (18 Reviews, 4 Spezifikationen, 1 Plan): die 19 Dateien, die in keinem Commit auf keinem Ref vorkommen, dazu diese Spezifikation und ihre drei Spec-Reviews. Jede weitere Review-Datei dieser Änderung erhöht die Zahl. Die Dateien gingen bei einer Bereinigung verloren, wenn sie nicht vorher versioniert würden.
- Die README nennt an Stelle 3 und 10 noch Version 3.2.0, während `package.json`, `KIKI_VERSION` und `CHANGELOG.md` auf 4.1.0 stehen. Sie enthält datierte Protokolle (Zeilen 23–28, 492–547, 768–783, 1042–1048) und bildet die normativen Regeln neben den Prompts und der Workflow-Datei ein drittes Mal ab («Security boundaries and approvals», Zeilen 342–548; «Loop controls and review governance», Zeilen 549–784). `package.json:4` nennt «static routing, parallel execution», und die Keywords enthalten `routing`.
- Kein Test prüft README-Text (`tests/cli/doctor.test.ts:58` prüft nur Pfadnamen).
- Das Aufgabenregister `.agentic/kiki/TASK_REGISTRY.json` enthält 54 Aufgaben, davon 8 nicht abgeschlossen. Drei nicht abgeschlossene Aufgaben verweisen auf Archivpfade: `design-system-prompts` (in_progress), `v4-worktree-audit` (blocked) und `reviewer-precision-eval` (deferred; verweist auf die mit P0 entfernten Eval-Dateien sowie auf Spezifikation und Plan). Kein Kernmodul öffnet diese Pfade; sie werden nur von Agenten gelesen.

**Tote Artefakte und Altlasten (P6).**
- `scripts/update-agents.sh` (63 Zeilen) lädt `.opencode/agents/*.md` und `.opencode/plugins/kiki.ts` von GitHub; beide Pfade existieren nicht. Keine Quelle und kein Test verweist auf das Skript.
- `.opencode/docs/agentic-workflow.md` ist ein 6-zeiliger Zeiger ohne Leser.
- Die unversionierte Root-Datei `opencode.jsonc` enthält nur veraltete `kiki-implementer`-Grants, darunter eines für `scripts/update-agents.sh`.
- Die ignorierte `.agentic/kiki/migration.json` hat keinen Schreiber in `src/` oder `tests/`; die zugehörige Zeile in `.gitignore` (Zeile 10) ist damit tot.

**Health-Log (P8).**
- Der Schreiber `createHealthWriter` (`src/server/index.ts:86–103`) hängt jede Zeile mit `appendFileSync` an den Pfad aus `health.logPath` an, ohne Größenprüfung. Eine gesetzte Zusage: Ein fehlschlagendes Health-Log darf die Watchdog-Auswertung und das Aufräumen nie stören (`src/server/index.ts:99–101`).
- Geschrieben wird der Watchdog (`src/server/watchdog.ts:357–386`): eine Debug-Zeile bei Stillstand, je eine Warn- und Info-Zeile bei jedem Abbruch sowie eine Fehlerzeile bei gescheitertem Unterbrechen.
- Der einzige Leser ist `readHealth` in `src/cli/commands/stats.ts:250–262`; er liest genau eine Datei und zieht mit P7 zum Diagnostik-Plugin.
- `.agentic/kiki/health_log.jsonl` ist 17,7 MB groß mit 110.189 Zeilen seit dem 12. November 2026 (35.790 Warnungen, 35.790 Infos, 38.609 Debug-Zeilen), rund 161 Byte je Zeile. Mehrere OpenCode-Sitzungen im selben Projekt schreiben in dieselbe Datei, jede mit eigener Plugin-Instanz.
- Die Konfiguration `health` (`src/cli/config.ts:19–28, 62–71`) hat kein Größenfeld. `sanitizeHealth` (`src/server/index.ts:37–56`) übernimmt Zahlen nur als positive ganze Werte. `tests/cli/config-health.test.ts:46–56` legt `DEFAULT_HEALTH` mit `toEqual` fest; `tests/plugin/server-lifecycle.test.ts:329–377` prüft Laden und Bereinigung der Health-Einstellungen; `tests/integration/oc2-watchdog.test.ts:14–25` führt das Log im realen Lauf.
- `.gitignore:9` ignoriert nur `.agentic/kiki/health_log.jsonl`. `git check-ignore .agentic/kiki/health_log.1.jsonl` endet mit Status 1: Eine rotierte Datei unter diesem Namen wäre unversioniert und nicht ignoriert. Kein Test schreibt den Inhalt von `.gitignore` fest.

**Werkzeugkonventionen.**
- `vitest.config.ts` beschränkt Tests auf `dir: 'tests'`. Das Root-`tsconfig.json` hat `include: ["src/**/*"]` und `exclude: ["node_modules", "dist", "tests"]`.
- `npm run lint` ist `eslint "src/**/*.ts"`. `tests/cli/lint-config.test.ts:42–63` schreibt genau diesen Skripttext, das Fehlen von `tests/` darin und `files: ['src/**/*.ts']` in `eslint.config.mjs` fest.
- Eine CI-Konfiguration (`.github/`) existiert nicht.
- Die Auflösung lokaler OpenCode-Plugins ist in `node_modules/@opencode/plugin/dist/host.js:6–41` dokumentiert: Ein lokales Verzeichnis mit `package.json`-`name` und `exports` wird über `<name>/server` aufgelöst, andernfalls über `<Verzeichnis>/server` oder `<Verzeichnis>/index`. `opencode plugin list` zeigt registrierte Plugins als Tabelle mit den Spalten ID, VERSION und SOURCE (bei lokalen Plugins der Paketpfad).

## 3. Ziele, Nicht-Ziele, Anti-Ziele

### Ziele

1. Gleiche Leistungsfähigkeit für Nutzer und Maintainer: identische Rechte und Workflow-Ausgabe; identische Klassifikation vorhandener Rechte; weiterhin validierte Releases; die optionale Nutzungsmessung bleibt verfügbar und verhält sich bei aktivem Plugin wie bisher.
2. Weniger versionierter Ballast: deutlich weniger Quellzeilen im Kern, keine toten Eval-Artefakte, kein generiertes `dist/`, keine historische Projektdokumentation im aktiven Baum.
3. Eine aktuelle, kurze README, die nicht mehr als dritte, veraltete Kopie der Regeln dient.
4. Klare Trennung: Der Kern enthält nur, was die Orchestrierung braucht. Maintainer-Werkzeug und optionale Diagnostik sind eigene, unabhängig baubare und testbare Bestandteile; der Kern hängt an keiner Stelle von ihnen ab, und das Plugin importiert zur Laufzeit nichts aus dem Kern.
5. Ein Health-Log, dessen Platzbedarf begrenzt ist, ohne dass die Watchdog-Auswertung oder ihre Zusagen sich ändern, und ohne dass dabei ein unversioniertes Artefakt im Checkout entsteht. Ausdrücklich zulässig sind die einmalige Übernahme einer bereits übergroßen Altdatei und ein einzelner Datensatz, der selbst größer ist als die Grenze.

### Nicht-Ziele

- Keine Änderung an Rechte-Generatoren, Managed Fragments oder der Installations-/Update-Transaktion. An den Prompts wird nur der Abschnitt mit den zwei Diagnostik-Regeln im Orchestrator geändert; dessen Rollenregel bleibt unverändert.
- Keine neuen Abhängigkeiten, kein npm-Workspace- oder Monorepo-Umbau, keine eingeführte CI.
- Kein neuer öffentlicher Export des Kernpakets für das Plugin.
- Kein Neuschreiben des Release-Werkzeugs; es wird 1:1 verschoben und nur dort angepasst, wo der Umzug oder P5 es erfordert.
- Keine Verkleinerung der Git-Historie. Archivierte Dateien bleiben als Git-Objekte erhalten; nur der Arbeitsbaum wird kleiner.
- Keine anderen Funktionen des Diagnostik-Plugins (kein neuer Befehl zum Setzen von Vergleichsmarken, kein neues Werkzeug).

### Anti-Ziele

- Eine Klassifikation, die für irgendeine Eingabe andere `generated`/`custom`-Ergebnisse liefert als heute, wäre ein Fehlschlag, auch wenn alle Tests grün sind.
- Eine Änderung der installierten Prompts oder Rechte über die zwei beschriebenen Regeln hinaus wäre ein Fehlschlag. Ebenso eine Regel, die den Orchestrator einen Befehl ausführen lässt.
- Ein global nicht mehr lauffähiges Kiki nach der Umstellung (siehe `dist/`-Abhängigkeit des globalen Starters) wäre ein Fehlschlag.
- Ein Release-Werkzeug, das nach dem Umzug oder nach P5 keine validierte Freigabe mehr erzeugen kann, wäre ein Fehlschlag.
- Eine Rotation, die den Watchdog aufhalten, eine Zeile verlieren oder eine bestehende Logdatei ohne Ersatz entfernen kann, wäre ein Fehlschlag. Ein rotiertes Log, das den Arbeitsbaum unsauber macht, ebenso.
- Dispatch-Beschreibungen, die ohne eingeschaltete Diagnostik mit einem Label belegt werden, wären ein Fehlschlag.

## 4. Notwendigkeit und Leistungsgleichheit

**Null-Alternative.** Nichts zu bauen ist technisch möglich: Der Review fand keine Funktionsstörung, sondern Kosten. 6.876 Zeilen Datenliteral in einer Quelltextdatei, 44.433 Zeilen ungenutzter Eval-Artefakte, 17.743 Zeilen generierter Build im Versionierungsverlauf, eine veraltete 1.052-Zeilen-README, zwei für Agenten unerreichbare CLI-Befehle und ein ohne Grenze wachsendes Log sind laufende Lese-, Pflege- und Platzkosten. Der Eigentümer hat die Reduktion ausdrücklich beauftragt; die Null-Alternative wird damit abgelehnt. Die Aufteilung in acht Pakete erlaubt, jedes einzeln zu prüfen.

**Bestehende Quellen und Wiederverwendung je Paket.**

| Paket | Was entfällt | Vorhandene Quelle, die die Fähigkeit trägt |
|---|---|---|
| P0 | 164 versionierte Dateien und die zum Snapshot-Zeitpunkt unversionierten Dateien im Arbeitsbaum | Der annotierte Tag als benannter, wiederherstellbarer Stand; `CHANGELOG.md` und Git-Historie bleiben unverändert |
| P1 | ca. 6.600 Zeilen Literal | `tests/fixtures/kiki-permission-history.json` enthält dieselben Sequenzen mit Provenienz und bleibt die geordnete Referenz für Tests |
| P2 | 3.991 Quellzeilen und 6.701 Testzeilen im Kern | Das Werkzeug selbst, unverändert unter `tools/release/`; Standardwerkzeuge (`npm version` erhöht und taggt, `npm audit` prüft) decken Kandidatenprüfung, Changelog-Umwandlung und gesicherte Freigabe nicht ab |
| P4 | ca. 550–700 README-Zeilen | Die erzeugte Workflow-Datei `kiki/agentic-workflow.md` und die Agenten-Prompts sind die einzige normative Quelle |
| P5 | 140 versionierte Dateien | `npm run build` erzeugt dieselben Dateien |
| P6 | 69 versionierte Zeilen und zwei lokale Dateien | `kiki install`/`update` und die globale Workflow-Datei haben beide Artefakte ersetzt |
| P7 | 1.254 Quellzeilen und ca. 2.270 Testzeilen im Kern | Das Modul selbst, fast unverändert unter `tools/diagnostics/`; das Routing-Log bleibt im Kern |
| P8 | nichts; eine Verhaltensänderung am Schreiber | Keine vorhandene Quelle begrenzt die Datei (Schreiber ohne Größenprüfung, `health` ohne Größenfeld) |

**Zusätze und ihre Rechtfertigung.** Die Änderung fügt keine Abhängigkeit und keine Persistenz hinzu. Sie fügt nur wenige, kleine Dinge hinzu:

- **`tools/` mit je einer `tsconfig.json` und `vitest.config.ts`** (P2, P7). Ein eigener Build ist nötig, weil das Root-`tsconfig.json` nur `src/` kompiliert und das Paket `files: ["dist/"]` ausliefert. Ohne ihn wären die beiden Bestandteile entweder weiter im Paket oder nicht lauffähig. Kopplungskosten: Die Tools nutzen die Root-`node_modules` ohne eigene Sperrdatei; das Entfernen einer Root-Entwicklungsabhängigkeit kann sie daher still brechen. Gegengewicht: eigene Testskripte und der Hinweis, sie bei Abhängigkeitsänderungen zu laufen.
- **`pretest` und `prepack` in `package.json`** (P5). Ohne `pretest` scheitert `npm test` auf einem frischen Klon, weil Integrationstests den Build ausführen. Ohne `prepack` lieferte `npm pack` aus einem frischen Klon ein Paket ohne `dist/`. Kosten: ein zusätzlicher Build je `npm test`.
- **`.gitkeep` in drei Zielverzeichnissen und `docs/README.md`** (P0). Git führt keine leeren Verzeichnisse; ohne sie fehlten die aktiven Zielpfade für Spezifikationen, Pläne und Reviews in einem Klon. Die kleine `docs/README.md` ist der einzige Hinweis darauf, dass und wo die Historie liegt.
- **Fünf npm-Skripte für die Tools** (Abschnitt 7): `release` und `stats` sind die Aufrufe, die die aus dem CLI entfernten Befehle ersetzen; `build:diagnostics` ist nötig, weil OpenCode die gebaute Plugin-Datei lädt; `test:release` und `test:diagnostics` sind die einzigen Skripte, mit denen die verschobenen Tests laufen.
- **Das Feld `health.logMaxBytes` und eine Ignore-Zeile** (P8). Das Feld ist der kleinste Schalter, mit dem ein Projekt mehr oder weniger Logverlauf behalten kann, und das einzige neue Konfigurationsfeld dieser Änderung. Die Ignore-Zeile für `.agentic/kiki/health_log.1.jsonl` ist nötig, weil die rotierte Datei sonst als unversioniertes Artefakt den Arbeitsbaum unsauber macht. Kopplungskosten: Der Name der rotierten Datei und die Einstellung, die der Leser braucht, sind Vereinbarungen zwischen dem Schreiber im Kern und dem Leser im Plugin; Vertragstests halten sie fest.
- **Der eigene Konfigurationsleser des Plugins** (P7). Er ist nötig, weil `stats.ts` und das Plugin drei Werte aus der Projektkonfiguration brauchen und das Plugin zur Laufzeit nichts aus dem Kern importieren soll. Kosten: Das Plugin trägt zwei Standardwerte (`logPath`, `taskRegistry`) und drei Feldnamen der Projektkonfiguration als zweite Kopie. Ein Vertragstest gleicht beide Kopien mit den Kern-Werten ab, damit sie nicht auseinanderlaufen.

**Eindeutiger Nutzen der erhaltenen Zusätze.** Würde man `tools/release` streichen, verlören Maintainer die validierte Freigabe mit fünf Gates, Changelog-Umwandlung und gesichertem Zurückschreiben. Würde man `tools/diagnostics` streichen, verlöre, wer die Opt-in-Messung bewusst aktiviert hat, das Ledger und `stats`. Ohne die Rotation wächst das Health-Log ohne Grenze (17,7 MB in rund einem Monat); die einmalige Übernahme dieser übergroßen Altdatei bis zur nächsten Rotation und ein einzelner Datensatz, der selbst größer ist als die Grenze, sind ausdrücklich zulässig. Ohne das Feld `logMaxBytes` könnte niemand den Umfang des Verlaufs wählen; ohne die Ignore-Zeile würde genau diese Rotation den Arbeitsbaum unsauber machen.

## 5. Varianten

**Archivform (P0).** Ein Branch hält denselben Stand, ist aber im Alltag sichtbar und muss gepflegt werden; ein Verzeichnis im Arbeitsbaum widerspricht dem Ziel. Der Eigentümer hat den annotierten Tag gewählt. Ein Tag wird erst durch ein Push auf `origin` gegen Verlust der lokalen Platte gesichert; das Pushen ist gesondert freizugeben.

**Darstellung des Permission-Katalogs (P1).** Drei Formen wurden erwogen:
1. *Globale Tabelle mit 125 Tupeln für alle Rollen.* Am kleinsten, aber falsch: 389 Rollen-Tupel-Paare würden ihre Klassifikation ändern. Verworfen.
2. *Globale Tabelle plus Rollen-Index.* Korrekt und mit etwa 140 Zeilen am kleinsten, aber schwer lesbar: Wer prüft, ob ein Tupel für eine Rolle bekannt ist, muss zwei Listen kreuzen. Für einen sicherheitsrelevanten Katalog ist das ein echter Nachteil.
3. *Gruppierte Liste je Rolle* (Vorschlag des Brainstormers). Jede Rolle listet ihre Ressourcen gruppiert nach `action` und `effect`; eine kleine Hilfsfunktion expandiert sie zu Regel-Objekten. Etwa 129 Gruppen und 611 Ressourceneinträge ergeben rund 250–350 Zeilen und sind direkt lesbar.

**Release-Werkzeug (P2).** Streichen und durch Standardbefehle ersetzen würde die validierende Freigabe verlieren; im Paket belassen widerspricht dem Ziel. Der Eigentümer hat ein repo-lokales Werkzeug unter `tools/` gewählt.

**Diagnostik (P7).** Als zweiter Einstieg im selben Paket bliebe sie Teil des veröffentlichten Kernels; aus dem Repository entfernen würde die Opt-in-Fähigkeit verlieren. Der Eigentümer hat ein eigenes, repo-lokales Plugin gewählt.

**Bedingte Prompt-Regeln (P7).** Vier Wege wurden erwogen:
1. *Bedingung nur über den Konfigurationsschlüssel, ohne Befehl* (Vorschlag des Brainstormers). Die zwei Regeln bleiben wortgleich im Orchestrator-Prompt und gelten, wenn die Projektkonfiguration `.agentic/kiki/config.json` `diagnostics.enabled: true` setzt. Der Orchestrator liest dazu eine Datei; das verträgt sich mit seiner Rollenregel. Der Kern bleibt ohne Code-Abhängigkeit, und die Regeln stehen weiter in der gespeicherten Prompt-Datei.
2. *Zweistufige Prüfung mit `opencode plugin list`.* Würde zusätzlich die Registrierung des Plugins berücksichtigen, verlangt aber vom Orchestrator einen Befehl, den seine Rollenregel untersagt (`src/cli/config.ts:486–489`). Verworfen.
3. *Regeln zur Laufzeit vom Plugin einfügen.* Die Regeln verließen die gespeicherte Prompt-Datei und könnten nicht mehr dort gelesen oder geprüft werden; zusätzlich würde das Plugin zur Laufzeit Prompts verändern. Ob das SDK dafür einen Hook bereitstellt, wurde nicht geprüft; unabhängig davon verworfen, weil der Eigentümer die Regeln «wie bisher» wünscht.
4. *Markierungsdatei des Plugins als Bedingung.* Würde die Registrierung abbilden, brauchte aber ein neues Speicherobjekt mit Lebenszyklus. Verworfen.

**Konfiguration des Plugins (P7).** Zwei Wege wurden erwogen:
1. *Eigener Leser im Plugin* (Vorschlag des Brainstormers). Das Plugin liest die drei benötigten Werte selbst und führt deren Standardwerte selbst; Vertragstests gleichen sie mit dem Kern ab.
2. *Kleiner Kern-Vertrag über einen Paket-Export.* Würde den Kern um eine öffentliche Schnittstelle nur für das optionale Plugin erweitern und das Plugin zur Laufzeit von einem gebauten Kern abhängig machen. Für zwei Zeichenketten und einen Booleschen Wert zu viel Kopplung. Verworfen.

**`dist/` (P5).** Weiter versionieren lässt veraltete Builds zu, gegen die Tests laufen können. Der Eigentümer hat das Herausnehmen aus der Versionierung gewählt.

**Health-Log-Rotation (P8).** Vier Formen wurden erwogen:
1. *Eine rotierte Kopie* (Vorschlag des Brainstormers). Würde eine neue Zeile die aktive Datei über die Grenze wachsen lassen, wird sie vorher einmal umbenannt; eine ältere Kopie wird dabei ersetzt. Solange jeder Datensatz höchstens so groß ist wie die Grenze, ist der Platzbedarf nach der ersten Rotation auf höchstens das Doppelte der Grenze begrenzt; darüber liegen nur die einmalige Übernahme einer bereits übergroßen Altdatei, bis sie ersetzt wird, und ein einzelner Datensatz, der selbst größer ist als die Grenze. Es genügt ein Konfigurationsfeld.
2. *Mehrere rotierte Kopien.* Mehr Verlauf je Einstellung, aber ein zweites Feld und mehrere Umbenennungsschritte. Für ein Diagnoselog nicht gerechtfertigt.
3. *Datei einkürzen und das Ende behalten.* Müsste eine Datei mit mehreren Megabyte auf dem Weg des Watchdog neu schreiben. Verworfen.
4. *Rotation abschaltbar machen.* Ein zusätzlicher Sonderfall; wer mehr Verlauf will, erhöht die Grenze. Nicht vorgesehen.

## 6. Entwurf je Arbeitspaket

### P0 — Archiv-Tag und Bereinigung der Historie

**Archivpfade:** `docs/superpowers/**`, `docs/migrations/**`, `docs/research/**`, `docs/tasks/**`, `.agentic/reviews/**` und `.agentic/kiki/evals/**`.

**Ablauf:**
1. **Snapshot-Commit.** Alle zu diesem Zeitpunkt unversionierten Dateien unter den Archivpfaden werden versioniert, damit der Tag sie enthält. Die Menge wird beim Commit ermittelt (`git status --porcelain` auf die Archivpfade); bei der Messung für diese Fassung sind es 23 Dateien (18 Reviews, 4 Spezifikationen, 1 Plan). Die Root-Datei `opencode.jsonc` und die Änderung an `TASK_REGISTRY.json` gehören nicht dazu. Der Eigentümer hat diesen Schritt bestätigt.
2. **Tag.** `git tag -a archive/pre-simplification-2026-12-14` auf diesem Commit, lokal, mit einer Nachricht, die den Inhalt und die Wiederherstellung nennt. Ein Push nach `origin` ist ein getrennter Schritt und braucht eine eigene Freigabe. Wird er abgelehnt, bleibt das Archiv lokal; die betroffene Meldung lautet `PERMISSION_BLOCKED: git push origin archive/pre-simplification-2026-12-14`.
3. **Entfernen.** Entfernt werden genau die versionierten Dateien unter den Archivpfaden, die im Tag enthalten sind (`git ls-tree -r --name-only <tag> -- <pfade>`). **Ausgenommen sind die Artefakte dieser Änderung unabhängig vom Zeitpunkt ihres Commits:** jede Datei unter den Archivpfaden, deren Name `kiki-simplification` enthält (Spezifikation, Plan, Reviews), sowie `.agentic/reviews/2026-12-14-kiki-simplicity-necessity-review.md` als ihre Belegbasis. Dateien, die erst nach dem Tag entstehen, sind nicht im Tag und bleiben ebenfalls erhalten. Die leeren Verzeichnisse `docs/migrations`, `docs/research`, `docs/tasks` und `.agentic/kiki/evals` verschwinden.
4. **Zielpfade erhalten.** `.gitkeep` in `docs/superpowers/specs/`, `docs/superpowers/plans/` und `.agentic/reviews/`.
5. **`docs/README.md`.** Rund 15 Zeilen: Zweck der beiden aktiven Verzeichnisse, Name und Inhalt des Archiv-Tags, Wiederherstellung mit `git show <tag>:<pfad>` oder `git restore --source=<tag> -- <pfad>`.

**Tag-Nachricht (Vorschlag):**
```
Archive: Kiki stand vor der Vereinfachung (2026-12-14)

Letzter vollständiger Stand von docs/superpowers/**, docs/migrations/**,
docs/research/**, docs/tasks/**, .agentic/reviews/** und
.agentic/kiki/evals/**.
Wiederherstellen: git show archive/pre-simplification-2026-12-14:<pfad>
oder git restore --source=archive/pre-simplification-2026-12-14 -- <pfad>
```

**Was bewusst in Kauf genommen wird.** Drei nicht abgeschlossene Aufgaben verweisen auf archivierte Dokumente: `design-system-prompts` (in_progress; Spezifikation, Plan und Abschlussreview), `v4-worktree-audit` (blocked; Entwurf und Evidence-Audit) und `reviewer-precision-eval` (deferred; Spezifikation, Plan und die Eval-Artefakte). Wer eine davon fortsetzt, stellt die bezeichneten Dokumente zuerst aus dem Tag wieder her. Der Eigentümer hat entschieden, alle drei mit zu archivieren.

### P1 — Historischen Permission-Katalog kompakt darstellen

**Änderung in `src/cli/permission-consolidation.ts`:** Das Literal `HISTORICAL_GENERATED_SEQUENCES` wird durch eine gruppierte Liste je Rolle ersetzt (Variante 3). Eine kleine Hilfsfunktion expandiert `'<action>|<effect>'`-Gruppen zu `PermissionRule[]`. `LAST_V3_TERRITORIES` bleibt als getrenntes Literal mit eigener Provenienz erhalten; seine Tupel fließen zur Ladezeit in dieselbe Rollen-Menge ein. `classifyPermissionSources` baut die bekannte Menge aus dieser Rollen-Menge und der frischen Baseline. `splitSecretTail` und `stableCustoms` bleiben unverändert.

**Vorgaben:**
- Die Mitgliedschaft je Rolle muss für jede Rolle exakt der Vereinigung aller früheren Sequenzen entsprechen. Gleiche Mengen (Brainstormer und Planner) dürfen aus einer gemeinsamen Literale stammen.
- Die exportierte Form muss Tests ermöglichen, die Mitgliedschaft in beide Richtungen gegen die Fixture zu prüfen. Reihenfolge und Gruppierung sind keine Produktdaten mehr.
- Das kompakte Literal wird einmalig aus der Fixture erzeugt; ein Generator-Skript bleibt nicht im Repository, weil der Katalog eingefrorene Historie ist und die Pin-Tests die Korrektheit dauerhaft sichern.

**Tests:** Die vier genannten Testdateien beziehen ihre Sequenzformen künftig aus `tests/fixtures/kiki-permission-history.json` und der 77c627f-Baseline. Der bisherige Pin-Test (`pins the production historical catalog to the tracked fixture`) wird durch eine beidseitige Mengenprüfung ersetzt: Jedes Tupel der Fixture-Sequenzen und der Baseline ist für seine Rolle bekannt, und jedes bekannte Tupel einer Rolle stammt aus diesen Quellen.

**Erwartete Reduktion:** Die Datei schrumpft von 7.010 auf etwa 250–350 Zeilen.

### P2 — Release-Werkzeug nach `tools/release/`

**Umzug:** Die fünf Release-Module und `commands/release.ts` werden mit unveränderten relativen Importen nach `tools/release/src/` verschoben; `commands/release.ts` bleibt im Unterordner `commands/`. Ein neuer Einstieg `tools/release/src/cli.ts` (rund 15 Zeilen) übergibt die Argumente an `release()` und übernimmt die Fehlerbehandlung aus `src/cli/index.ts`. Die elf Testdateien und `release-fixture.ts` ziehen nach `tools/release/tests/`; Pfade, die Testquelltexte lesen, werden angepasst. Der Usage-Text nennt den neuen Aufruf.

**Aufruf:** `npm run release -- [--apply] [--bump auto|major|minor|patch] [--since <ref>] [--security-exception <reason>]`. Das Skript baut das Werkzeug und führt es aus.

**Kern:** `src/cli/index.ts` verliert Import, `case 'release'` und die Usage-Zeile. Der README-Abschnitt «Release validation» (Zeilen 880–963) wird Grundlage von `tools/release/README.md`.

### P4 — README und `package.json`

**README (Ziel 350–500 Zeilen, Englisch):**

| Heutiger Abschnitt (Zeilen) | Behandlung |
|---|---|
| Einleitung und Zielgruppe (1–22) | Behalten; Version und Stand aktuell und undatiert |
| Statusprotokoll (23–28) | Entfernen; bleibt in `CHANGELOG.md`, Reviews und im Archiv-Tag |
| Requirements (34–54) | Behalten, ohne datierte Verifikationsstände |
| Installation and updates, Bundled GUI design skill (55–203) | Behalten, gestrafft |
| Using Kiki, Project setup, Models and permissions (204–341) | Behalten |
| Security boundaries and approvals (342–548) | Auf eine Übersicht von etwa 40–50 Zeilen zurückführen, mit Verweis auf die erzeugte Workflow-Datei und die Agenten-Prompts als normative Quelle |
| Loop controls and review governance (549–784) | Dasselbe: Übersicht statt Kopie |
| Reset (785–798) | Behalten |
| Diagnostics (799–824) | Behalten ohne die `stats`-Zeile; zwei Sätze zur Rotation des Health-Logs (Grenze, Standardwert, Name der rotierten Datei) |
| Usage diagnostics (825–879) | Nach `tools/diagnostics/README.md`; in der README bleibt ein kurzer Verweis |
| Release validation (880–963) | Nach `tools/release/README.md`; in «Development» bleibt ein kurzer Verweis |
| Agents, Plugin (964–1008) | Behalten; beim Health-Log (Zeile 992) die Rotation nennen |
| Development (1009–1052) | Behalten, ohne datierte Task-Snapshots und ohne Eval-Verweis; dazu Hinweise auf den Archiv-Tag und auf `npm run build` nach Pull oder Merge |

Die Übersichten nennen, was Nutzer wissen müssen (vorhandene Freigaben, Zweck von `/tmp/opencode/**`, Bedeutung von `PERMISSION_BLOCKED`, Ablage der Reports), ohne Regeltext zu kopieren. Datierter Text wird nicht in die `CHANGELOG.md` übertragen; er liegt dort und im Git-Verlauf bereits vor.

**`package.json`:** Beschreibung und Keywords beschreiben den heutigen Stand. Vorschlag des Brainstormers: «OpenCode 2 agent orchestration: native agents, structured workflow, role permissions and a /kiki model menu»; Keywords `opencode`, `agent`, `orchestration`, `workflow` (ohne `ai` und `routing`).

### P5 — `dist/` nicht mehr versionieren

- `dist/` wird in `.gitignore` eingetragen und mit `git rm -r --cached dist` aus der Indexierung genommen; die Dateien bleiben auf der Platte. Dasselbe gilt für die Build-Ausgaben unter `tools/`.
- `package.json` erhält `"pretest": "npm run build"` und `"prepack": "npm run build"`. `files: ["dist/"]` bleibt. Das Test-Gate des Release-Werkzeugs ruft `npm test` auf und baut dadurch im Kandidaten ein zweites Mal; das ist zulässig und wird nicht umgangen.
- Der Package-Test (`tests/integration/oc2-package.test.ts`) bleibt bei `npm pack --ignore-scripts` und findet den Build vor, weil `npm test` ihn zuvor erzeugt hat.
- **Release-Werkzeug:** `--apply` schreibt weiterhin die vier Freigabedateien mit Snapshot und Wiederherstellung. Das Kopieren, die Kollisionsprüfung und die Sicherung von `dist/` entfallen. Stattdessen baut `--apply` `dist/` im Checkout neu und prüft, dass `dist/cli/config.js` die neue `KIKI_VERSION` enthält. Schlägt der Build fehl oder fehlt die neue Version, wird das als Fehlschlag gemeldet; die Freigabedateien bleiben geschrieben, weil `dist/` aus ihnen reproduzierbar ist.
- **Prüfung des Fehlerpfads:** Die Tests des Werkzeugs decken zwei Fälle ab: (a) der Build nach dem Schreiben schlägt fehl; (b) der Build läuft durch, aber `dist/cli/config.js` enthält die neue `KIKI_VERSION` nicht. In beiden Fällen bricht `--apply` mit einer Meldung ab, die den Grund nennt, die vier Freigabedateien behalten den neuen Inhalt, und der Rückgabewert ist kein Erfolg.

### P6 — tote Artefakte und lokale Altlasten

- Löschen: `scripts/update-agents.sh` und `.opencode/docs/agentic-workflow.md`. Das Verzeichnis `.opencode/` behält seine `.gitignore`.
- **Suchumfang der Abnahme.** Ob die gelöschten Dateien noch irgendwo benutzt werden, wird nur in aktiven Quellen, Konfigurationen und der Dokumentation geprüft: `src/`, `tests/`, `tools/`, `package.json`, `README.md`, `CHANGELOG.md`, `eslint.config.mjs` und `.gitignore`. Ausgenommen sind die bewusst erhaltenen Artefakte dieser Änderung (Spezifikation, Plan, Reviews) und das unveränderte Aufgabenregister `.agentic/kiki/TASK_REGISTRY.json`; sie dürfen die alten Namen als Beleg weiter enthalten. Die Liste der aktiven Pfade darf der Plan erweitern, die Ausnahmen nicht.
- Lokal löschen: die unversionierte Root-Datei `opencode.jsonc` und die ignorierte `.agentic/kiki/migration.json`. Beide Schritte werden im Haupt-Checkout ausgeführt, weil diese Dateien in Task-Worktrees nicht vorhanden sind.
- **`.gitignore` nach der Änderung.** Die Zeile `.agentic/kiki/migration.json` entfällt, weil kein Code diese Datei schreibt. Die Zeile für `run_ledger.jsonl` bleibt, weil das optionale Plugin sie weiter schreibt. Neu hinzu kommen `dist/` (P5) und `.agentic/kiki/health_log.1.jsonl` (P8).

### P7 — optionale Diagnostik als eigenes Plugin unter `tools/diagnostics/`

**Umzug nach `tools/diagnostics/src/`:** `ledger.ts`, `usage-diagnostics.ts`, `stats.ts` sowie die Erzeugung des Dispatch-Datensatzes aus `routing-logger.ts`. Dazu kommen eine Plugin-Datei `index.ts` (`Plugin.define` mit der Kennung `kiki-diagnostics`), ein eigener `execute.before`-Hook und der unten beschriebene Konfigurationsleser.

**Kein Kern-Import zur Laufzeit.** Das Plugin importiert zur Laufzeit nur Node-Module und `@opencode/plugin`. Zwei bisherige Kern-Importe werden ersetzt:
- *Typen.* `usage-diagnostics.ts` und `ledger.ts` brauchen `OpenCodeEvent` und `TokenCounters`. Das Plugin leitet `OpenCodeEvent` auf dieselbe Art wie der Kern aus dem SDK-Typ ab (`import type { Plugin } from '@opencode/plugin'`) und definiert `TokenCounters` einmal selbst, mit denselben fünf Feldern; beide Module nutzen diese eine Definition.
- *Projektkonfiguration.* `stats.ts` und das Plugin brauchen drei Werte: `diagnostics.enabled`, `health.logPath` und `paths.taskRegistry`. Ein kleines Modul `project-config.ts` im Plugin liest `<Projekt>/.agentic/kiki/config.json` selbst und liefert `{ diagnosticsEnabled, healthLogPath, taskRegistryPath }`. Fehlt die Datei, ist sie unlesbar oder fehlerhaft, gelten die Standardwerte. `diagnosticsEnabled` ist nur bei ausdrücklich `true` wahr. Pfade werden nur als nicht leere Zeichenketten übernommen. Die Standardwerte lauten `false`, `.agentic/kiki/health_log.jsonl` und `.agentic/kiki/TASK_REGISTRY.json`; sie stimmen mit `DEFAULT_HEALTH.logPath` und `DEFAULT_PATHS.taskRegistry` des Kerns überein. Das Plugin führt sie als eigene Konstanten; ein Vertragstest gleicht sie mit dem Kern ab (siehe «Verbindungen» unten).

**Tests.**
- `ledger.test.ts`, `stats.test.ts`, `usage-diagnostics.test.ts` und `oc2-diagnostics.test.ts` ziehen nach `tools/diagnostics/tests/`.
- `tests/cli/config-diagnostics.test.ts` wird nicht als Ganzes verschoben, weil seine Fälle teils Kernverhalten prüfen, das entfällt, und teils Verhalten, das bleibt:
  - Die Fälle zum Kern-Sanitizer (Zeilen 15–37), zu `DEFAULT_CONFIG.diagnostics` (57) und zum Laden des Feldes (63 mit Diagnostik-Bezug, 68, 73) verlieren ihren Gegenstand. Für das Plugin entstehen entsprechende Fälle am eigenen Leser: ohne Datei, ausdrücklich `true`, ungültige Werte jeder Art.
  - Der Fall «keeps existing path and health handling» (81) bleibt im Kern ohne die Diagnostik-Zeile und mit einer zusätzlichen Aussage: Ein vorhandener `diagnostics`-Eintrag stört das Laden der Pfade und Health-Einstellungen nicht und wird vom Kern nicht ausgewertet.
  - Der Fall zum Gerüstbau (95) bleibt im Kern und kehrt die Aussage um: Die vom Assistenten erzeugte Konfiguration enthält keinen `diagnostics`-Eintrag, die Health-Standardwerte stimmen, und es wird keine Diagnostik-Frage gestellt.
  - Der Fall zum Nicht-Überschreiben einer vorhandenen Konfiguration (125) bleibt unverändert im Kern. Er sichert, dass ein vorhandener `diagnostics`-Eintrag bei `kiki init` erhalten bleibt.

**Verbindungen vom Plugin zum Kern.** Zur Laufzeit besteht keine. In Tests bestehen fünf, alle nur lesend:
1. `tests/helpers/oc2-fixture` (für den optionalen Test gegen ein echtes OpenCode-Binärprogramm),
2. `tests/integration/fixtures/oc2-provider` (von elf Integrationstests genutzt, bleibt im Kern),
3. der Orchestrator-Prompt des Kerns (Quelltext oder Generator) für die Prüfungen der Prompt-Beispiele und der Namen,
4. die Kern-Standardwerte `DEFAULT_HEALTH.logPath` und `DEFAULT_PATHS.taskRegistry` für den Vertragstest des Konfigurationslesers,
5. der Health-Log-Schreiber des Kerns für den Vertragstest der Rotation (P8, Test 6).

**Kern ohne Diagnostik:**
- `src/server/index.ts` verliert den Diagnostik-Leser, Collector, Ledger-Schreiber und die zugehörigen Stop- und Ereignispfade. Watchdog-Auswertung und Routing-Log bleiben unverändert.
- `src/server/routing-logger.ts` verliert `onDispatch`, `dispatchRecord`, `boundedDeclaredModel` und die Ledger-Importe. Der Routing-Log-Eintrag bleibt `{ timestamp, agent, model }`.
- `src/cli/index.ts` verliert `stats`. `KikiConfig` verliert das Feld `diagnostics` samt Standard, Bereinigung und Gerüst in `kiki init`. Bestehende Projektkonfigurationen werden nicht neu geschrieben; ein vorhandener `diagnostics`-Eintrag bleibt erhalten und wird vom Plugin gelesen.
- In `tests/plugin/routing-logger.test.ts` und `tests/plugin/server-lifecycle.test.ts` wandern die Fälle zu `onDispatch` und Ledger in die Plugin-Tests. Die Fälle zu Routing-Log, Watchdog und Lebenszyklus ohne Diagnostik bleiben im Kern.

**Die zwei Regeln im Orchestrator-Prompt: nur bei eingeschalteter Diagnostik.** Die Regeln bleiben inhaltlich wie bisher und stehen weiter im Abschnitt «Dispatch Labels and Requested Comparisons» (`src/cli/config.ts:503–509`). Sie erhalten die Bedingung «nur wenn das Projekt die Diagnostik eingeschaltet hat», und ein neuer erster Punkt dieses Abschnitts sagt, was das heißt: Die Projektkonfiguration setzt `diagnostics.enabled` auf `true`. Der Orchestrator liest dafür eine Datei und führt keinen Befehl aus; seine Rollenregel («COORDINATION-ONLY», `src/cli/config.ts:486–489`) bleibt unverändert. Der Kern hängt an keiner Stelle vom Plugin ab; die Verbindung sind drei Namen im Prompttext (`diagnostics.enabled`, `createLedgerWriter`, `kiki-diagnostics`), die ein Vertragstest im Plugin festhält.

*Vorgeschlagener Wortlaut (Englisch, wie die Prompts):*
```
- **Diagnostics plugin gate:** The label and ledger rules in this section apply
  only when the current project has opted in to the optional diagnostics
  plugin, meaning its `.agentic/kiki/config.json` sets `diagnostics.enabled`
  to `true`. Read that setting before the first dispatch of a session and keep
  the result for the session. Without the opt-in, dispatch descriptions carry
  no label prefix and no comparison marker is written.
- Only when the project has opted in to the diagnostics plugin, prefix every
  dispatch description with `[task:<taskId> <kind>]`, … (Rest der Regel
  unverändert, einschließlich der Beispiele) …
- **Ledger:** Only when the project has opted in to the diagnostics plugin and
  writing the ledger is permitted, the preparation builder appends one
  metadata-only comparison marker using the plugin's `createLedgerWriter`. The
  builder locates the built plugin directory with `opencode plugin list` (entry
  `kiki-diagnostics`): … (Rest der Regel unverändert) … When the project has
  not opted in, no marker is written; never copy prompts, diffs or source.
```

Der einzige Befehl in diesem Wortlaut, `opencode plugin list`, steht in der Regel für den Vorbereitungs-Builder. Builder dürfen Befehle ausführen; der Orchestrator führt keinen aus.

**Was «eingeschaltet» heißt und was es nicht abdeckt.** Aus Sicht des Orchestrators ist die Diagnostik eingeschaltet, wenn das Projekt sich dafür entschieden hat. Das Plugin zeichnet zusätzlich voraus, dass es registriert ist. Steht der Schlüssel auf `true`, ohne dass das Plugin registriert ist, tragen die Beschreibungen ein Label, das niemand aufzeichnet; ein Verlust an Funktion ist das nicht, nur ein kürzerer Beschreibungstext. Die README des Plugins sagt, den Schlüssel zu entfernen, wer das Plugin nicht registriert.

**Tests zu den Regeln.** In `tests/cli/update.test.ts` und `tests/cli/loop-controls.test.ts` bleiben die Prüfungen des Prompt-Texts (Label-Beispiele, `createLedgerWriter`, 3–5-Wörter-Regel) und kommen vier Aussagen hinzu: Der Gate-Satz ist vorhanden; er enthält keinen Befehl; beide Regeln beginnen mit der Bedingung; kein anderer Rollen-Prompt enthält die Regeln. Die Prüfung, dass die Prompt-Beispiele vom Parser gelesen werden, wandert in die Plugin-Tests. Dort wird zusätzlich festgehalten, dass die Kennung des Plugins und der gelesene Konfigurationsschlüssel mit den Namen im Orchestrator-Prompt übereinstimmen.

**Folge für bestehende Installationen.** Der erzeugte Orchestrator-Prompt unterscheidet sich nach dieser Änderung von installierten Fassungen. `kiki update` zeigt beim nächsten Aktualisieren den Unterschied und fragt wie gewohnt, ob er übernommen werden soll.

**Opt-in unverändert:** Das Plugin liest `{"diagnostics":{"enabled":true}}` aus der Projektkonfiguration `.agentic/kiki/config.json`. Ohne Opt-in schreibt es nichts und legt keine Datei an.

**Registrierung:** manuell als absoluter Paketpfad in der globalen OpenCode-`plugins`-Liste, analog zum Kern-Plugin. `tools/diagnostics/package.json` enthält `name`, `private`, `type: module` und `exports: {"./server": "./dist/index.js"}`. `kiki install`, `update`, `reset` und `doctor` verwalten diesen Eintrag nicht; er wird von `isKikiPluginEntry` nicht als Kiki-Registrierung erkannt (`src/cli/oc2-registration.ts:40–52`). In `opencode plugin list` erscheint das Plugin mit der Kennung `kiki-diagnostics`; die Spalte SOURCE nennt den Paketpfad. Registrierung und Build prüft, wer das Plugin einrichtet, einmalig mit diesem Befehl und einem Opt-in-Lauf.

**`kiki stats`** wird `npm run stats -- [path]`. Die Zusammenfassung liest das Health-Log ab P8 in zwei Teilen (siehe dort).

**Grenze:** Das Plugin ist repo-lokal. In anderen Projekten ist sein Code nur über den absoluten Pfad erreichbar; das ist die Folge der gewählten Form und wird in seiner README gesagt.

### P8 — Health-Log begrenzen

**Konfiguration.** `health` erhält das Feld `logMaxBytes`: eine positive ganze Zahl, Standard `5242880` (5 MiB). `sanitizeHealth` übernimmt es wie die anderen Zahlenfelder nur als positive ganze Zahl; alles andere fällt auf den Standard zurück. Die anderen Health-Felder bleiben unverändert.

**Schreiber.** `createHealthWriter` (`src/server/index.ts:86–103`) handelt bei jedem Schreiben im bestehenden Fehlergrenzen-Block in drei Schritten:
1. Das Verzeichnis der Logdatei anlegen, wie bisher.
2. **Prüfung vor dem Anhängen.** Ist die Datei eine reguläre Datei und würde sie durch die neue Zeile größer als `logMaxBytes` werden (aktuelle Größe plus Länge der neuen Zeile größer als `logMaxBytes`), wird sie in den rotierten Pfad umbenannt; eine dort vorhandene ältere Kopie wird ersetzt.
3. Die Zeile vollständig anhängen, wie bisher. Eine Zeile wird nie gekürzt oder verworfen.

Der rotierte Pfad entsteht aus `health.logPath`, indem `.1` vor die Erweiterung eingefügt wird: `health_log.jsonl` wird zu `health_log.1.jsonl`, `custom/health.jsonl` zu `custom/health.1.jsonl`; ohne Erweiterung wird `.1` angehängt. Ist der Pfad keine reguläre Datei (zum Beispiel ein Symlink), wird nicht rotiert, sondern nur angehängt. Ein Fehler beim Prüfen oder Umbenennen verhindert das Anhängen nicht und erreicht den Watchdog nicht.

**Ignore-Regel.** `.gitignore` erhält die Zeile `.agentic/kiki/health_log.1.jsonl`, damit die rotierte Datei den Arbeitsbaum nicht unsauber macht; sonst bricht `release --apply` an ihr ab (`src/cli/commands/release.ts:583–587`). Ein Projekt mit eigenem `health.logPath` trägt die Ignore-Regel für seine rotierte Datei selbst; die README sagt das.

**Begrenzung und Grenzen.**
- Der Logverlauf besteht aus der aktiven Datei und höchstens einer rotierten Kopie. Weil vor dem Anhängen geprüft wird, wächst keine der beiden Dateien durch das Schreiben einer Sitzung über `logMaxBytes` hinaus, solange jeder Datensatz höchstens so groß ist wie die Grenze. Nach der ersten Rotation ist der Platzbedarf dann auf höchstens das Doppelte von `logMaxBytes` begrenzt; genau das Doppelte ist erlaubt. Eine Zeile, die die aktive Datei genau auf `logMaxBytes` bringt, wird noch angehängt, weil die Prüfung nur bei einem Überschreiten rotiert.
- **Ausnahme für einen einzelnen Datensatz.** Ist ein Datensatz selbst größer als `logMaxBytes`, wird er trotzdem vollständig in eine frische aktive Datei geschrieben und darf die Grenze überschreiten. Beim nächsten Schreiben wird diese Datei rotiert; jede der beiden Dateien enthält dann höchstens diesen einen Datensatz.
- **Einmalige Ausnahme für eine Altdatei.** Ist eine bestehende Datei bereits größer als `logMaxBytes`, wird sie beim ersten Schreiben nach der Umstellung rotiert; es ist keine Migration nötig. Bis zu ihrer Ersetzung bei der nächsten Rotation ist die rotierte Kopie größer als `logMaxBytes`, und der Gesamtbedarf liegt bei der Größe der Altdatei plus höchstens `logMaxBytes`. Dieser anfängliche Zustand über der Grenze ist ausdrücklich zulässig; ein weiteres Wachstum entsteht dadurch nicht. Im vorliegenden Checkout sind das die aktuellen 17,7 MB als rotierte Kopie.
- Mehrere Sitzungen schreiben in dieselbe Datei. Rotieren zwei davon im selben Augenblick, kann die ältere Kopie früher ersetzt werden. Schreibt eine andere Sitzung zwischen Prüfung und Anhängen, kann die aktive Datei zusätzlich um deren Zeilen über die Grenze wachsen. Beides betrifft nur Diagnosedaten und wird bewusst in Kauf genommen.

**Leser.** Die Zusammenfassung `stats` (nach P7 im Diagnostik-Plugin) leitet den rotierten Pfad mit derselben Regel aus dem gelesenen `health.logPath` ab und liest beide Dateien, zuerst die rotierte Kopie, dann die aktive Datei. So bleibt die Zählung der Vorfälle über eine Rotationsgrenze vollständig. Sind beide vorhanden, werden beide gelesen. Fehlt die aktive Datei, gibt es aber eine rotierte Kopie, liest `stats` nur die Kopie und kennzeichnet die Ausgabe als «nur rotierte Kopie». Fehlen beide, lautet der Status wie bisher «fehlend»; ist eine vorhandene Datei unlesbar, «unlesbar». Die Ausgabe nennt die gelesenen Dateien.

**Tests.** `createHealthWriter` wird dafür als kleine exportierte Funktion direkt prüfbar:
1. Würde die neue Zeile die aktive Datei über `logMaxBytes` wachsen lassen, wird vor dem Anhängen rotiert: Die rotierte Kopie enthält den bisherigen Inhalt, und die neue Zeile eröffnet die aktive Datei. Eine Datei von genau `logMaxBytes` Byte wird bei der nächsten Zeile rotiert. Geprüft wird auch mit einer Grenze, die kein Vielfaches der Zeilenlänge ist.
2. Ein einzelner Datensatz, der selbst größer als `logMaxBytes` ist, wird vollständig geschrieben und nicht gekürzt; beim nächsten Schreiben wird rotiert. Bei `logMaxBytes = 1` enthält jede der beiden Dateien genau einen vollständigen Datensatz, und keine Zeile geht verloren.
3. Bei der zweiten Rotation wird die ältere Kopie ersetzt.
4. Ein Symlink als Logdatei wird nicht rotiert; die Zeilen landen weiter im Ziel.
5. Schlägt das Umbenennen fehl, wird die Zeile trotzdem geschrieben und kein Fehler nach außen getragen.
6. `sanitizeHealth`: gültige Werte werden übernommen; `0`, negative, nicht ganze oder nicht numerische Werte fallen auf den Standard zurück.
7. Vertragstest im Plugin: Erzeugt wird die Rotation mit dem Schreiber des Kerns, gelesen mit der Zusammenfassung des Plugins. Er hält zugleich die Vereinbarung über den Namen der rotierten Datei fest und deckt den Fall beider vorhandener Dateien ab.
8. Im Plugin: Nur die rotierte Kopie vorhanden; nur die aktive Datei vorhanden; keine von beiden.
9. `.gitignore` enthält die Zeile für den rotierten Standardpfad.

Dabei werden `tests/cli/config-health.test.ts:46–56` und die Bereinigungsfälle in `tests/plugin/server-lifecycle.test.ts` um das neue Feld ergänzt.

## 7. Gemeinsame Konvention für `tools/`

```
tools/
  release/      src/  tests/  tsconfig.json  vitest.config.ts  README.md
  diagnostics/  src/  tests/  tsconfig.json  vitest.config.ts  README.md  package.json
```

- Jede `tsconfig.json` erweitert die Root-Konfiguration (`extends`) und überschreibt `compilerOptions.rootDir` (`./src`), `compilerOptions.outDir` (`./dist`), `include` (`["src/**/*"]`) und `exclude` (`["node_modules", "dist", "tests"]`). Das Überschreiben von `include` ist nötig: Geerbte Einträge würden relativ zur Root-Datei aufgelöst und ließen den Build die Kernquellen kompilieren. Build-Ausgaben werden nie versioniert.
- Jede `vitest.config.ts` beschränkt Tests auf das eigene `tests/`.
- Root-Skripte: `release` (baut das Werkzeug und führt es aus), `build:diagnostics`, `stats` (führt den gebauten Befehl aus), `test:release`, `test:diagnostics`.
- **Lint.** `npm run lint` wird zu `eslint "src/**/*.ts" "tools/*/src/**/*.ts"`; `eslint.config.mjs` erhält dieselben zwei Muster an beiden Stellen, an denen heute `files: ['src/**/*.ts']` steht. Tests werden weiterhin nicht gelintet, auch die der Tools nicht; damit gilt für beide Bereiche dieselbe Regel. `tests/cli/lint-config.test.ts:42–63` wird an den neuen Skripttext und die neue `files`-Liste angepasst; die Aussage, dass `tests/` nicht im Skript steht, bleibt bestehen. Das Lint-Gate des Release-Werkzeugs prüft weiter nur `src/**/*.ts`, den veröffentlichten Quelltext.
- `npm test` bleibt der Testlauf des Kerns. Die Tests der beiden Tools laufen getrennt. Das ist eine Entscheidung des Brainstormers: Der Produkttestlauf wird schneller, und die Release-Tests mit echten Builds belasten ihn nicht mehr. Der Preis ist, dass ein Werkzeug durch eine Layout-Änderung still brechen kann; ihre READMEs nennen deshalb den Testlauf als verbindlichen Schritt nach jeder Änderung am Werkzeug, an den Abhängigkeiten oder am Aufbau des Repositorys.
- Werkzeuge nutzen die Root-`node_modules` (`typescript`, `vitest`, `eslint`, `@opencode/plugin`, `jsonc-parser`). Eine eigene Sperrdatei oder Workspaces werden nicht eingeführt.

## 8. Reihenfolge und Abhängigkeiten

1. **P0 Archiv** zuerst. Der Tag muss auf dem letzten Stand vor jeder Bereinigung liegen.
2. **P1** unabhängig; es berührt nur eine Quelldatei und vier Testdateien.
3. **P2** und **P7** unabhängig voneinander. Die gemeinsamen Werkzeugkonventionen werden mit dem ersten der beiden eingeführt.
4. **P8** nach P7, weil die Leseseite in der verschobenen `stats`-Zusammenfassung liegt.
5. **P5** nach P2, damit die Anpassung des Release-Werkzeugs einmal in seinem neuen Zuhause erfolgt, und nach den übrigen Code-Änderungen.
6. **P4** zuletzt, damit die README den endgültigen Aufbau beschreibt.
7. **P6** zu jedem Zeitpunkt; die Löschung der lokalen Dateien ist nicht an einen Commit gebunden.

Die Pakete sind getrennt planbar und überprüfbar. Bis P4 enthalten Zwischenstände tote README-Links auf archivierte Dokumente; das ist innerhalb einer Integration akzeptabel.

## 9. Akzeptanzkriterien

**Gesamt**
1. `npm ci`, `npm run build`, `npm test` und `npm run lint` sind im Kern grün; `npm run test:release`, `npm run test:diagnostics` und `npm run lint` decken die Tools.
2. Die erzeugten Agenten-Vorlagen, Rechte-Arrays, globalen Rechte und Geheim-Richtlinien (`generateAllTemplates`, `generateAgentPermissions`, `generateGlobalPermissions`, `generateSecretPolicies` auf `DEFAULT_CONFIG`) sind vor und nach der Änderung byte-identisch (SHA-256-Vergleich) — mit einer Ausnahme: Der Orchestrator-Prompt ändert sich nur im Abschnitt «Dispatch Labels and Requested Comparisons» durch den Gate-Satz und die zwei Bedingungen. Seine Rollenregel ist unverändert. Der Unterschied wird als Diff belegt.
3. Die Klassifikation ist für alle Fixture-Sequenzen, die 77c627f-Baseline und die frische Baseline je Rolle identisch (Prüfsummen der `entries`-Arten und `customs` vor und nach P1).
4. Ein `npm pack`-Tarball enthält nur `dist/**` und die Standarddateien; weder `tools/` noch Release- oder Diagnostikmodule.
5. `git status` zeigt nach einem Build und nach einer Rotation des Standard-Logs kein `dist`-Rauschen und keine unversionierte Logdatei.
6. Die globale Installation arbeitet weiter: `node dist/cli/index.js doctor` im Haupt-Checkout läuft nach einem Build.

**P0:** Der Tag existiert lokal und enthält alle vor der Bereinigung versionierten Dateien der Archivpfade, einschließlich aller Dateien, die zum Zeitpunkt des Snapshot-Commits unter den Archivpfaden unversioniert waren. Die drei Zielverzeichnisse existieren in einem Klon. `docs/README.md` nennt Tag und Wiederherstellung. Spezifikation, Plan und Reviews dieser Änderung sowie die Review-Datei `2026-12-14-kiki-simplicity-necessity-review.md` sind noch im Arbeitsbaum.

**P1:** Die Datei ist auf etwa 250–350 Zeilen geschrumpft. Der beidseitige Mengen-Pin gegen die Fixture ist grün.

**P2:** `git grep` nach `release-policy|release-candidate|release-gates|release-apply|commands/release` liefert in `src/` und `tests/` keine Treffer. `npm run release` validiert einen Kandidaten. Ein Probelauf ohne `--apply` und ein `--apply` auf einer Übungskopie des Checkouts sind belegt.

**P4:** Die README hat 350–500 Zeilen, keine veralteten Versions- und Routing-Aussagen und nur auflösbare Links. Die Befehlsreferenz nennt nur vorhandene Befehle.

**P5:** `git ls-files dist` ist leer. Ein frischer Klon wird mit `npm ci`, `npm test` und `npm pack` lauffähig, ohne dass ein Build von Hand nötig ist. Nach erfolgreichem `--apply` enthält `dist/cli/config.js` die neue `KIKI_VERSION`. Die zwei Fehlerfälle aus P5 (Build schlägt fehl; neue Version fehlt) sind getestet: Meldung mit Grund, Freigabedateien behalten den neuen Inhalt, kein Erfolg.

**P6:** Der Suchlauf nach `update-agents` und `.opencode/docs/agentic-workflow` über die aktiven Pfade aus Abschnitt 6 (P6) ist leer. Die bewusst erhaltenen Artefakte dieser Änderung und das Aufgabenregister sind von der Suche ausgenommen. Die beiden lokalen Dateien existieren nicht mehr.

**P7:** `git grep -E "run_ledger|createLedgerWriter|parseDispatchLabels|usage-diagnostics" -- src` liefert genau einen Treffer: die Ledger-Regel in `src/cli/config.ts`. `diagnostics.enabled`, `createLedgerWriter` und `kiki-diagnostics` kommen im Kern nur in diesem Prompt-Abschnitt vor. Keine Import-Anweisung unter `tools/diagnostics/src/` zeigt in `src/` oder `dist/` des Kerns. Die Standardwerte des Plugin-Lesers stimmen mit `DEFAULT_HEALTH.logPath` und `DEFAULT_PATHS.taskRegistry` überein (Vertragstest). Ohne Opt-in entsteht kein Ledger. Mit Opt-in entstehen dieselben Datensätze wie zuvor. `kiki doctor` meldet zur Diagnostik-Registrierung weder Duplikat noch Konflikt. In den erzeugten Prompts beginnt jede der zwei Regeln mit der Bedingung, der Gate-Satz enthält keinen Befehl, und die anderen sieben Rollen-Prompts enthalten weder Label-Format noch `createLedgerWriter`.

**P8:** Würde eine neue Zeile die aktive Datei über `health.logMaxBytes` wachsen lassen, wird vor dem Anhängen rotiert. Der Logverlauf besteht aus der aktiven Datei und höchstens einer rotierten Kopie. Solange jeder Datensatz höchstens so groß ist wie die Grenze, ist danach keine der beiden Dateien größer als die Grenze, und der Platzbedarf liegt nach der ersten Rotation höchstens beim Doppelten der Grenze. Genau das Doppelte ist erlaubt und wird erreicht, wenn beide Dateien genau `logMaxBytes` groß sind. Zwei Überschreitungen sind ausdrücklich zulässig: (a) Ein einzelner Datensatz, der selbst größer ist als die Grenze, wird vollständig geschrieben; jede der beiden Dateien enthält dann höchstens diesen einen Datensatz. (b) Wird eine bereits übergroße Altdatei übernommen, liegt der Gesamtbedarf bis zu ihrer Ersetzung bei der nächsten Rotation über diesem Wert. Kein Datensatz wird gekürzt oder verworfen. `git check-ignore .agentic/kiki/health_log.1.jsonl` endet mit Status 0. Die Watchdog-Tests laufen unverändert weiter, einschließlich des Falls, dass ein fehlschlagendes Log die Auswertung nicht stört. Die neun unter P8 genannten Tests sind grün.

## 10. Risiken und betriebliche Folgen

- **Globales Kiki läuft aus dem Checkout.** Ein Merge von P5 in `main` löscht die versionierten `dist/`-Dateien im Haupt-Checkout. Bis zum nächsten `npm run build` starten weder der globale `kiki`-Befehl noch das Server-Plugin. Ab P5 ist deshalb nach jedem Merge oder Pull ein Build im Haupt-Checkout nötig und wird in der README gesagt. Ein Befehl wie `git clean -fdx` hat dieselbe Wirkung.
- **Unversionierte Dateien in den Archivpfaden.** Ohne den Snapshot-Commit vor dem Tag gingen sie dauerhaft verloren. Der Commit ist Bestandteil von P0 und braucht die übliche Freigabe.
- **Der Tag ist zunächst nur lokal.** Sein Push nach `origin` ist gesondert zu freigeben.
- **Offene Aufgaben mit archivierten Dokumenten.** Siehe Abschnitt 6, P0. Die Wiederherstellung ist ein Befehl, muss aber bekannt sein.
- **Ungenauer Katalog.** Ein Übertragungsfehler in P1 würde benutzerdefinierte Regeln als Generated behandeln oder umgekehrt. Die beidseitige Prüfung gegen die Fixture und der Prüfsummenvergleich fangen das ab.
- **Stiller Bruch eines Werkzeugs.** Da die Tool-Tests nicht in `npm test` laufen, merkt man einen Bruch erst bei der nächsten Verwendung. Der Probelauf des Release-Werkzeugs (`npm run release` ohne `--apply`) ist seine eigene Endprüfung.
- **Eingeschränkte Reichweite des Diagnostik-Plugins.** Als repo-lokales Plugin ist es nur aus einem Kiki-Checkout nutzbar.
- **Arbeitsbaum und `--apply`.** `--apply` verlangt einen sauberen Arbeitsbaum. Der Snapshot-Commit und P6 stellen ihn wieder her; die Ignore-Zeile aus P8 verhindert, dass die Rotation ihn erneut stört. Ein Projekt mit eigenem `health.logPath` muss die Ignore-Regel für seine rotierte Datei selbst tragen.
- **Zweite Kopie von Standardwerten.** Der Konfigurationsleser des Plugins trägt zwei Standardwerte und drei Feldnamen der Projektkonfiguration als eigene Kopie. Ändert der Kern sie, scheitert der Vertragstest, und beide Seiten werden gemeinsam angepasst.
- **Bedingte Prompt-Regeln.** Die Bedingung stützt sich darauf, dass der Orchestrator die Projektkonfiguration liest. Liest er nicht, schreibt er Labels ohne aufzeichnendes Plugin oder lässt sie bei eingeschalteter Diagnostik weg. Die Registrierung des Plugins prüft die Bedingung nicht; ein veralteter `diagnostics`-Eintrag führt zu Labels ohne Aufzeichnung. Beides kostet nur Beschreibungstext, keine Funktion.
- **Rotation bei mehreren Sitzungen.** Der seltene Fall, dass zwei Sitzungen gleichzeitig rotieren, kann eine ältere Logkopie früh ersetzen. Schreibt eine andere Sitzung zwischen Prüfung und Anhängen, kann die aktive Datei um deren Zeilen über die Grenze wachsen. Es gehen nur Diagnosedaten verloren, nie eine Zeile der aktiven Datei; kein Datensatz wird gekürzt.

## 11. Entscheidungen des Eigentümers (Stand 2026-12-15)

1. **Spezifikation:** «Freigabe mit Änderungen». Eingearbeitet: Health-Log-Rotation als Teil dieser Änderung (P8), die nicht blockierenden Hinweise beider Spec-Reviews, die Änderung an den Prompt-Regeln (P7). «Weitere Änderungen: keine».
2. **Offene Aufgaben:** «Alle mit archivieren (Entwurf)». Die Dokumente aller drei nicht abgeschlossenen Aufgaben mit Archivbezug (`design-system-prompts`, `v4-worktree-audit`, `reviewer-precision-eval`) werden archiviert.
3. **Snapshot-Commit:** «Ja, Snapshot-Commit (Entwurf)». Die 19 bisher unversionierten Dateien und diese Spezifikation werden vor dem Archiv-Tag versioniert; die seitdem hinzugekommenen Review-Dateien kommen hinzu.
4. **Prompt-Regeln:** «Prompt-Regel anpassen», und zwar «wie bisher aber erst aktiv, wenn plugin aktiv». Umgesetzt durch die Bedingung in P7.
5. **Versionseinordnung:** «Anders einordnen», und zwar «minor +1»: Aus 4.1.0 wird 4.2.0. Folge für die spätere Freigabe: Das Release-Werkzeug leitet die Version aus den Commits ab; ein `!` im Betreff oder ein Breaking-Footer ergäbe eine Hauptversion. Der Freigabe-Commit wird deshalb ohne eine solche Markierung formuliert oder die Freigabe erfolgt mit `--bump minor`.
6. **Nach dem Review der Runde 2:** «Entwurf nachbessern lassen (Empfohlen)». Die drei blockierenden Punkte sind mit den in Abschnitt 5 genannten Varianten aufgelöst.
7. **Nach dem Review der Runde 3 (PASS_WITH_NOTES):** Der Eigentümer verlangte, dass die anfängliche Überschreitung bei der Übernahme der 17,7 MB großen Altdatei ausdrücklich als Ausnahme benannt wird («noch anpassen, dass initial explizit eine ausnahme OK ist»), und gab die Spezifikation unter dieser Bedingung frei («wenn das ergänzt ist ist die spec freigegeben»). Die Bedingung ist erfüllt.
8. **P8-Grenze (2026-12-15, nach dem Architektenreview des Plans):** «Prüfung mit nächster Zeile + Ein-Datensatz-Ausnahme (Empfohlen)». Vor dem Anhängen wird geprüft, ob die aktive Datei plus neue Zeile die Grenze überschreiten würde, und dann rotiert. Ein einzelner Datensatz, der selbst größer als `logMaxBytes` ist, darf die Grenze ausdrücklich überschreiten. Die Aussage zum Doppelten der Grenze ist entsprechend qualifiziert (Abschnitte 3, 4, 5, 6 und 9); die Ausnahme für die Altdatei bleibt bestehen. Ergänzung am 2026-12-15 («"Exakt das doppelte Erlaubt" bitte.»): Die Schranke schließt genau das Doppelte von `logMaxBytes` ein. Die Formulierungen in den Abschnitten 5, 6 und 9 lauten deshalb «höchstens das Doppelte».
9. **P6-Suchumfang (2026-12-15, nach dem Architektenreview des Plans):** «Auf aktive Quellen begrenzen (Empfohlen)». Die Abnahme prüft, dass in aktiven Quellen, Konfigurationen und der Dokumentation keine lebenden Verweise mehr existieren (Abschnitt 6, P6). Die bewusst erhaltenen Artefakte dieser Änderung und das Aufgabenregister sind ausgenommen.

Offen bleibt allein die Freigabe des Tag-Pushs nach `origin`, sobald der Tag existiert.

## 12. Beleggrenzen

- Es wurden keine Tests, kein Build, kein Lint, kein `npm pack` und keine Live-Installation ausgeführt. Alle Zahlen stammen aus Datei- und Textmessungen am 2026-12-14 sowie aus einem Leseskript gegen den vorhandenen Build.
- Die OpenCode-Plugin-Auflösung ist aus `host.js` der installierten SDK-Version belegt, nicht durch einen Live-Lauf mit dem neuen Plugin. `opencode plugin list` zeigt die funktionierende Registrierung des Kerns, nicht aber die Auflösung eines neuen Paketverzeichnisses.
- Nicht geprüft ist, wie ein echter Orchestrator die geänderte Bedingung ausführt: ob er die Projektkonfiguration vor dem ersten Dispatch liest und das Ergebnis für die Sitzung behält. Die Rollenregel des Prompts ist aus ihrem Wortlaut belegt.
- Die Verweis-Suche für die beiden toten Dateien ist leer (`git grep` über `src/`, `tests/`, `package.json`, `README.md`, `CHANGELOG.md`, `eslint.config.mjs`, `.gitignore`, `.npmignore`, `tsconfig.json` und `vitest.config.ts`; `tools/` existiert noch nicht). Ob externe Nutzer `scripts/update-agents.sh` noch aufrufen, ist nicht prüfbar.
- Die Zeilenzahl der kompakten Katalogdarstellung (rund 250–350) ist eine Schätzung aus 129 Gruppen und 611 Ressourceneinträgen; das tatsächliche Ergebnis bestimmt der Umbau.
- Die Arbeitsweise des Release-Werkzeugs nach P5 ist als Ergebnis und Mechanismus beschrieben, aber nicht erprobt. Die Funktionen, die dafür entfallen können, wurden nicht gezählt.
- Der Zeilengewinn der README (350–500 Zeilen) ist ein Ziel des Eigentümers; die Verteilung auf die Abschnitte in P4 ist ein Vorschlag des Brainstormers.
- Die Health-Log-Rotation ist nicht erprobt. Insbesondere die Verteilung der Schreibzugriffe mehrerer Sitzungen wurde nur aus Code und Daten geschlossen.
- Die Zahl der unversionierten Dateien in den Archivpfaden ist eine Momentaufnahme; jede neue Review-Datei dieser Änderung erhöht sie.

## 13. Von mir gesetzte Festlegungen

Diese Punkte hat der Brainstormer selbst festgelegt. Sie sind Vorschläge und können bei der Durchsicht korrigiert werden.

- Aufbau und Skripte von `tools/` (Abschnitt 7), einschließlich der Trennung der Tool-Tests von `npm test` und der Lint-Muster für die Quelltexte der Tools.
- `pretest` und `prepack` in `package.json`.
- Gruppierte Liste je Rolle als Form des Permission-Katalogs; `LAST_V3_TERRITORIES` bleibt getrennt.
- Entfernungsregel für das Archiv (nur Dateien aus dem Tag, ohne die Artefakte dieser Änderung), `.gitkeep` und `docs/README.md`.
- Kern ohne `diagnostics`-Konfiguration; Plugin-Kennung `kiki-diagnostics`; Registrierung über das Paketverzeichnis; eigene Typen im Plugin.
- Die Bedingung der Prompt-Regeln nur über den Konfigurationsschlüssel und ohne Befehl für den Orchestrator; der Wortlaut der drei Punkte.
- Der eigene Konfigurationsleser des Plugins mit eigenen Standardwerten und Vertragstest statt eines Kern-Exports.
- Die Aufteilung der Fälle aus `tests/cli/config-diagnostics.test.ts` auf Kern und Plugin.
- Das Release-Werkzeug baut `dist/` nach `--apply` neu, statt es zu kopieren.
- Die tote `.gitignore`-Zeile für `migration.json` entfällt; die Zeile für die rotierte Logdatei kommt hinzu.
- Wortlaut von `package.json`-Beschreibung und Keywords.
- Entwurf der Rotation: ein Feld `health.logMaxBytes` mit Standard 5 MiB, eine rotierte Kopie mit `.1` vor der Erweiterung, keine Abschaltmöglichkeit, Lesen beider Teile in `stats`.

## 14. Abarbeitung der Review-Hinweise

**Runde 2 (blockierend)**

| Punkt | Bearbeitung im Entwurf |
|---|---|
| 1. Die Gate-Anweisung verlangt vom Orchestrator einen Befehl, den seine Rollenregel untersagt | Abschnitte 3, 5 und 6 (P7): Die Bedingung stützt sich nur auf den Konfigurationsschlüssel; der Orchestrator liest eine Datei und führt keinen Befehl aus. Der einzige Befehl des Wortlauts steht in der Regel für den Vorbereitungs-Builder. Die Rollenregel bleibt unverändert (Abschnitte 1 und 9) |
| 2. P8 erzeugt ein nicht ignoriertes Laufzeitartefakt und bricht den sauberen Arbeitsbaum | Abschnitte 4, 6 (P6, P8), 9 und 10: Ignore-Zeile für `.agentic/kiki/health_log.1.jsonl`, Hinweis für eigene `logPath`, Prüfung mit `git check-ignore` |
| 3. Das Plugin importiert Kern-Konfiguration und Standardwerte, ein Ersatz fehlt | Abschnitte 2, 4, 5 und 6 (P7): eigener Konfigurationsleser mit eigenen Standardwerten, eine eigene `TokenCounters`-Definition für beide Module, Vertragstests, Aufteilung von `config-diagnostics.test.ts`, vollständige Liste der Test-Verbindungen |

**Runde 2 (nicht blockierend)**

| Hinweis | Bearbeitung im Entwurf |
|---|---|
| 1. «Was sich nicht ändert» war im Detail zu weit gefasst | Abschnitt 1 nennt jetzt die tatsächlich unveränderten Teile des Server-Plugins und den einzigen geänderten Prompt-Abschnitt |
| 2. Weitere Test-Verbindung vom Plugin zum Kern nicht inventarisiert | Abschnitt 6 (P7) listet alle fünf Test-Verbindungen |
| 3. Leserfall «aktive Datei fehlt, rotierte Kopie vorhanden» | Abschnitt 6 (P8) legt Status und Ausgabe fest; Test 7 deckt die drei Fälle ab |
| 4. Feste Dateizahlen in P0 veralten | Abschnitte 2, 6 (P0) und 9 beziehen sich auf den Snapshot-Zeitpunkt und nennen die gemessene Zahl nur als Stand |

**Runde 3 (nicht blockierend)**

| Hinweis | Bearbeitung im Entwurf |
|---|---|
| 1. «Auf das Doppelte von `logMaxBytes` begrenzt» stimmt für die Übernahme der Altdatei nicht wörtlich | Abschnitte 3 (Ziel 5), 4, 5, 6 (P8) und 9 (P8): Die Schranke gilt ab der ersten Rotation; die einmalige Übernahme einer bereits übergroßen Altdatei ist ausdrücklich als Ausnahme zugelassen. Seit dem Architektenreview des Plans kommt die Ausnahme für einen einzelnen Datensatz hinzu (nächste Tabelle) |

**Runde 1**

| Hinweis | Bearbeitung im Entwurf |
|---|---|
| 1. `tools/`-`tsconfig.json` erbt das Root-`include` | Abschnitt 7: `include`, `exclude`, `rootDir` und `outDir` werden je Tool ausdrücklich überschrieben |
| 2. ESLint-Vertragstest fehlt im Inventar | Abschnitte 2 und 7: `tests/cli/lint-config.test.ts:42–63` wird an den neuen Lint-Auftrag angepasst |
| 3. Zwei weitere Umzugskopplungen in P7 | Abschnitt 6 (P7): `oc2-provider` bleibt im Kern und wird per relativem Pfad importiert; eigene Typen im Plugin |
| 4. Zahl der offenen Aufgaben inkonsistent | Abschnitte 2, 6 (P0) und 11 nennen durchgehend drei Aufgaben, einschließlich `reviewer-precision-eval` |
| 5. Erwartete Trefferzahl der P7-Abnahme | Abschnitt 9, P7: genau ein Treffer (die Ledger-Regel in `src/cli/config.ts`) |
| 6. Prompt-Regel verweist auf ein Symbol außerhalb des Kerns | Abschnitte 5, 6 (P7) und 11: Der Eigentümer hat die Regel als bedingt beschlossen; der Wortlaut nennt `createLedgerWriter` ausdrücklich als Funktion des Plugins |
| 7. P5-`--apply`-Fehlerpfad ohne Prüfung | Abschnitte 6 (P5) und 9: zwei Testfälle für gescheiterten Build und fehlende neue Version |

**Architektenreview des Plans (blockierend, Reason `spec`; beide durch Eigentümerentscheidung vom 2026-12-15 aufgelöst)**

| Punkt | Bearbeitung im Entwurf |
|---|---|
| 1. Die Grenze «unter dem Doppelten» widerspricht der Prüfung vor dem Anhängen bei kleinen Grenzwerten | Abschnitte 3, 4, 5, 6 (P8), 9 (P8) und 11.8: Prüfung vor dem Anhängen mit der Länge der neuen Zeile; ein einzelner Datensatz größer als die Grenze ist die ausdrückliche Ausnahme; die Altdatei-Ausnahme bleibt; die Schranke schließt genau das Doppelte ein |
| 2. Der repoweite Suchlauf der P6-Abnahme ist bei erhaltenen Artefakten und Aufgabenregister unerfüllbar | Abschnitte 6 (P6), 9 (P6) und 11.9: Suche nur über aktive Pfade; Artefakte dieser Änderung und Aufgabenregister sind ausgenommen |
