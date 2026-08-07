# 03 — Kostenarten mit Umlagefähigkeit

**What to build:** Die verwaltende Person legt die Kostenarten an, unter denen Ausgaben eingeordnet werden — Versicherung, Hausreinigung, Verwaltungskosten, Erhaltungsaufwand und so weiter. Jede Kostenart trägt das Merkmal, ob ein Vermieter diese Kosten an seinen Mieter weitergeben darf. Das Merkmal ist nach dem Betriebskostenkatalog sinnvoll vorbelegt, damit die verwaltende Person ihn nicht auswendig kennen muss, und überschreibbar, weil gesetzliche Regeln in diesem System Voreinstellungen sind und keine Invarianten.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Kostenarten sind anleg-, umbenenn- und auflistbar
- [ ] Jede Kostenart trägt ein Merkmal „auf Mieter umlagefähig"
- [ ] Beim Anlegen einer Kostenart aus dem Betriebskostenkatalog ist das Merkmal vorbelegt
- [ ] Das Merkmal ist jederzeit überschreibbar, ohne dass eine Warnung die Eingabe blockiert
- [ ] Eine Kostenart, auf die bereits Buchungen verweisen, kann nicht gelöscht werden
