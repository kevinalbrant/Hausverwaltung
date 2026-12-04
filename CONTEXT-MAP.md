# Context Map

Werkzeug für die Selbstverwaltung **einer einzelnen, verwalterlosen Wohnungseigentümergemeinschaft** mit acht Einheiten, betrieben von einem Eigentümer als einzigem Nutzer. Läuft lokal auf dessen Rechner.

Es deckt zwei Aufgaben ab, die zwar auf denselben Zahlen beruhen, aber unterschiedlichen Regeln folgen — deshalb zwei Kontexte.

Ausdrücklich **nicht** enthalten: Eigentümerversammlung, Protokolle, Beschluss-Sammlung. Diese finden außerhalb der Software statt.

Gesetzliche Regeln (WEG, HeizkostenV, BetrKV) sind im Modell **Voreinstellungen, keine Invarianten** — die verwaltende Person kann davon abweichen; das System hält die Abweichung fest, statt sie zu verhindern.

## Kontexte

- [Gemeinschaft](./src/gemeinschaft/CONTEXT.md) — führt das Geld der Gemeinschaft, verteilt die Kosten auf die Einheiten und rechnet gegenüber den Eigentümern ab
- [Vermietung](./src/vermietung/CONTEXT.md) — rechnet für vermietende Eigentümer die umlagefähigen Kosten gegenüber deren Mietern ab

Daneben steht, was keinem der beiden gehört: `src/eingaben/` prüft die Form einer Eingabe und trägt den `Eingabefehler`, mit dem beide eine unbrauchbare Angabe abweisen; `src/rechnen/` hält die eine Verteilungsfunktion, mit der die Gemeinschaft Kosten auf Einheiten und die Vermietung den Einheitsbetrag auf Nutzungszeiträume aufteilt. `src/datenbank/`, `src/dokumente/`, `src/darstellung/`, `src/server/` und `src/ui/` bedienen ebenfalls beide Kontexte.

**Benennende und freie Felder** sind zweierlei, in beiden Kontexten: ein *Name* benennt einen Gegenstand — Bezeichnung der Kostenart, der Einheit und des Bankkontos, Name des Eigentümers, der Gemeinschaft und des Mieters — und muss nach dem Beschneiden Zeichen enthalten; er wird beschnitten gespeichert, damit die Eindeutigkeit nicht an einem Leerzeichen scheitert. *Freier Text* darf fehlen: Anschreiben, Kopfzeile, Fußzeile und die Bestandteile jeder Anschrift — eine Person lässt sich anlegen, bevor man weiß, wohin man ihr schreibt.

## Beziehungen

- **Gemeinschaft → Vermietung**: einseitig. Die Vermietung liest je Einheit und Wirtschaftsperiode die aktuell verteilten Kosten samt Kostenart, deren Umlagefähigkeit auf Mieter und dem verwendeten Umlageschlüssel. Die Jahresabrechnung und Betriebskostenabrechnung werden aus den aktuellen Erfassungen berechnet; Korrekturen können daher auch frühere Wirtschaftsperioden verändern. Dazu die Dokumentangaben: Kopfzeile, Fußzeile und Anschreibentext, mit denen auch die Betriebskostenabrechnung auf dem Briefbogen der Verwaltung steht — Name und Anschrift der Gemeinschaft bleiben drüben, Absender ist der vermietende Eigentümer (ADR-0010). Sie schreibt nichts zurück, und die Gemeinschaft kennt weder Mieter noch Mietverhältnisse.
- **Die Grenze ist ein Modul**: `src/gemeinschaft/leseschnittstelle.ts`. Was dort nicht steht, fließt nicht hinüber — und weil es ein benanntes Modul ist statt verstreuter Importe, ist der Durchgriff so umständlich, wie ADR-0002 ihn haben will.
- **Gemeinsame Begriffe**: `Einheit` und `Wirtschaftsperiode` werden von beiden Kontexten referenziert und gehören der Gemeinschaft.
- **Verteilung ist kaskadiert**: die Gemeinschaft verteilt auf die Einheit, die Vermietung reicht den Einheitsbetrag an den Mieter weiter. Die Vermietung greift nie direkt auf Gesamtsummen zu.
