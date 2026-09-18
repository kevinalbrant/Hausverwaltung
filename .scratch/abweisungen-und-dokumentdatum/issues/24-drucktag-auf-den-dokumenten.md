# 24 — Drucktag auf den Dokumenten

**What to build:** Kein erzeugtes Dokument trägt heute einen Tag. Der Eigentümer bekommt eine undatierte Jahresabrechnung, der Mieter eine undatierte Betriebskostenabrechnung — und bei ihm hängt an dieser Frage die Abrechnungsfrist des § 556 Abs. 3 BGB.

Nach diesem Ticket trägt jedes der vier Dokumente seinen Drucktag, ausgeschrieben und mit dem Ort des Absenders: „Berlin, 18. September 2026". Er steht rechtsbündig unter der Fassungsmarke, oberhalb der Empfängeranschrift. Der Ort stammt aus der Anschrift dessen, der das Blatt verschickt — bei Gesamtabrechnung, Einzelabrechnung und Wirtschaftsplan die Gemeinschaft, bei der Betriebskostenabrechnung der vermietende Eigentümer (ADR-0010). Fehlt der Ort, steht der Tag allein.

Der Drucktag gehört **nicht** zur Fassung. Er reiht sich in das ein, was die Stammdaten bereits als „beim Druck aktuell gelesen" ankündigen: Kopfzeile, Fußzeile, Anschreiben. Ein Nachdruck trägt deshalb den Tag des Nachdrucks, und die Auskunft, wann abgerechnet wurde, bleibt bei der Fassungshistorie. Das wird als **ADR-0013** festgehalten, samt der Gegenposition — ein eingefrorenes Abschlussdatum wäre der bessere Fristnachweis gewesen.

Der Tag kommt als Angabe herein und nicht aus einer Uhr im Fachcode: die vier Dokumentbefehle beider Anwendungsschnittstellen nehmen ihn optional entgegen, ohne Angabe gilt heute in der Zeitzone des Rechners (wie beim Stichtag der Einheitenübersicht), und die HTTP-Schicht füllt ihn. Das ist keine fachliche Entscheidung, sondern dieselbe Sorte Eingabe wie der Anfragekörper — und es ist der Grund, aus dem die fünf Schnappschüsse morgen noch grün sind.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Die vier Dokumentbefehle nehmen einen optionalen Drucktag entgegen; ohne Angabe gilt der heutige Tag
- [ ] Alle vier Dokumente tragen den Tag ausgeschrieben mit Ort, rechtsbündig unter der Fassungsmarke
- [ ] Der Ort ist der des Absenders: Gemeinschaft bei den dreien, vermietender Eigentümer bei der Betriebskostenabrechnung
- [ ] Ohne Ort in der Anschrift steht der Tag allein, ohne übriggebliebenes Trennzeichen
- [ ] Die HTTP-Schicht füllt den Drucktag; kein Dokumentmodul liest eine Uhr
- [ ] Die fünf Schnappschüsse geben einen festen Drucktag mit und sind erneuert
- [ ] ADR-0013 hält die Entscheidung samt der verworfenen Gegenposition fest
