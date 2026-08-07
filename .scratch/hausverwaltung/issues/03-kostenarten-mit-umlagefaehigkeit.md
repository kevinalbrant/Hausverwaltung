# 03 — Kostenarten mit Umlagefähigkeit

**What to build:** Die verwaltende Person legt die Kostenarten an, unter denen Ausgaben eingeordnet werden — Versicherung, Hausreinigung, Verwaltungskosten, Erhaltungsaufwand und so weiter. Jede Kostenart trägt das Merkmal, ob ein Vermieter diese Kosten an seinen Mieter weitergeben darf. Das Merkmal ist nach dem Betriebskostenkatalog sinnvoll vorbelegt, damit die verwaltende Person ihn nicht auswendig kennen muss, und überschreibbar, weil gesetzliche Regeln in diesem System Voreinstellungen sind und keine Invarianten.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] Kostenarten sind anleg-, umbenenn- und auflistbar
- [x] Jede Kostenart trägt ein Merkmal „auf Mieter umlagefähig"
- [x] Beim Anlegen einer Kostenart aus dem Betriebskostenkatalog ist das Merkmal vorbelegt
- [x] Das Merkmal ist jederzeit überschreibbar, ohne dass eine Warnung die Eingabe blockiert
- [x] Eine Kostenart, auf die bereits Buchungen verweisen, kann nicht gelöscht werden

## Comments

**Umgesetzt.** Seam A um `kostenartAnlegen`, `kostenartAendern`, `kostenartLoeschen`, `kostenarten` und `betriebskostenkatalog` erweitert; Migration 3 legt die Tabelle `kostenart` an; Oberfläche unter „Kostenarten".

Zwei Entscheidungen, die das Ticket offen ließ:

- **Der Name einer Kostenart ist eindeutig** (`UNIQUE`). Zwei gleich benannte Kostenarten wären in keiner Aufstellung auseinanderzuhalten und die Ausgaben verteilten sich stillschweigend auf beide.
- **Ein frei getippter Name, der auf keinen Katalogeintrag trifft, gilt als nicht umlagefähig.** Das ist die Richtung, in der ein Irrtum der verwaltenden Person auffällt statt dem Mieter zur Last zu fallen.

Für den Löschschutz gibt es noch keine Buchungen (Ticket 04). Er hängt am Fremdschlüssel der Datenbank und ist mit einer Attrappe in `test/gemeinschaft/kostenarten.test.ts` abgesichert; **Ticket 04 ersetzt sie durch eine echte Buchung** und kann die Attrappe streichen. Dieser eine Test kennt damit vorübergehend einen Tabellennamen, was die Testregeln der Spezifikation sonst ausschließen — bewusst in Kauf genommen, damit das Kriterium nicht ungeprüft bleibt.

**Aus dem Review nachgezogen:**

- `kostenartAendern` hat die gespeicherte Umlagefähigkeit verworfen, wenn der Aufruf sie nicht mitbrachte: ein bloßes Umbenennen fiel auf die Katalogvorbelegung zurück und nahm die Entscheidung der verwaltenden Person stillschweigend zurück. Jetzt bleibt der gespeicherte Wert stehen; Regressionstest vorhanden.
- Katalog und Kostenarten kommen als eine Auskunft `kostenartenuebersicht()` aus Seam A, statt in der HTTP-Schicht zusammengesetzt zu werden — wie `einheitenuebersicht()` aus Ticket 02.
- § 2 Nr. 15 BetrKV trägt einen Hinweis darauf, dass das Nebenkostenprivileg für Kabelanschlüsse zum 1. Juli 2024 entfallen ist. Die Vorbelegung bleibt „umlagefähig"; sie ist ein Vorschlag, keine Auskunft über den Einzelfall.
