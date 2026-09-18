# 31 — Die Knopfregel trifft nur noch Knöpfe

**What to build:** Auf der Verteilungsseite ist der Knopf „Übernehmen" am rechten Rand
abgeschnitten, und der Satz unter der Personenzahl-Tabelle — „Die Personenzahl der Gemeinschaft ist
eine eigene Angabe und nicht die des Mietverhältnisses. Übernommen wird sie durch Sie und nie von
selbst." — endet mitten im Wort. Gemessen bei 1470 Pixel Fensterbreite: Karte 958 Pixel, Tabelle
darin 1041.

Die Ursache ist eine Regel im Stylesheet, die der letzten Zelle einer Tabellenzeile den
Zeilenumbruch nimmt. Gemeint ist die Spalte der Knöpfe — der Kommentar daneben sagt es: „Die Spalte
der Knöpfe drängt sich nicht vor." Getroffen wird jede letzte Zelle, auch die Fußzeile mit einem
ganzen Satz darin, und ein Satz ohne Umbruch macht die Tabelle so breit wie er selbst.

Nach diesem Ticket prüft die Regel, ob die Zelle einen Knopf enthält. Der Satz bricht dann um, die
Tabelle passt in ihre Karte, und der Knopf „Übernehmen" steht ganz da. Die Knöpfe in allen anderen
Tabellen bleiben nebeneinander und rechtsbündig.

Dass die Regel auf die Stelle zielt statt auf den Zweck, hat schon einmal geschadet: die Klasse für
leere Tabellen musste `td.leer` heißen statt `.leer`, „sonst gewinnt die Rechtsbündigkeit der
Knopfspalte" — ein Workaround für dieselbe Ursache. Er wird durch diese Änderung überflüssig und
**bleibt trotzdem stehen**: ihn zurückzubauen ist eine Änderung ohne sichtbaren Gewinn an einer
Stelle, die zentriert ist und es bleiben soll.

Ein Wähler, der auf den Inhalt einer Zelle sieht, ist hier unbedenklich: die Oberfläche läuft im
Browser der verwaltenden Person auf deren eigenem Rechner (ADR-0004), und gedruckt wird durch einen
installierten Chrome, Chromium oder Edge (ADR-0007). Es gibt keinen fremden Browser, auf den
Rücksicht zu nehmen wäre.

Geprüft wird von Hand im Browser — die Oberfläche hat keine Tests und bekommt für diese Änderung
auch keine.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Die Regel greift nur noch auf letzte Zellen, die einen Knopf enthalten
- [ ] Die Karte der Personenzahlen auf der Verteilungsseite hat bei 1470 Pixel Fensterbreite keinen waagerechten Überhang mehr
- [ ] Der Knopf „Übernehmen" ist vollständig sichtbar, der Hinweissatz vollständig lesbar
- [ ] Die Knöpfe in den übrigen Tabellen stehen weiterhin nebeneinander und rechtsbündig
- [ ] Der Workaround `td.leer` bleibt unverändert; leere Tabellen sind weiterhin zentriert
- [ ] Die vorhandenen Tests laufen unverändert durch
