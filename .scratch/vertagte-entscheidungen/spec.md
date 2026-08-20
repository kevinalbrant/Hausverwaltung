# Vertagte Entscheidungen — Nacharbeit zum Kernsystem

Status: ready-for-agent

Fortsetzung von `.scratch/hausverwaltung/spec.md`. Das Kernsystem ist gebaut (Tickets 01–17, 248 Tests). Diese Spezifikation räumt auf, was diese Tickets ausdrücklich vertagt haben. Die Ticketnummern laufen weiter bei 18, damit sie in Commit-Nachrichten eindeutig bleiben.

## Problem Statement

Sieben Punkte hat das Kernsystem beim Bauen benannt und liegen lassen. Zwei davon sind keine Schulden, sondern Löcher im Modell:

**Dasselbe Geld wird zweimal eingetippt, und nichts gleicht es ab.** Ein Vorschuss begründet die Abrechnungsspitze, zählt aber nicht auf den Kontostand. Die verwaltende Person muss den Zahlungseingang zusätzlich als Buchung erfassen, damit die Vermögensübersicht ihn sieht. Tut sie es nicht, ist die Abrechnungsspitze richtig und das ausgewiesene Vermögen der Gemeinschaft zu niedrig — und niemand merkt es, weil keine der beiden Zahlen die andere prüft. Tut sie es mit abweichendem Betrag, ebenso wenig. Ticket 07 hat das notiert und an Ticket 08 weitergereicht; Ticket 08 hat es nicht aufgegriffen.

**Die Betriebskostenabrechnung behauptet Zahlungen, die sie nicht kennt.** Auf dem Blatt steht „Ihre Vorauszahlungen auf die Betriebskosten" — eine Tatsachenbehauptung über eine Zahl, die aus dem monatlichen Betrag des Mietvertrags gerechnet ist. Hat der Mieter vier Monate nicht gezahlt, weist die Abrechnung trotzdem zwölf Monate aus, der Saldo fällt um den Fehlbetrag zu günstig aus, und der vermietende Eigentümer verschickt das Blatt unverändert — so ist es gedacht. Er verzichtet damit unwissentlich auf eine Nachforderung.

Drei weitere sind bewusste Einschränkungen, die ihre eigene Rücknahme angekündigt haben. Der Ablesedienst kann gutschreiben, das System kennt keine negativen Heizkostenbeträge. Ein Eigentümer bekommt sein Guthaben zurück, das System kennt keine negativen Vorschüsse — mit der Behebung des ersten Lochs wird daraus ein fehlender Betrag im Kontostand. Und die Personenzahl der Gemeinschaft veraltet stumm, während die Mietverhältnisse die aktuelle führen.

Der siebte ist Oberflächenschuld: `aendere`, `schliessen` und `hinweis` stehen in zwölf Seiten wortgleich. Die Tickets 05, 06 und 07 haben die Zusammenziehung dreimal vertagt, jedes Mal mit derselben Begründung — es wäre ein Umbau an fremden, ausgelieferten Seiten. Diese Begründung wird mit jeder Seite stärker; sie ist damit keine Vertagung mehr, sondern eine Entscheidung, die sich nicht ausspricht.

## Solution

Sechs Tickets, die diese Punkte schließen, ohne den Zuschnitt des Systems zu ändern. Zwei Grundsätze tragen die Lösungen:

**Fehler unmöglich machen statt unwahrscheinlich.** Der Vorschuss wird eine Geldbewegung und zählt auf den Kontostand — die Doppelerfassung entfällt, statt gegen sie geprüft zu werden. Er tut das nach dem Vorbild der Umbuchung, als eigene Vorgangsart ohne Kostenart und ohne Umlagerelevanz, und kann deshalb strukturell nie in die Kostenverteilung geraten (ADR-0011).

**Was das System nicht weiß, nicht behaupten.** Die geleistete Vorauszahlung wird erfassbar, und das Blatt sagt, welche der beiden Zahlen es ausweist. Der Personenzahlvorschlag schlägt bei mehreren Mietverhältnissen nichts vor, statt eine von vier vertretbaren Regeln stillschweigend zur Regel zu machen. Die Rückstandsanzeige, die es nur gibt, um Säumigkeit zu zeigen, zählt Erstattungen nicht mit und sagt das dazu.

Die Kontextgrenze aus ADR-0002 bleibt unangetastet. Wo die Gemeinschaft von der Vermietung profitieren soll — beim Personenzahlvorschlag —, geht das über die Oberfläche und eine Handlung der verwaltenden Person, nicht über einen Import (ADR-0012).

## User Stories

### Vorschuss als Geldbewegung (Tickets 19 und 20)

1. Als verwaltende Person möchte ich beim Erfassen eines Vorschusses das Bankkonto angeben, auf dem er eingegangen ist, damit ich denselben Zahlungseingang nicht zusätzlich als Buchung eintippen muss.
2. Als verwaltende Person möchte ich, dass ein erfasster Vorschuss den Stand seines Bankkontos erhöht, damit die Vermögensübersicht das Geld der Gemeinschaft vollständig zeigt.
3. Als verwaltende Person möchte ich, dass ein Vorschuss weder eine Kostenart noch ein Umlage-Merkmal trägt, damit er nicht versehentlich ein zweites Mal auf die Eigentümer verteilt werden kann.
4. Als verwaltende Person möchte ich eine Erstattung an einen Eigentümer als Vorschuss mit negativem Betrag erfassen, damit die Rückzahlung eines Guthabens im Kontostand erscheint.
5. Als verwaltende Person möchte ich, dass eine Erstattung in die Abrechnungsspitze ihrer Periode eingeht, damit ein Eigentümer, der im März 340 € zurückbekam, für dieses Jahr auch 340 € weniger geleistet hat.
6. Als verwaltende Person möchte ich, dass eine Erstattung sich wie jeder Vorschuss nach den Kosten auf die Einheiten des Eigentümers verteilt, damit ADR-0006 auch für die Gegenrichtung gilt.
7. Als verwaltende Person möchte ich, dass die Rückstandsanzeige Erstattungen **nicht** mitzählt, damit ein Eigentümer, der sein Guthaben zurückbekam und danach voll zahlt, nicht als säumig erscheint.
8. Als verwaltende Person möchte ich in der Rückstandsanzeige lesen, dass sie Erstattungen auslässt, damit ich die Zahl nicht gegen die Abrechnungsspitze halte und einen Widerspruch vermute.
9. Als verwaltende Person möchte ich, dass ein Vorschuss auf einem Bankkonto einer abgeschlossenen Periode nicht mehr veränderbar ist, damit eine Fassung ein Stand bleibt.
10. Als verwaltende Person möchte ich, dass ein Vorschuss ohne Bankkonto abgewiesen wird, damit keine Zahlung erfasst wird, die im Vermögen fehlt.

### Personenzahl aus den Mietverhältnissen (Ticket 21)

11. Als verwaltende Person möchte ich beim Festlegen der Personenzahlen sehen, welche Zahl die Mietverhältnisse einer Einheit für diese Periode nahelegen, damit ich die Angabe der Gemeinschaft nicht aus dem Gedächtnis pflege.
12. Als verwaltende Person möchte ich diesen Vorschlag mit einem Knopf übernehmen, damit ich ihn nicht abtippe.
13. Als verwaltende Person möchte ich, dass bei mehreren Mietverhältnissen einer Einheit in derselben Periode **kein** Vorschlag gemacht wird, sondern die Zeiträume mit ihren Personenzahlen angezeigt werden, damit ich selbst entscheide, welche Zahl fürs Jahr gilt.
14. Als verwaltende Person möchte ich sehen, wenn die hinterlegte Personenzahl der Gemeinschaft von der des Mietverhältnisses abweicht, damit ich merke, dass eine von beiden veraltet ist.
15. Als verwaltende Person möchte ich, dass eine solche Abweichung angezeigt und nicht selbsttätig berichtigt wird, damit die Software mir keine Entscheidung abnimmt, die von einem Beschluss abhängen kann, den sie nicht kennt.
16. Als verwaltende Person möchte ich für selbstgenutzte Einheiten ohne Mietverhältnis weiterhin von Hand erfassen, ohne dass mich ein leerer Vorschlag als Fehler anspricht.
17. Als verwaltende Person möchte ich, dass die Übernahme ein gewöhnliches Festlegen der Personenzahlen ist, damit sie in einer abgeschlossenen Periode genauso abgewiesen wird wie jede andere Änderung.

### Gutschriften des Ablesedienstes (Ticket 22)

18. Als verwaltende Person möchte ich einen negativen Heizkostenbetrag erfassen können, damit ich eine Gutschrift des Ablesedienstes abbilden kann.
19. Als verwaltende Person möchte ich, dass ein negativer Betrag als vollwertige Angabe gilt und die Abrechnung nicht unvollständig macht, damit das Dokument trotzdem entsteht.
20. Als verwaltende Person möchte ich beim Erfassen eines negativen Betrags den Hinweis lesen, dass die Korrektur der betroffenen Periode der sauberere Weg wäre, damit ich die Wahl bewusst treffe.
21. Als verwaltende Person möchte ich diesen Hinweis übergehen können, damit ich für eine Gutschrift von zwölf Euro nicht acht berichtigte Abrechnungen verschicken muss.
22. Als Mieter möchte ich eine Gutschrift in meiner Abrechnung wiederfinden, damit der ausgewiesene Saldo dem entspricht, was ich bekomme.

### Geleistete Vorauszahlung (Ticket 23)

23. Als verwaltende Person möchte ich je Mietverhältnis und Wirtschaftsperiode die tatsächlich geleistete Vorauszahlung erfassen, getrennt nach Betriebs- und Heizkosten, damit die Abrechnung nicht behauptet, was sie nicht weiß.
24. Als verwaltende Person möchte ich, dass ohne erfassten Wert weiterhin der aus dem Monatsbetrag abgeleitete gilt, damit ich für pünktlich zahlende Mieter nichts zu tun habe.
25. Als verwaltende Person möchte ich einen erfassten Wert wieder entfernen können, damit ein irrtümlich eingetragener Betrag nicht dauerhaft gilt.
26. Als verwaltende Person möchte ich, dass ein erfasster Wert von null etwas anderes ist als kein erfasster Wert, damit „hat nichts gezahlt" abbildbar ist.
27. Als verwaltende Person möchte ich Betriebs- und Heizkosten getrennt erfassen können, damit ich einen Mieter abbilden kann, der das eine zahlte und das andere nicht.
28. Als Mieter möchte ich auf dem Blatt lesen, ob die ausgewiesene Zahl die vereinbarte oder die von mir geleistete Vorauszahlung ist, damit ich die Abrechnung nachvollziehen kann.
29. Als Mieter möchte ich bei der vereinbarten Vorauszahlung die Rechnung dahinter sehen — etwa „12 × 145,00 €" —, damit ich nachprüfen kann, woher die Zahl kommt.
30. Als vermietender Eigentümer möchte ich, dass auf der Abrechnung **kein** Zahlungsrückstand ausgewiesen wird, damit das Dokument eine Abrechnung bleibt und keine Mahnung.
31. Als verwaltende Person möchte ich in der Übersicht der Abrechnungen einer Periode sehen, für welche Mietverhältnisse ein geleisteter Wert erfasst ist, damit ich weiß, wo ich noch nachtragen muss.

### Oberfläche (Ticket 18)

32. Als verwaltende Person möchte ich, dass sich alle Seiten beim Ändern, Speichern und Melden gleich verhalten, damit ich mich nicht je Seite umgewöhne.
33. Als Entwickler möchte ich den wiederholten Formularzustand an einer Stelle haben, damit eine Änderung am Verhalten nicht zwölf Dateien betrifft.

## Implementation Decisions

### Vorschuss als Geldbewegung (ADR-0011)

- Der **Vorschuss** bekommt ein Bankkonto als Pflichtangabe. Er bleibt seine eigene Vorgangsart und erzeugt **keine Buchung**: der Stand eines Bankkontos ist die Summe aus Buchungen, Umbuchungen und Vorschüssen. Das ist die Bauart, die die Umbuchung schon hat.
- Er trägt weiterhin **keine Kostenart und keine Umlagerelevanz**. Die verworfene Alternative — eine erzeugte Buchung — hätte eine Kunst-Kostenart „Vorschüsse" erzwungen, deren Umlage-Merkmal die stillste Fehlerquelle des Systems um einen Fall erweitert hätte. Die Begründung steht in ADR-0011.
- Die Nichtnegativitätsprüfung entfällt. Ein negativer Vorschuss ist eine **Erstattung**; die Aufteilung auf die Einheiten braucht dafür keine Änderung, weil die Verteilungsfunktion den Betrag ohne Vorzeichen verteilt und das Ergebnis das Vorzeichen zurückbekommt. ADR-0006 gilt unverändert.
- Die **Rückstandsanzeige** zählt nur Vorschüsse mit positivem Betrag. Die Abrechnungsspitze zählt weiterhin alle. Die Anzeige weist in ihrer Fußzeile darauf hin, dass sie Erstattungen auslässt. Verworfen wurde ein Merkmal am Datensatz, das die Erstattung von anderen negativen Beträgen unterscheidet: es verlangte von der verwaltenden Person eine Unterscheidung, deren Folgen sie nicht sieht.
- **Migration**: die Spalte wird als `NOT NULL` angelegt; die vorhandenen Datensätze (zwei, Spieldaten) bekommen das erste Bankkonto zugewiesen. Die Prüfung auf offene Periode gilt für Vorschüsse wie bisher.
- Betroffen ist die Anwendungsschnittstelle **Gemeinschaft**: das Erfassen und Ändern eines Vorschusses, die Bankkontoliste mit Stichtag, die Vermögensübersicht und die Rückstandsanzeige.

### Personenzahlvorschlag (ADR-0012)

- Die Anwendungsschnittstelle **Vermietung** bekommt eine Abfrage, die je Einheit und Wirtschaftsperiode sagt, was die Mietverhältnisse nahelegen. Sie liefert entweder eine eindeutige Zahl (genau ein Mietverhältnis in der Periode) oder die Zeiträume mit ihren Personenzahlen und **keinen** Vorschlag.
- Die Regel liegt bewusst dort und nicht in der Oberfläche: welche Zahl bei einem Mieterwechsel gilt, ist eine fachliche Entscheidung, und die Oberfläche trifft in diesem System keine. Dort wäre sie ungetestet und unauffindbar.
- Die **Oberfläche** ruft beide Anwendungsschnittstellen an und löst mit dem bestehenden Gemeinschaftsbefehl `personenzahlenFestlegen` aus. Kein Modul der Gemeinschaft importiert die Vermietung; kein Modul der Vermietung schreibt in die Gemeinschaft. Die Leseschnittstelle bleibt unverändert — der Verkehr läuft in die andere Richtung und über eine Handlung.
- Die Abweichung zwischen hinterlegter und vorgeschlagener Zahl wird **angezeigt und nicht berichtigt** — dieselbe Haltung wie bei überlappenden Mietverhältnissen und verwaisten Heizkostenbeträgen.

### Gutschriften

- Die Nichtnegativitätsprüfung am **Heizkostenbetrag** entfällt. Ein negativer Betrag ist eine Angabe und zählt deshalb nicht zu den offenen Heizkosten; er sperrt die PDF-Ausgabe nicht.
- Beim Erfassen eines negativen Betrags weist die Oberfläche auf die Alternative hin, die betroffene Periode zu öffnen und zu berichtigen. Sie erzwingt sie nicht: gesetzliche Regeln sind in diesem Modell Voreinstellungen und keine Invarianten.
- Die tagesanteilige Aufteilung braucht keine Änderung — sie benutzt dieselbe Verteilungsfunktion, die vorzeichenbehaftete Beträge bereits behandelt.

### Geleistete Vorauszahlung

- Ein Datensatz je **Mietverhältnis, Wirtschaftsperiode und Art** (Betriebskosten / Heizkosten) mit der Jahressumme. Dieselbe Bauart wie der Heizkostenbetrag aus Ticket 15 — eine Zahl von außen, die entgegengenommen und nicht nachgerechnet wird — und sie erbt dessen Regeln: Erfassen und Entfernen als zwei Vorgänge, ein Ziel, das die Periode nicht kennt, wird abgewiesen, und nach nachträglicher Verschiebung verwaiste Beträge werden angezeigt statt verworfen.
- Ein Feld am Mietverhältnis scheidet aus, weil ein Mietverhältnis mehrere Perioden überspannen kann. Ein Datensatz je Monat wäre das Zahlungsjournal, das ausdrücklich nicht Gegenstand dieses Systems ist.
- Ohne erfassten Wert gilt der **abgeleitete**: Monatsbetrag mal Monate, angebrochene Monate tagesanteilig, jedes Mietverhältnis für sich — die Regel aus Ticket 16 bleibt unverändert.
- Auf dem **Blatt** unterscheiden sich die Wortlaute: abgeleitet trägt die Rechnung mit („Vereinbarte Vorauszahlungen, 12 × 145,00 €"), erfasst nennt die Zahl als geleistete. Ein Fehlbetrag wird **nicht** als eigene Zeile ausgewiesen — eine im Abrechnungsschreiben versteckte Forderung ginge unter und machte die Abrechnung angreifbar; der Vermieter mahnt getrennt.
- Am Bildschirm steht dieselbe Angabe wie auf dem Blatt, wie schon bei der Maßstabsspalte aus Ticket 17.

### Oberfläche

- Der wiederholte Formularzustand (`aendere`, `schliessen`, `hinweis`) wird in einen Haken gezogen. Umgestellt werden zunächst die drei Seiten mit den meisten Wiederholungen; jede weitere zieht nach, wenn sie ohnehin angefasst wird.
- Kein Testnetz für diesen Umbau: die Spezifikation schließt automatisierte Tests für die Oberfläche aus, weil sie keine Entscheidungen enthält. Eines nur für diesen Umbau zu bauen, kehrte eine dokumentierte Entscheidung für eine Woche um und hinterließe Tests, die niemand pflegt.

## Testing Decisions

Ein guter Test erteilt dem System fachliche Aufträge und prüft das fachliche Ergebnis; er kennt weder Tabellennamen noch interne Funktionen. Tests laufen gegen eine echte SQLite-Datenbank, nicht gegen Attrappen. Das gilt hier unverändert — Prior Art sind die 248 bestehenden Tests unter `test/gemeinschaft/` und `test/vermietung/`.

**Es entsteht kein neuer Seam.** Alles Prüfbare liegt an den beiden vorhandenen:

**Seam A — Anwendungsschnittstelle Gemeinschaft.** Neu abgedeckt: dass ein erfasster Vorschuss den Kontostand und die Vermögensübersicht erhöht; dass ein Vorschuss ohne Bankkonto abgewiesen wird; dass eine Erstattung den Kontostand mindert und in die Abrechnungsspitze ihrer Periode eingeht; dass sie sich nach ADR-0006 auf die Einheiten des Eigentümers verteilt; dass die Rückstandsanzeige sie auslässt, während die Abrechnungsspitze sie zählt; dass ein Vorschuss einer abgeschlossenen Periode unveränderlich ist.

**Seam B — Anwendungsschnittstelle Vermietung.** Neu abgedeckt: der Personenzahlvorschlag bei genau einem Mietverhältnis, bei mehreren und bei keinem; ein negativer Heizkostenbetrag als vollwertige Angabe, die nicht zu den offenen zählt, samt seiner Wirkung auf den Saldo; die geleistete Vorauszahlung — erfasst, entfernt, null erfasst gegen nicht erfasst, getrennt nach Art —, ihr Vorrang vor dem abgeleiteten Wert und ihr Verhalten bei nachträglich verschobenem Mietverhältnis. Seam B läuft wie bisher gegen die echte Gemeinschaft.

**Schnappschüsse.** Der bestehende HTML-Schnappschuss der Betriebskostenabrechnung an Seam B wird um den Fall des erfassten Werts erweitert, damit beide Wortlaute belegt sind. Er prüft weiterhin Beträge, Adressat und Fassungsnummer und keine Bytes.

**Ohne Tests.** Ticket 18 vollständig, sowie die Anzeige der Personenzahl-Abweichung und der Hinweis auf die Periodenkorrektur — Darstellung ohne eigene Entscheidung. Die Entscheidungen dahinter liegen an Seam B und sind dort geprüft.

## Out of Scope

- **Ein Zahlungsjournal für Mieter.** Erfasst wird eine Jahressumme je Art, keine einzelne Zahlung. Kein Forderungssaldo, kein Mahnwesen, keine Zahlungshistorie — die Ausnahme zu „keine Mietzahlungen" ist eng und in der ursprünglichen Spezifikation als solche vermerkt.
- **Ein Zahlungsrückstand auf der Betriebskostenabrechnung.** Der Fehlbetrag wirkt auf den Saldo, wird aber nicht als eigene Zeile ausgewiesen.
- **Selbsttätiges Übernehmen der Personenzahl.** Kein Abgleich im Hintergrund, keine Warnung beim Abschluss, keine Regel für den Mehrfachfall.
- **Ein Merkmal, das Erstattungen von anderen negativen Vorschüssen unterscheidet.** Verworfen; die Rückstandsanzeige sieht bei jedem negativen Betrag weg.
- **Verbrauchsabhängige Heizkostenverteilung.** Unverändert außerhalb: Gutschriften kommen fertig herein wie alle Heizkostenbeträge.
- **Der vollständige Umbau aller zwölf Seiten** in einem Zug, und ein Testnetz für die Oberfläche.
- **Ein Abgleich zwischen Vorschüssen und Buchungen.** Er wird durch Ticket 19 gegenstandslos: die Doppelerfassung entfällt, statt geprüft zu werden.

## Further Notes

- **Blockierkanten.** Nur zwei sind echt: **20 hängt an 19** (eine Erstattung braucht den Ort, an dem sie wirkt — solange der Vorschuss keine Geldbewegung ist, gibt es ihn nicht), und **21 und 23 hängen an 18** (beide arbeiten an Seiten, die der Formular-Haken umstellt). **18, 19 und 22 sind sofort startbar.** Eine früher angenommene Kante 18 → 23 wegen „fasst Formulare an" hat sich beim Nachsehen als zu grob erwiesen und ist in die konkrete Seitenauswahl von 18 übersetzt.
- **Reihenfolge.** 22 ist von allem unabhängig und der kleinste Einstieg. 19 ist das schwerste und das einzige mit Migration — und wird mit jedem echt erfassten Jahr teurer, was für einen frühen Termin spricht, unabhängig von allem anderen.
- **Ticket 18 ist der Prefactor**, nicht bloß Schuldentilgung: seine Seitenauswahl folgt dem, was 21 und 23 danach anfassen. Make the change easy, then make the easy change.
- **Warum 19 und 20 getrennt sind.** Beim Zuschnitt zunächst als ein Ticket geplant, mit dem Argument, der Zwischenstand sei unfertig — ein Vorschuss, der auf den Kontostand zählt, aber noch nicht zurückgezahlt werden kann. Das Argument trägt nicht: dieser Zustand ist der heutige plus die Behebung des Lochs, für sich vorführbar und auslieferbar. Zusammen wären es Schema, Kontostand, Vermögensübersicht, Formular, Prüfungslockerung, Rückstandsanzeige und Tests in einem Kontextfenster.
- **Die Datenlage entschärft 19.** Die SQLite-Datei enthält nur Spieldaten — zwei Buchungen, zwei Vorschüsse, eine Fassung. Die Migration ist billig; sie wird es nicht bleiben, sobald echte Jahre erfasst sind. Das ist ein Grund, 19 nicht weiter aufzuschieben.
- **Die Personenzahl war halb entschieden.** `src/gemeinschaft/CONTEXT.md` hält seit Ticket 14 fest, dass es zwei Angaben sind und nicht eine. Offen war nur der zweite Teil der Notiz aus Ticket 05 — ob die Oberfläche die Abweichung sichtbar machen muss. Ticket 21 beantwortet ihn; das Glossar brauchte dafür einen Satz und keine Überarbeitung.
- **Das fehlende Vorbild-Dokument** bleibt offen. Die ursprüngliche Spezifikation nennt es unter „Further Notes": das Layout entstand aus den inhaltlichen Pflichtangaben, weil das reale Abrechnungsschreiben nicht vorlag. Ticket 23 ändert einen Wortlaut auf diesem Blatt und macht den Abgleich damit nicht dringender, aber auch nicht billiger. Er ist weiterhin fällig, sobald das Dokument auftaucht.
- **Was diese Nacharbeit nicht anfasst**, obwohl es benannt ist: das je Buchung überschreibbare Umlage-Merkmal bleibt die stillste Fehlerquelle des Systems, und nichts warnt davor. Ticket 19 erweitert sie immerhin nicht — das war das entscheidende Argument gegen die Kunst-Kostenart.
