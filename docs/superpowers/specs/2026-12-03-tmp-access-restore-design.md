# /tmp-Zugriff für alle Rollen — Design

**Datum:** 2026-12-03 · **Status: FREIGEGEBEN** (Owner-Anweisung, 2026-12-03).

## 1. Entscheidung

Jede generierte Kiki-Rolle erhält vier gezielte Berechtigungen:

- `edit /tmp/**` (Schreiben)
- `edit tmp/**` (Schreiben, relative Form)
- `external_directory /tmp/**` (Lese-/Schreibzugriff außerhalb des Projekts)
- `external_directory tmp/**` (relative Form)

Die Regeln stehen nach den Rollen-Territorien und vor der abschließenden
`git push *`-Nachfrage. Es gibt weiterhin keine pauschale `read *`- oder
`external_directory *`-Freigabe.

## 2. Begründung

Die Lean-Baseline vom 2026-11-23 hatte die früheren `/tmp`-Freigaben bewusst
entfernt. Rollen, die Skripte, Zwischenstände oder Scratch-Kopien unter `/tmp`
ablegen und wieder lesen müssen, liefen dadurch in Berechtigungsfehler. Die
gezielte Ausnahme stellt den praktischen Arbeitsfluss wieder her, ohne die
übrige Baseline zu verbreitern.

## 3. Umsetzung

- `TMP_GRANTS` in `src/cli/config.ts`, eingefügt von `leanRoleRules` für alle
  acht Rollen.
- Tests prüfen die exakten vier Grants pro Rolle, die Abwesenheit anderer
  externer Verzeichnisse und die aktualisierte Baseline-Summe.
- README und CHANGELOG beschreiben den aktuellen Stand; historische
  3.2.0-/2026-11-23-Texte bleiben unverändert.
- Kein Migrationscode: `kiki update` schreibt die Rollen-Arrays aus dem
  Generator in die globale Konfiguration.

## 4. Grenzen

- `/tmp` ist gemeinsam genutzt und keine Sandbox; die Secret-Policies gelten
  weiterhin und können `/tmp`-Pfade mit Secret-Namen blockieren.
- Die Freigabe ist auf `/tmp/**` und `tmp/**` begrenzt; andere
  `external_directory`-Pfade bleiben hand-addable bzw. prompt-gesteuert.
- Kein Live-Update während der Umsetzung; der Rollout erfolgt nach Review und
  Build über `kiki update`.
