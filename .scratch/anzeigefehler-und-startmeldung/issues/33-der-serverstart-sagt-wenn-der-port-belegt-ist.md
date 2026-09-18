# 33 — Der Serverstart sagt, wenn der Port belegt ist

**What to build:** Wer die Anwendung ein zweites Mal startet, ohne zu merken, dass sie schon läuft,
bekommt `Unhandled 'error' event`, zehn Zeilen Node-Interna und irgendwo darin `EADDRINUSE`. Die
verwaltende Person ist keine Entwicklerin; für sie ist das ein Absturz ohne Grund — und der Grund
ist der harmloseste, den es gibt.

Nach diesem Ticket sagt der Start in einem Satz, dass der Port belegt ist und die Anwendung
vermutlich bereits läuft, und beendet sich mit einem Fehlschlag-Status, damit ein Startskript den
Fehlversuch bemerkt.

Übersetzt wird **nur** dieser eine Fall. Jeder andere Startfehler wird unverändert weitergereicht
und erscheint mit seinem Stapelauszug: eine Fehlerbehandlung, die alles abfängt, verschluckt genau
die Ursachen, die niemand vorhergesehen hat, hinter einer Meldung, die dann falsch ist.

Der Port bleibt fest verdrahtet. Ihn konfigurierbar zu machen wäre die naheliegende Anschlussidee
und ist hier keine: ein Nutzer, ein Rechner, eine Anwendung (ADR-0004).

Geprüft wird von Hand, indem die Anwendung ein zweites Mal gestartet wird, während die erste läuft.
Eine Naht dafür zu bauen hieße, das Hochfahren aus dem Startskript herauszulösen, damit ein Test es
aufrufen kann — mehr neue Struktur als behobener Fehler.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Ein zweiter Start bei belegtem Port meldet in einem Satz, dass der Port belegt ist und die Anwendung vermutlich schon läuft
- [ ] Kein Stapelauszug in diesem Fall
- [ ] Der Prozess endet mit einem Fehlschlag-Status
- [ ] Jeder andere Startfehler erscheint unverändert mit seinem Stapelauszug
- [ ] Der Port bleibt fest verdrahtet
- [ ] Die vorhandenen Tests laufen unverändert durch
