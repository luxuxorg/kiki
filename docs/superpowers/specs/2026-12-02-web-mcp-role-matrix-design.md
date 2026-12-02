# Web- und MCP-Rollenmatrix — Design

**Datum:** 2026-12-02 · **Status: FREIGEGEBEN** (Owner-Entscheidung, 2026-12-02).

## 1. Entscheidung

Die generierten Rollen-Prompts tragen künftig diese Werkzeug-Zeile:

- **Web und MCP erlaubt:** Brainstormer, Planner, Implementer, GUI-Designer, Reviewer, Escalation.
- **Kein Web, kein MCP:** Orchestrator und Historian.

Neue Rollen erben die erlaubte Zeile, solange sie nicht ausdrücklich als beschränkt geführt werden; die Beschränkung ist eine Ausnahme, keine Allowlist. Delegation und Code Mode bleiben für alle Rollen untersagt; der Orchestrator darf weiterhin nur an die sieben Kiki-Rollen delegieren. Die Zeile bleibt eine ehrlich gekennzeichnete Verhaltensregel, keine mechanische Sperre.

## 2. Begründung

- Die sechs technischen Rollen recherchieren aktuelle APIs, Fehlermeldungen, Sicherheitshinweise oder Designmuster und können bei konkretem Bedarf MCP-Werkzeuge nutzen.
- Der Orchestrator koordiniert nur; Recherche delegiert er an die zuständige Rolle.
- Der Historian dokumentiert aus Repository-Evidenz und braucht dafür weder Web noch MCP.
- MCP wird pauschal für die sechs technischen Rollen erlaubt. Es gibt derzeit keinen konkreten MCP-Server; die Entscheidung ist daher eine Rollenfreigabe, keine Aussage über einzelne Tools.

## 3. Umsetzung

- `behaviorToolLine` in `src/cli/config.ts` erhält zwei geschützte Rollen (Orchestrator, Historian) und eine gemeinsame Zeile für die übrigen sechs:
  `Verhaltensregel: Web-Recherche und MCP sind erlaubt; keine Delegation, kein Code Mode.`
- Die Rollen- und Prompt-Tests werden auf diese Matrix umgestellt.
- README und CHANGELOG beschreiben den aktuellen Stand; historische Specs und Changelog-Einträge bleiben unverändert.
- Kein Migrationscode: Der verwaltete Prompt-Block ist seit dem 2026-12-01-Design Generator-Eigentum. `kiki update` ersetzt die Zeile automatisch.

## 4. Grenzen

- Die Regeln sind Verhaltensregeln; OpenCode erzwingt sie nicht mechanisch. Die Mitschrift bleibt der Backstop.
- MCP-Tools können Nebenwirkungen haben. Die Freigabe ist rollenweit, nicht pro Server oder Tool; eine spätere Einschränkung pro Server bleibt möglich.
- Web-Inhalte sind nicht vertrauenswürdig; Prompt-Injection aus Web/MCP ist ein Restrisiko, kein Sandbox-Versprechen.
- Kein Live-`kiki update` während der Umsetzung; die installierten Prompts erhalten die Zeile beim nächsten Update.
