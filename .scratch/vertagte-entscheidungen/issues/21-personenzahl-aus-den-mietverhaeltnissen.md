# 21 — Personenzahl aus den Mietverhältnissen vorbelegen

**What to build:** Die Personenzahl steht zweimal im System: die Gemeinschaft führt sie je Einheit und Wirtschaftsperiode für den gleichnamigen Umlageschlüssel, die Vermietung je Mietverhältnis. Das sind zwei Angaben und nicht eine — aber die der Gemeinschaft veraltet stumm, während die der Mietverhältnisse mit dem Mieter wechselt. Nach diesem Ticket schlägt die Vermietung vor, was ihre Mietverhältnisse nahelegen, und die verwaltende Person übernimmt es mit einem Knopf.

Die Vermietung bekommt dafür eine **Abfrage** — den Personenzahlvorschlag je Einheit und Periode. Sie liefert eine eindeutige Zahl bei genau einem Mietverhältnis, und bei mehreren die Zeiträume mit ihren Personenzahlen und **keinen** Vorschlag: welche Zahl fürs Jahr gilt, kann von einem Beschluss abhängen, den diese Software ausdrücklich nicht kennt.

Die Regel liegt bewusst an Seam B und nicht in der Oberfläche — sie ist fachlich, und die Oberfläche trifft in diesem System keine Entscheidungen. Geschrieben wird weiterhin mit dem Gemeinschaftsbefehl `personenzahlenFestlegen`, ausgelöst durch die verwaltende Person. Kein Modul der Gemeinschaft importiert die Vermietung, keines der Vermietung schreibt in die Gemeinschaft; **ADR-0012** hält fest, warum die Oberfläche die Brücke sein darf und die Leseschnittstelle unverändert bleibt.

**Nicht** Teil dieses Tickets: selbsttätiges Übernehmen, ein Abgleich im Hintergrund, eine Warnung beim Abschluss, eine Regel für den Mehrfachfall.

**Blocked by:** 18

**Status:** ready-for-agent

- [x] Die Anwendungsschnittstelle Vermietung beantwortet je Einheit und Periode, welche Personenzahl die Mietverhältnisse nahelegen
- [x] Bei genau einem Mietverhältnis ist der Vorschlag eindeutig
- [x] Bei mehreren wird kein Vorschlag gemacht, sondern die Zeiträume mit ihren Personenzahlen genannt
- [x] Bei keinem Mietverhältnis ist die Antwort leer und kein Fehler
- [x] Die Verteilungsseite zeigt den Vorschlag und übernimmt ihn auf Knopfdruck
- [x] Weicht die hinterlegte Zahl vom Vorschlag ab, wird das angezeigt und nicht berichtigt
- [x] Die Übernahme ist ein gewöhnliches Festlegen und wird in einer abgeschlossenen Periode abgewiesen
- [x] Kein Modul der Gemeinschaft importiert die Vermietung; die Leseschnittstelle bleibt unverändert
- [x] Ein Test an Seam B deckt die drei Fälle ab: ein Mietverhältnis, mehrere, keines

## Comments

Ticket 05 notierte beim Anlegen der Personenzahl: „Beim Bau von 14 zu prüfen: ob die beiden Zahlen auseinanderlaufen dürfen und ob die Oberfläche das sichtbar machen muss." Der erste Teil ist längst beantwortet — `src/gemeinschaft/CONTEXT.md` hält seit Ticket 14 fest, dass es zwei Angaben sind und nicht eine. Offen war nur der zweite Teil; dieses Ticket beantwortet ihn.
