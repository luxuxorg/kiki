# Web- und MCP-Rollenmatrix — Design

**Datum:** 2026-12-02 · **Status: FREIGEGEBEN** (Owner-Entscheidung, 2026-12-02).

## 1. Entscheidung

Die generierten Rollen-Prompts tragen künftig diese Werkzeug-Zeile:

- **Web und MCP erlaubt:** Brainstormer, Planner, Implementer, GUI-Designer, Reviewer, Escalation.
- **Zusätzlich Code Mode:** nur GUI-Designer, weil MCP-Tools wie Penpot ausschließlich über Code Mode verfügbar sind.
- **Kein Web, kein MCP, kein Code Mode:** Orchestrator und Historian.

Neue Rollen erben die erlaubte Zeile, solange sie nicht ausdrücklich als beschränkt geführt werden; die Beschränkung ist eine Ausnahme, keine Allowlist. Delegation bleibt für alle Rollen untersagt. Der Orchestrator darf weiterhin nur an die sieben Kiki-Rollen delegieren. Seine Werkzeugbeschränkungen gelten nur für ihn; dispatchte Rollen folgen ihren eigenen Prompt-Freigaben, und der Orchestrator darf die MCP/Code-Mode-Fähigkeit des GUI-Designers nicht als fehlend behandeln. Die Zeile bleibt eine ehrlich gekennzeichnete Verhaltensregel, keine mechanische Sperre.

## 2. Begründung

- Die sechs technischen Rollen recherchieren aktuelle APIs, Fehlermeldungen, Sicherheitshinweise oder Designmuster und können bei konkretem Bedarf MCP-Werkzeuge nutzen.
- Der GUI-Designer braucht Code Mode für MCP-Tools, die nur dort erreichbar sind (Penpot).
- Der Orchestrator koordiniert nur; Recherche delegiert er an die zuständige Rolle. Seine Beschränkungen sind keine Vorgabe für dispatchte Rollen.
- Der Historian dokumentiert aus Repository-Evidenz und braucht dafür weder Web noch MCP.
- MCP wird pauschal für die sechs technischen Rollen erlaubt; die Freigabe ist rollenweit, nicht pro Server oder Tool.

## 3. Umsetzung

- `behaviorToolLine` in `src/cli/config.ts` behält die geschützten Rollen Orchestrator/Historian, gibt den übrigen fünf technischen Rollen die Zeile
  `Verhaltensregel: Web-Recherche und MCP sind erlaubt; keine Delegation, kein Code Mode.`
  und dem GUI-Designer die Zeile
  `Verhaltensregel: Web-Recherche, MCP und Code Mode sind erlaubt; keine Delegation.`
- Der Orchestrator-Prompt erhält eine ausdrückliche Per-Rollen-Klarstellung: Seine Werkzeugbeschränkungen gelten nur für ihn; dispatchte Rollen folgen ihren eigenen Prompts, und der GUI-Designer darf MCP/Code Mode (z. B. Penpot) nutzen.
- Die Rollen- und Prompt-Tests werden auf diese Matrix umgestellt.
- README und CHANGELOG beschreiben den aktuellen Stand; historische Specs und Changelog-Einträge bleiben unverändert.
- Kein Migrationscode: Der verwaltete Prompt-Block ist seit dem 2026-12-01-Design Generator-Eigentum. `kiki update` ersetzt die Zeile automatisch.

## 4. Grenzen

- Die Regeln sind Verhaltensregeln; OpenCode erzwingt sie nicht mechanisch. Die Mitschrift bleibt der Backstop.
- MCP-Tools können Nebenwirkungen haben. Die Freigabe ist rollenweit, nicht pro Server oder Tool; eine spätere Einschränkung pro Server bleibt möglich.
- Code Mode ist ein mächtiger Ausführungspfad; die Ausnahme gilt bewusst nur für den GUI-Designer und nur für dessen Design-/MCP-Arbeit.
- Web-Inhalte sind nicht vertrauenswürdig; Prompt-Injection aus Web/MCP ist ein Restrisiko, kein Sandbox-Versprechen.
- Kein Live-`kiki update` während der Umsetzung; die installierten Prompts erhalten die Zeile beim nächsten Update.
