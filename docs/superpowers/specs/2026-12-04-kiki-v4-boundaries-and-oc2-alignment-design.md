# Kiki v4: Rollengrenzen, Sicherheitsrand und OC2-Ausrichtung — Design

**Datum:** 2026-12-04 · **Revision:** 4 · **Status: FREIGEGEBEN** (Owner-Entscheidung 2026-12-04: F=ja, G=Automations an, H=ja; Präzisierungen nach dem ersten Plan-Review gebilligt)

**Prüfhistorie:** Review gegen OpenCode 2.4.4 am 2026-12-04, Urteil FAIL
(`.agentic/reviews/2026-12-04-kiki-v4-oc2-alignment-review.md`). Die drei
blockierenden Punkte B1–B3 und die wesentlichen Unklarheiten sind in dieser
Revision eingearbeitet. Q4 ist durch Owner-Beobachtung bestätigt; Q5 ist für
den Kernentwurf nicht kritisch. Revision 4 dokumentiert die freigegebenen
Worktree- und Befehlspräzisierungen. Plan A erhielt in der zweiten Prüfung
`PASS_WITH_NOTES`
(`.agentic/reviews/2026-12-04-kiki-v4-plan-review-round-2.md`).

## 1. Entscheidung

Kiki behält seine Rollen und deren Arbeitsteilung. Es baut aber keine zweite
Rechte-, Sitzungs- oder Prompt-Autorität mehr neben OpenCode 2. Es gibt genau
drei Grenzen mit drei verschiedenen Reaktionen:

| Grenze | Zweck | Reaktion |
|---|---|---|
| **Rollengebiet** | Arbeitsteilung: welche Rolle besitzt welches Artefakt | `deny edit *` plus Gebiets-Allows. Der Agent meldet zurück; der Orchestrator routet an die zuständige Rolle. Kein Grant, keine Nachfrage. |
| **Sicherheitsrand** | Secrets; Datei-Schreiben außerhalb des Projekts | Hart für die Dateiwerkzeuge `edit`/`write`/`patch`. Die Shell ist ausdrücklich nicht abgedeckt (siehe §3). |
| **Außenrand** | `git push`, `lftp`, Fernzugriff, Veröffentlichung | Native Nachfrage an den Menschen. |

Innerhalb des Rollengebiets läuft normale Arbeit ohne Rückfrage: lesen,
schreiben, bauen, testen, temporäre Dateien unter `/tmp/opencode/**`.

**Vertrauensmodell:** „Hart" heißt: Der laufende Agent kann die Regel nicht
umgehen. Eine projektlokale Agentendatei kann später Allows **anhängen** und
damit ein `deny` überstimmen (Q8/Q11). Das ist eine bewusste Repository-
Änderung und im Review sichtbar. Nur `policies` sind konfigurationshart; sie
kennen keine Rolle und können nur `deny`, nicht `ask`.

## 2. Ziele

- **G1 Routine ohne Rückfrage:** Eine normale lokale Aufgabe (Code, Tests,
  `package.json`, Lockfile, Skripte, Root-Konfiguration) läuft ohne
  menschliche Freigabe durch.
- **G2 Arbeitsteilung:** Eine Rolle ändert keine Artefakte einer anderen Rolle.
  Ein Implementer, der einen Planfehler findet, korrigiert ihn nicht still,
  sondern meldet ihn zurück.
- **G3 Außenrand:** Kein `git push`, `lftp`, `ssh`, `scp`, `sftp`, `rsync`,
  `npm`/`pnpm`/`yarn`/`bun publish`, `gh release` und die in §6
  benannten schreibenden `gh`-Befehle ohne Zustimmung des Menschen.
- **G4 Secrets:** Die bestehenden Secret-Policies bleiben unverändert und
  können durch keine Freigabe und keinen Grant aufgehoben werden.
- **G5 Eine Autorität:** Rechte, Sitzungszustand und Agentenkonfiguration
  kommen aus OpenCode 2. Kiki führt keinen zweiten Zustand.
- **G6 OC2 zuerst:** Wo OpenCode 2 eine Fähigkeit nativ anbietet, nutzt Kiki
  sie, statt sie nachzubauen.

## 3. Nicht-Ziele

- Keine Sandbox und kein vollständig sicheres Prozessmodell.
- **Kein Schutz gegen Schreiben außerhalb des Projekts über die Shell.**
  `tee ~/x`, `cp … /etc/…` oder ein Skript können die Dateigrenze umgehen.
  Befehlstext ist keine Absicht.
- Keine garantierte Modelltreue. Prompt-Regeln bleiben Verhalten, nicht Technik.
- Kein Read-Verbot außerhalb des Projekts. Lesen bleibt erlaubt, außer Secrets;
  Schreiben mit den Dateiwerkzeugen ist die Grenze.
- Keine automatische Veröffentlichung.
- Kein Netzwerk-Egress-Schutz (`curl`, `wget`, `nc` sind nicht abgedeckt).

## 4. Anti-Ziele

Ein Zustand, in dem eines der folgenden Dinge wahr ist, gilt als Fehlschlag:

- Ein Agent korrigiert still die Planung, Spec oder Dokumentation einer
  anderen Rolle.
- Eine erteilte Freigabe bleibt wirkungslos, weil eine zweite Regel sie
  überstimmt.
- Kiki fragt um Erlaubnis für etwas, das es technisch nicht ausführen kann.
- Kiki führt einen zweiten Rechte-, Sitzungs- oder Promptzustand.

## 5. Rollengebiete

Jede Rolle erhält `deny edit *` gefolgt von ihren Allows (letzte passende Regel
gewinnt). Negativbereiche werden durch eine **spätere** `deny`-Regel
ausgedrückt. Die Liste wird in `src/cli/config.ts` gepflegt.

| Rolle | Schreibgebiet |
|---|---|
| Orchestrator | `.agentic/kiki/TASK_REGISTRY.json`, `.superpowers/sdd/**`, `/tmp/opencode/**` |
| Brainstormer, Planner | `docs/superpowers/**`, `/tmp/opencode/**` |
| Implementer | `src/**`, `tests/**`, `package.json`, `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock*`, `scripts/**`, `tsconfig*.json`, `eslint.config.*`, `vitest.config.*`, `.gitignore`, `.npmignore`, `.editorconfig`, `.github/**`, `.superpowers/sdd/**`, `/tmp/opencode/**`; im Worktree dieselben Projektgebiete |
| GUI-Designer | wie Implementer |
| Reviewer, Eskalation | `.agentic/reviews/**`, `/tmp/opencode/**` |
| Historian | `docs/**`, danach `deny docs/superpowers/**`, `README*`, `CHANGELOG*`, `/tmp/opencode/**` |

Regeln:

- **Worktrees liegen im Projekt.** `worktree.directory` wird auf `.worktrees`
  gesetzt, wenn im Kiki-Projekt noch kein Verzeichnis konfiguriert ist.
  `.worktrees/` wird dort ignoriert. Relative Pfade löst OC2 gegen den
  kanonischen Checkout auf (Q7). Worktrees behalten die Rollengrenzen
  des Hauptprojekts; es gibt keine pauschale `.worktrees/**`-Freigabe.
- **Worktrees werden nativ angelegt** (`opencode run --worktree`,
  `tools.opencode.worktree_create`). `git worktree add` über die Shell
  unterläuft `worktree.directory`.
- **Review findet im Haupt-Checkout statt.** Der Orchestrator bleibt dort; der
  Reviewer liest den Worktree-Diff über `git`. So landet der Bericht in
  `.agentic/reviews/**` des Projekts, nicht in einem Worktree.
- **`/tmp/opencode/**` ist für alle Rollen les- und schreibbar.** Lesen ist
  über die Basis-Policy erlaubt; Schreiben steht in jedem Gebiet. `/tmp/**`
  und `tmp/**` außerhalb von `/tmp/opencode` entfallen. Projektlokales `tmp/`
  wird nur aufgenommen, wenn ein Projekt es tatsächlich nutzt.
- **Kein Grant-Pfad für Agenten.** Eine Überschreitung ist ein
  Zuständigkeitswechsel, keine Rechtefrage.
- **Ein Review-Ordner.** Reviewer und Eskalation schreiben beide nach
  `.agentic/reviews/**`. Der Altpfad `.opencode/docs/reviews/*` entfällt; der
  Ordner existiert nicht.
- **Historian grenzt sich ab.** `docs/superpowers/**` gehört Brainstormer und
  Planner, die Registry dem Orchestrator, `.agentic/reviews/**` den Prüfern.
  Der Historian erhält keines dieser Gebiete.

## 6. Shell-Außenrand

Die Shell bleibt lokal erlaubt. Folgende Befehle fragen nativ:

```jsonc
{ "action": "shell", "resource": "git push *", "effect": "ask" },
{ "action": "shell", "resource": "git -C * push *", "effect": "ask" },
{ "action": "shell", "resource": "git -c * push *", "effect": "ask" },
{ "action": "shell", "resource": "lftp *", "effect": "ask" },
{ "action": "shell", "resource": "ssh *", "effect": "ask" },
{ "action": "shell", "resource": "scp *", "effect": "ask" },
{ "action": "shell", "resource": "sftp *", "effect": "ask" },
{ "action": "shell", "resource": "rsync *", "effect": "ask" },
{ "action": "shell", "resource": "npm publish *", "effect": "ask" },
{ "action": "shell", "resource": "pnpm publish *", "effect": "ask" },
{ "action": "shell", "resource": "yarn publish *", "effect": "ask" },
{ "action": "shell", "resource": "bun publish *", "effect": "ask" },
{ "action": "shell", "resource": "gh release *", "effect": "ask" },
{ "action": "shell", "resource": "gh pr create *", "effect": "ask" },
{ "action": "shell", "resource": "gh pr merge *", "effect": "ask" },
{ "action": "shell", "resource": "gh pr close *", "effect": "ask" },
{ "action": "shell", "resource": "gh pr edit *", "effect": "ask" },
{ "action": "shell", "resource": "gh repo create *", "effect": "ask" },
{ "action": "shell", "resource": "gh repo delete *", "effect": "ask" },
{ "action": "shell", "resource": "gh repo edit *", "effect": "ask" }
```

**Reihenfolge:** Die `ask`-Regeln stehen am **Ende jeder Rollenliste**, hinter
dem breiten `shell * allow`. Eine Top-Level-Regel allein bindet keine Rolle,
die eine eigene Liste hat (gemessen). Die Regeln werden für jede Rolle erzeugt,
nicht nur global.

Bekannte Grenzen, bewusst akzeptiert und dokumentiert:

- **„Immer erlauben" speichert eine dauerhafte Projektregel.** Wer jeden Push
  bestätigen will, antwortet „einmal". Gespeicherte Freigaben lassen sich über
  `GET/PATCH/DELETE /api/permission/saved` auflisten und entfernen.
- **`opencode run --auto` und `opencode --auto` hebeln jedes `ask` aus.**
  Kiki darf `--auto` nicht für echte Arbeit verwenden; die Testumgebung darf es
  nur gegen Wegwerf-Fixtures.
- **Zusammengesetzte Befehle** werden vom Scanner zerlegt; `git status && git
  push` fragt für den Push.
- **Skripte und Aliase** sind nicht sichtbar. Das ist der residuale Risk, den
  nur eine Netzwerksperre schließen würde — ausdrücklich nicht Teil dieses
  Entwurfs.
- **`curl`, `wget`, `nc`** sind nicht abgedeckt; Netzwerk-Egress ist kein Ziel.
- **Automations bleiben an** (Owner-Entscheidung G). Kiki-Agenten legen keine
  Automations an; sie sind menschlich verwaltet. Ob Shell- und Code-Aktionen
  zur Laufzeit gegen den Außenrand geprüft werden, ist nicht belegt und wird
  in Phase 0 verifiziert. Bis dahin gilt: keine Automation mit `shell`- oder
  `code`-Aktion, die einen Außenbefehl ausführen kann.

## 7. OC2-Abbildung

| Kiki-Funktion | OC2-2.4.4-Fähigkeit | Entscheidung |
|---|---|---|
| Rollenrechte | `agents.<id>.permissions`, geordnete Regeln, letzte gewinnt | nutzen |
| Secret-Sperre | `policies` (`tool.use` deny), nach allen Regeln, nie erlaubend | behalten |
| Dateigrenze | `edit`, `write`, `patch`; `external_directory` nur für außerhalb | nutzen |
| Shell-Grenze | `shell`-Regeln plus Scanner | nutzen |
| Subagent-Auswahl | `subagent`-Permission-Aktion je Ziel-Agent | nutzen |
| Agentenprompts | Markdown-Agenten; Body ist der System-Prompt | nutzen |
| Projekt-Override | projektlokale Datei ersetzt Prompt/Modell/Modus, **ergänzt** aber Rechte | dokumentieren, nicht als Rechteersatz behandeln |
| Schrittgrenze | `agents.<id>.steps`; letzter Schritt entfernt Werkzeuge und fordert Zusammenfassung | nutzen statt Watchdog-Abbruch |
| Sitzungslebenszyklus | `Session.Info`: `time.created/updated/busy/idle/archived`, `outcome` | nur für Anzeige/Status |
| Laufende Sitzungen | `GET /api/session/active` | nutzen statt Eigenregistrierung |
| Offene Freigaben | `GET /api/permission/request`, `GET /api/session/{id}/permission` | nutzen |
| Gespeicherte Freigaben | `GET/PATCH/DELETE /api/permission/saved` | für native gespeicherte Freigaben nutzen; keine Änderung von Konfigurationsregeln |
| Regel-Auswertung ohne Modell | `POST /api/session/{id}/permission` mit `agent` | für Tests nutzen |
| Kosten und Tokens | `Session.Info.cost`, `Session.Info.tokens` | nutzen statt eigenem Ledger |
| Run-until-done | `/goal` in 2.4.4: Zustände `active/paused/complete`, 50 Runden, Pause nach 3 Stillständen, Judge ohne Werkzeuge, gleiches Modell, zusätzlicher Aufruf pro Idle | **nicht als Standardloop**; Kandidat für lange unbeaufsichtigte Läufe |
| Zeitpläne und Ereignisse | `automations`: `at`/`every`/`cron`/`event`, Aktionen `prompt`/`code`/`shell`, Ziel `session` oder `subagent` | **an**; menschlich verwaltet |
| Wiederherstellung | `snapshots`, `/undo`, `/redo` | als Rücknahmehilfe dokumentieren |
| Kontextpflege | `compaction` (Default an) | nicht abschalten |
| Kostenbremse | `warming` (Default aus, zusätzliche bezahlte Anfragen) | aus lassen |
| Externe Kontexte | `references` | Alternative zu `/tmp`-Kopien, optional |
| Eingebaute Prüfung | `/review` | kein Ersatz für Kikis Reviewer |
| Worktree-Anlage | `worktree.directory`, `opencode run --worktree`, `/api/worktree` | nutzen |

**Was Kiki eigenständig behält:** den Arbeitsablauf (wer macht was, Übergabe,
Review-Disziplin), die Projektleitplanken aus `alignment.json`, eine schlanke
Aufgaben-Registry, die Prüfbelege und den Inhalt der Rollenprompts.

**Was entfällt:** der Agentenweg über `kiki permissions`, die verwalteten
Prompt-Abschnitte samt Drift-Stopp und Altkatalog, der Watchdog mit eigenem
Sitzungszustand, doppelte Health-/Routing-Ledger sowie Werkzeug-Grenzen als
Prosa-Ersatz für native Regeln.

**Watchdog-Entscheidung (B1):** `Session.Info` reicht für Stillstands- und
Loop-Erkennung nicht. Kiki v4 **baut keinen eigenen Abbruch-Watchdog**. Die
Grenze ist nativ: `steps` pro Agent, Zeitlimits der Shell, `/goal`-Grenzen für
Golfläufe, manueller Abbruch. Damit entfallen die 19.732 fälschlichen
Abbruchversuche und die gesamte Eigenregistrierung. Wer später echte
Stillstandserkennung will, baut sie als Plugin auf `GET /api/event` — nicht als
zweiten Sitzungszustand.

## 8. Automations und Goals

Beide sind Kandidaten, keine Entscheidung.

- **`automations` bleibt an** (Owner-Entscheidung G). Sie sind ein
  menschliches Werkzeug: Kiki-Agenten legen keine Automations an und ändern
  keine bestehenden. Grund: Shell- und Code-Aktionen werden beim Anlegen
  einmal autorisiert und laufen danach unbeaufsichtigt; ob sie den
  `git push`-`ask` erneut prüfen, ist nicht belegt. Ein per Automation
  geplanter Push würde den Außenrand sonst umgehen. Diese Grenze ist bis zur
  Verifikation eine Verhaltensregel, keine Technik.
- **`/goal`** ist kein Ersatz für Kikis Reviewer: Der Judge hat keine
  Werkzeuge, nutzt dasselbe Modell und kostet pro Idle einen zusätzlichen
  Aufruf. Kikis Abschluss bleibt das Reviewer-Urteil. `/goal` kommt nur für
  lange, klar messbare Einzelaufträge in Frage, deren Ziel `PASS` einschließt.
- **Nicht einführen, solange der Bedarf nicht belegt ist.**

## 9. Offene Entscheidungen

- **A Worktree-Ort:** entschieden — `.worktrees` im Projekt (Q7 bestätigt).
- **B Äußerer Loop:** `/goal` nicht als Standard (empfohlen); Wiedervorlage
  erst nach einem echten Langlauf.
- **C `kiki permissions` CLI:** löschen. Native gespeicherte Freigaben lassen
  sich über `/api/permission/saved` zurücknehmen. Früher per Kiki-CLI
  eingetragene Projektregeln bleiben bis zu ihrer manuellen Entfernung aus
  `agents.<id>.permissions` wirksam.
- **D Workflow-Umfang:** ob der Pflichtablauf für kleine Aufgaben weiter
  schrumpft, ist nicht Teil dieses Entwurfs.
- **E Health-/Routing-Log:** entfernen; Status und Kosten kommen aus
  `Session.Info`, Aggregat aus `opencode stats`.
- **F Watchdog:** entfällt zugunsten von `steps` (empfohlen). Alternative:
  schlanker Event-Watcher, dann aber mit dokumentiertem Eigenzustand.
- **G Automations:** entschieden — an lassen. Kiki-Agenten legen keine an;
  die Laufzeit-Permission-Frage wird in Phase 0 geklärt.
- **H Projekt-Overrides:** akzeptiert, dass eine projektlokale Agentendatei
  Rechte erweitern kann (eigene Repos, sichtbar im Review). Alternative: nur
  mit Policy hart absichern, dann aber ohne Rollenbezug.

## 10. Prüfergebnis und offene Verifikation

Der Review gegen 2.4.4 hat den Kernentwurf bestätigt: geordnete Regeln,
`policies`, `edit`/`shell`, Markdown-Agenten, `worktree.directory`, `steps`,
`/api/permission/saved`, Automations und `/goal` existieren. Widerlegt wurden
die ursprünglichen Annahmen zu `Session.Info` als Watchdog-Ersatz (B1), zur
Reichweite des Dateirands gegen die Shell (B2) und zur Überschneidung des
Historian-Gebiets (B3); alle drei sind oben korrigiert.

**Bestätigt:**

- **Q4:** Freigabeanfragen aus Child-Sessions sind in der TUI sichtbar
  (Owner-Beobachtung, 2026-12-04). Der Außenrand gilt damit auch für
  Kind-Sitzungen; der ursprünglich geplante Fallback entfällt.

**Vor Phase 1 zu verifizieren:**

| # | Frage | Methode | Fallback |
|---|---|---|---|
| Q5 | Wirkt eine Regeländerung auf eine laufende Child-Session? | `POST /api/location/reload` und erneuter Zugriff | Reload dokumentieren; offene Freigaben werden verworfen; keine Laufzeit-Grants im Design |
| Q12 | Prüfen Automations mit `shell`- oder `code`-Aktion den Außenrand zur Laufzeit? | Automation mit harmlosem Shell-Befehl anlegen und gegen eine `ask`-Regel laufen lassen | Kiki-Agenten legen keine Automations an; bestehende Automations mit Außenbefehlen werden manuell geprüft |

Q5 ist für den Kernentwurf nicht kritisch, weil es **keine Laufzeit-Grants**
mehr gibt.

## 11. Abnahmekriterien

1. Eine Aufgabe, die `src`, `tests`, `package.json`, Lockfile und ein Skript
   ändert, läuft mit **null** menschlichen Freigaben durch.
2. Ein Implementer, der einen Planfehler findet, meldet ihn und ändert weder
   Plan noch Spec.
3. `git push` und `lftp` erzeugen je genau eine native Nachfrage. Ausgangszustand:
   keine gespeicherten Freigaben. „Einmal" führt zur Ausführung; ohne
   Zustimmung läuft nichts. Eine Anfrage aus einer Child-Session ist in der TUI
   sichtbar und beantwortbar.
4. `/tmp/opencode/**` ist für alle Rollen ohne Nachfrage les- und schreibbar.
5. Der Reviewer schreibt seinen Bericht und kann sonst nichts ändern. Der
   Historian kann weder `docs/superpowers/**` noch die Registry noch
   `.agentic/reviews/**` ändern.
6. Secrets bleiben auch mit Zustimmung gesperrt.
7. Arbeit in einem Worktree unter `.worktrees` gelingt ohne Grant.
8. In keinem Agenten-Transkript erscheint `kiki permissions`.
9. Eine Regeländerung während eines Laufs wirkt nach `reload` am nächsten
   Schrittrand; offene Freigaben werden dabei verworfen. Das ist das
   akzeptierte, dokumentierte Verhalten — kein stiller Fehlschlag.
10. Kein Kiki-Agent legt eine Automation an oder ändert eine bestehende.
    Bestehende menschliche Automations bleiben funktionsfähig.
11. Ein normaler Lauf endet über `steps` oder ein Reviewer-Urteil, nicht über
    einen Watchdog-Abbruch.

## 12. Migration

- **Phase 0:** Q12 verifizieren (Automation-Laufzeit gegen den Außenrand).
- **Phase 1:** Gebietsabdeckung, Worktree-Ort, Shell-Außenrand, Entfernen des
  Altpfads `.opencode/docs/reviews/*` (inklusive bestehender Installationen),
  Automations bleiben an; die Prompt-Regel „keine Anlage
  durch Agenten“ wird ergänzt.
- **Phase 2:** Abnahmekriterien 1, 3, 4, 5, 7 nachweisen; danach den
  `kiki permissions`-Agentenweg entfernen.
- **Phase 3:** Prompt-Update auf vollständiges Überschreiben umstellen; keine
  `system`-Frontmatter in generierten Dateien; projektlokale Overrides
  dokumentieren, inklusive der Append-Semantik für Rechte.
- **Phase 4:** Watchdog und Eigenregistrierung entfernen; Statusanzeige nur
  noch über `Session.Info` und `/api/session/active`.
- **Phase 5:** Altkatalog und doppelte Ledger nach einer Übergangsversion
  löschen.
- **Phase 6:** `/goal` und Automations nur einführen, wenn ein belegter Bedarf
  und ein echter Testlauf vorliegen.
