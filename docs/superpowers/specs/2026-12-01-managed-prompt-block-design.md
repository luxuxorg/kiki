# Verwaltete Prompt-Blöcke generisch aktualisieren — Design

**Datum:** 2026-12-01 · **Status: FREIGEGEBEN** (Owner, 2026-12-01). Umsetzung erst nach Review des Implementierungsplans; kein Live-`kiki update` während der Umsetzung.

## 1. Problem

`kiki update` vergleicht installierte Agent-Prompts mit dem aktuellen Generator. Zwei verwaltete Blöcke sind heute besonders streng:

- `## Kiki baseline behavior (v1)`
- `## Kiki managed permission requests (v1)`

Weicht ein einzelner Block vom Generator ab, werfen `withBaselineBehaviorPrompt` und `withPermissionRequestPrompt` einen Fehler. Dadurch braucht jede Textänderung in diesen Blöcken eine exakte Alt→Neu-Konstante plus Testanpassung. Bei vielen geplanten Prompt-Tunings ist das unnötiger Aufwand.

Ziel: Der Generator-Text wird geändert, `kiki update` übernimmt den Block automatisch. Keine Migrationskonstante pro Tuning.

## 2. Entscheidung (Ansatz A)

Beide verwalteten Blöcke werden **Generator-Eigentum**:

- **Kein Block vorhanden:** Block wird wie bisher eingefügt.
- **Genau ein Block vorhanden:** Sein Inhalt wird durch die aktuelle Generatorfassung ersetzt; der übrige Prompt bleibt erhalten.
- **Mehr als ein Block:** weiterhin harter Stopp, weil die Zuordnung mehrdeutig ist.
- **`keep`** im Prompt-Refresh: eigener Prompt-Text bleibt erhalten, die verwalteten Blöcke werden auf den Generatorstand gebracht. **`overwrite`** ersetzt den kompletten Prompt durch den Generator-Prompt.
- **Ohne TTY:** wie bisher behalten und als ausstehend melden; die verwalteten Blöcke werden trotzdem reconciled. Dadurch greifen Policy-Tunings auch non-interaktiv, während der übrige Custom-Prompt unangetastet bleibt.
- **Kein Hash, kein Marker, kein Sidecar-State.** Keine neue Persistenz.

Der bestehende Diff-/Behalten-/Überschreiben-Ablauf bleibt unverändert. Änderungen außerhalb der verwalteten Blöcke laufen weiterhin über diesen Ablauf, nicht über eine automatische Übernahme.

## 3. Verworfene Alternativen

- **Hash-Marker im Block:** Der Generator schreibt eine Prüfsumme; ersetzt wird nur bei unverändertem Generatorstand. Schützt Handänderungen, kostet aber ein neues Format, Hash-Logik und eine einmalige Migration — zu viel Maschinerie für den gewünschten Zweck.
- **Sidecar-State:** Prüfsumme außerhalb des Prompts speichern. Das ist genau die Ownership-State-Maschinerie, die bei den Permissions bewusst entfernt wurde; wird nicht wieder eingeführt.

## 4. Verhalten im Detail

- `withBaselineBehaviorPrompt`: 0 Blöcke → einfügen; 1 Block → ersetzen; >1 → Fehler. CRLF-Konvention des bestehenden Prompts bleibt erhalten.
- `withPermissionRequestPrompt`: 0 Blöcke → anhängen; 1 Block → ersetzen; >1 → Fehler.
- `refreshInstalledAgentPrompts`: `targetBody` bleibt der vollständige Generator-Prompt; `reconciled` enthält die aktuellen verwalteten Blöcke. Der Diff zeigt den Unterschied. `keep` schreibt `reconciled`, `overwrite` schreibt `targetBody`.
- Install- und Update-Pfad nutzen dieselben Helfer. Backup, Rollback, Ziel-Snapshots und Drift-Prüfung bleiben unverändert.
- Ein Block mit benutzerdefiniertem Inhalt wird ersetzt. Das ist gewollt, weil der Block Generator-Eigentum ist. Doppelte Headings bleiben ein harter Stopp.

## 5. Tests und Doku

- Bestehende Fail-closed-Tests für einen einzelnen abweichenden Block werden auf das neue Verhalten umgestellt.
- Neue Tests: beide Blöcke werden bei Abweichung ersetzt; umgebender Custom-Text bleibt; CRLF; Idempotenz; Duplikate stoppen weiterhin; `keep` reconciled den Block; `overwrite` nimmt den vollständigen Generator-Prompt; Install-Transaktion bleibt atomar.
- Fokussierte Tests für die Helfer und den Refresh; die breite Suite, weil Update-/Installationsinfrastruktur betroffen ist.
- README/CHANGELOG dokumentieren, dass verwaltete Prompt-Blöcke Generator-Eigentum sind und beim Update ersetzt werden.

## 6. Grenzen

- Handänderungen innerhalb der verwalteten Blöcke gehen beim Update verloren. Der Diff zeigt sie vorher; ohne TTY werden sie reconciled.
- Die Consent-Zeile bleibt vorerst ein Sonderfall mit ihrer bestehenden exakten Legacy-Ersetzung. Sie wird nicht in diesen Mechanismus verschoben.
- Die Web/MCP-Rollenmatrix ist **nicht** Teil dieses Designs. Sie wird danach separat entschieden.
- Kein Live-Update und kein Schreiben in die installierte Konfiguration während der Umsetzung.

## 7. Aufwand

Klein: zwei Helfer, ein Testumbau, keine neue Persistenz. Die Änderung ist Voraussetzung dafür, dass die anschließende Web/MCP-Matrix und künftige Prompt-Tunings ohne Migrationscode auskommen.
