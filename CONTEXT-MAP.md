# Context Map

Werkzeug für die Selbstverwaltung **einer einzelnen, verwalterlosen Wohnungseigentümergemeinschaft** mit acht Einheiten, betrieben von einem Eigentümer als einzigem Nutzer. Läuft lokal auf dessen Rechner.

Es deckt zwei Aufgaben ab, die zwar auf denselben Zahlen beruhen, aber unterschiedlichen Regeln folgen — deshalb zwei Kontexte.

Ausdrücklich **nicht** enthalten: Eigentümerversammlung, Protokolle, Beschluss-Sammlung. Diese finden außerhalb der Software statt.

Gesetzliche Regeln (WEG, HeizkostenV, BetrKV) sind im Modell **Voreinstellungen, keine Invarianten** — die verwaltende Person kann davon abweichen; das System hält die Abweichung fest, statt sie zu verhindern.

## Kontexte

- [Gemeinschaft](./src/gemeinschaft/CONTEXT.md) — führt das Geld der Gemeinschaft, verteilt die Kosten auf die Einheiten und rechnet gegenüber den Eigentümern ab
- [Vermietung](./src/vermietung/CONTEXT.md) — rechnet für vermietende Eigentümer die umlagefähigen Kosten gegenüber deren Mietern ab

## Beziehungen

- **Gemeinschaft → Vermietung**: einseitig. Die Vermietung liest je Einheit und Wirtschaftsperiode die verteilten Kosten samt Kostenart und deren Umlagefähigkeit auf Mieter. Sie schreibt nichts zurück, und die Gemeinschaft kennt weder Mieter noch Mietverhältnisse.
- **Gemeinsame Begriffe**: `Einheit` und `Wirtschaftsperiode` werden von beiden Kontexten referenziert und gehören der Gemeinschaft.
- **Verteilung ist kaskadiert**: die Gemeinschaft verteilt auf die Einheit, die Vermietung reicht den Einheitsbetrag an den Mieter weiter. Die Vermietung greift nie direkt auf Gesamtsummen zu.
