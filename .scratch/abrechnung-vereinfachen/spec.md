# Jahreserfassung, vollständige Verteilung und nachvollziehbare Abrechnungen

Status: ready-for-agent

Stand: 01.12.2026. Das Zielbild wurde nach dem Grill-with-docs-Gespräch vom
Nutzer insgesamt bestätigt und anschließend mit `/mattpocock-skills:to-spec`
zur Spezifikation beauftragt. Diese Datei ist die veröffentlichte
Umsetzungsgrundlage im lokalen Issue-Tracker. Sie beschreibt Zielverhalten;
die Funktionen und das Updatepaket sind noch nicht implementiert.

## Problem Statement

Die verwaltende Person möchte Rechnungen für ein bestimmtes Jahr erfassen
und die Kosten verständlich auf die Einheiten verteilen. Heute muss sie
zusätzlich einen genauen Tag und einen Beschreibungstext eingeben. Die
Anwendung ordnet die Rechnung anhand des Zahlungstags zu, obwohl die Person
sie dem Jahr zurechnen möchte, zu dem die Kosten gehören.

Die Eingabe „Feste Anteile“ ist missverständlich: Bei 8.000 Euro Gesamtkosten
und dreimal 1.000 verteilt die Anwendung proportional dreimal rund
2.666,67 Euro. Erwartet werden hingegen ausdrücklich eingetragene
Eurobeträge und eine Meldung, dass noch 5.000 Euro unverteilt sind. Ein
allgemeiner Schlüssel für verbrauchte Mengen fehlt. MEA wird automatisch
angenommen und erscheint dadurch auch ohne ausdrückliche Auswahl.

Personenzahlen sind im aktuellen Projekt bereits ohne Mietverhältnis
hinterlegbar, aber schwer auffindbar und nicht als zeitlicher Verlauf
erfassbar. Die Erfassung von zwölf Vorschüssen ist unnötig aufwendig. Der
separate Heizkostenbereich erzeugt einen zweiten Erfassungsweg; dieselben
Kosten können über die allgemeine Verteilung und einen externen Betrag
doppelt in eine Betriebskostenabrechnung gelangen.

Die PDFs zeigen Schlüsselbezeichnungen, aber nicht durchgehend die
konkreten Mengen, Verhältnisse und Ausgangsbeträge. Die Anwendung ist bereits
auf dem Windows-PC des Nutzers installiert. Eine Lösung muss daher die
Bedienung, die Rechenregeln, die Dokumente und die Übernahme vorhandener
Daten gemeinsam behandeln.

## Solution

Die verwaltende Person erfasst eine Rechnung mit Kostenart, Betrag und dem
Jahr, zu dem sie fachlich gehört. Ein genauer Zahlungstag und ein freier
Beschreibungstext sind dafür nicht verpflichtend. Eine Rechnung für 2025
gehört zur Kostenabrechnung 2025, auch wenn sie erst 2026 bezahlt wurde.

Je Kostenart und Wirtschaftsperiode wird der Umlageschlüssel bewusst
gewählt. Neben den weiterhin verfügbaren berechneten Schlüsseln kommen
„Feste Eurobeträge“ und der allgemeine Schlüssel „Verbrauch“ hinzu. Bei
Verbrauch werden Mengen direkt eingegeben, beispielsweise 50 m³ oder
1.250,5 kWh; Zählerstände werden nicht verwaltet. Der Schlüssel ist für
Wasser, Heizung, Strom und frei benannte Kostenarten nutzbar. Es gibt keine
kombinierte Verteilung aus Wohnfläche und Verbrauch.

Die Anwendung zeigt laufend, was zugeordnet wurde und was noch fehlt.
Unvollständige Verteilungen sind als Entwurf speicherbar, aber nicht
abschließbar oder als endgültige Abrechnung druckbar. MEA wird nur bei
bewusster Auswahl angewandt und nur bei entsprechenden Positionen im PDF
gezeigt. Auch die Rücklagenzuführung erhält einen wählbaren Schlüssel.

Personenzahlen werden direkt je Einheit mit Änderungen „gültig ab“ gepflegt
und über Personentage gewichtet. Mieterabrechnungen bleiben ein optionaler
Zusatz unter „Mieter & Zeiträume“. Bei Mieterwechsel werden Verbrauchsmengen
je Nutzungszeitraum eingegeben; andere Kosten können weiterhin nach Tagen
aufgeteilt werden. Heizkosten werden über dieselben allgemeinen Eingaben
für feste Beträge oder Verbrauch bearbeitet. Der eigene Heizkostenbereich
entfällt, ohne vorhandene Angaben zu verlieren oder Kosten doppelt anzusetzen.

Vorschüsse können für Januar bis Dezember gemeinsam erfasst werden. Die
Monate bleiben einzeln änderbar oder auslassbar; nur tatsächlich bestätigte
Zahlungen werden übernommen. Vorschüsse werden dem Jahr zugeordnet, für das
sie bestimmt sind, auch wenn der Eingang später erfolgte.

Die verwaltende Person übernimmt Anfangs- und Endstand je Bankkonto und
Jahr vom Kontoauszug. Diese Bestände werden unabhängig von den zugeordneten
Rechnungen geführt. Die tatsächliche Rücklagenzuführung wird separat als
Jahresbetrag erfasst. Die vier vorhandenen PDF-Arten zeigen die jeweils
verwendeten Rechenwege und unterscheiden Kostenzuordnung und Bankbestände.
Ein neuer Windows-Installer aktualisiert die installierte Anwendung unter
Erhalt der bisherigen Daten und Fassungen.

## User Stories

1. Als verwaltende Person möchte ich einer Rechnung ihr zugehöriges Jahr zuweisen, damit sie in der passenden Kostenabrechnung erscheint.
2. Als verwaltende Person möchte ich eine Rechnung für 2025 auch bei Zahlung 2026 dem Jahr 2025 zuordnen, damit der Zahlungszeitpunkt die Kostenperiode nicht verschiebt.
3. Als verwaltende Person möchte ich neue Jahreskosten ohne genauen Zahlungstag erfassen, damit ich keine für meine Eingabe unnötige Tagesangabe nachtragen muss.
4. Als verwaltende Person möchte ich den Beschreibungstext einer Rechnung weglassen können, damit ich Kostenart und Jahr nicht noch einmal ausschreiben muss.
5. Als verwaltende Person möchte ich mehrere Rechnungen derselben Kostenart in einem Jahr erfassen und korrigieren können, damit die Jahressumme vollständig bleibt.
6. Als verwaltende Person möchte ich nach dem zugeordneten Jahr filtern, damit ich die Kosten einer Wirtschaftsperiode vollständig prüfen kann.
7. Als verwaltende Person möchte ich den Umlageschlüssel je Kostenart und Wirtschaftsperiode bewusst auswählen, damit die Verteilung keiner unbemerkten Voreinstellung folgt.
8. Als verwaltende Person möchte ich MEA weiter hinten in der Auswahl finden, damit es nicht als bevorzugter Schlüssel erscheint.
9. Als verwaltende Person möchte ich Wohnfläche, Einheitenzahl und Personenzahl weiterhin verwenden können, damit bestehende Verteilungswege erhalten bleiben.
10. Als verwaltende Person möchte ich je Einheit einen festen Eurobetrag eingeben, damit genau dieser Betrag zugeordnet wird.
11. Als verwaltende Person möchte ich bei 8.000 Euro und drei eingetragenen Beträgen von je 1.000 Euro die offene Differenz von 5.000 Euro sehen, damit die unvollständige Verteilung auffällt.
12. Als verwaltende Person möchte ich auch eine Überverteilung erkennen, damit beispielsweise 8.100 Euro nicht als vollständige Aufteilung von 8.000 Euro gelten.
13. Als verwaltende Person möchte ich, dass feste Eurobeträge unverändert bleiben, damit die Anwendung sie nicht automatisch proportional umrechnet.
14. Als verwaltende Person möchte ich nach einer Änderung der Gesamtkosten erneut auf eine Differenz hingewiesen werden, damit bisher passende Einzelbeträge nicht unbemerkt unpassend werden.
15. Als verwaltende Person möchte ich Gutschriften nachvollziehbar verteilen können, damit auch negative Kostenbeträge richtig berücksichtigt werden.
16. Als verwaltende Person möchte ich „Verbrauch“ bei jeder Kostenart wählen können, damit derselbe Eingabeweg für Wasser, Heizung und andere verbrauchsabhängige Kosten nutzbar ist.
17. Als verwaltende Person möchte ich je Verteilung eine passende Maßeinheit angeben, damit die eingegebenen Mengen verständlich sind.
18. Als verwaltende Person möchte ich die verbrauchte Menge direkt je Einheit eingeben, damit ich keine Anfangs- und Endzählerstände verwalten muss.
19. Als verwaltende Person möchte ich Verbrauchsmengen mit Nachkommastellen eingeben können, damit vorhandene Abrechnungswerte übernommen werden können.
20. Als verwaltende Person möchte ich den Gesamtverbrauch und die errechneten Kostenanteile sehen, damit ich die Verteilung prüfen kann.
21. Als verwaltende Person möchte ich leere Mengenfelder von ausdrücklich eingegebenen Nullwerten unterscheiden können, damit fehlende Angaben nicht als Nullverbrauch behandelt werden.
22. Als verwaltende Person möchte ich bei Kosten ohne verteilbaren Gesamtverbrauch eine verständliche Meldung erhalten, damit kein Betrag still verschwindet oder nach einem anderen Schlüssel verteilt wird.
23. Als verwaltende Person möchte ich angefangene Verteilungen als Entwurf speichern, damit ich fehlende Angaben später ergänzen kann.
24. Als verwaltende Person möchte ich alle konkreten Hindernisse für einen Abschluss sehen, damit ich die nötigen Berichtigungen gezielt vornehmen kann.
25. Als verwaltende Person möchte ich, dass eine unvollständige Abrechnung nicht endgültig abgeschlossen oder als Abrechnungs-PDF ausgegeben wird, damit keine ungeprüften Ergebnisse verschickt werden.
26. Als verwaltende Person möchte ich Personenzahlen direkt bei der Verteilung je Einheit erfassen können, damit dafür kein Mietverhältnis angelegt werden muss.
27. Als verwaltende Person möchte ich eine Personenänderung mit „gültig ab“ eintragen, damit Änderungen innerhalb eines Jahres berücksichtigt werden.
28. Als verwaltende Person möchte ich die Verteilung nach Personentagen nachvollziehen können, damit die Dauer einer Belegung in das Ergebnis eingeht.
29. Als verwaltende Person möchte ich Personenzahlen selbst bewohnter Einheiten erfassen, damit auch diese korrekt an der Verteilung teilnehmen.
30. Als verwaltende Person möchte ich fehlende Personenangaben erkennen können, damit die Anwendung keine Bewohnerzahl erfindet.
31. Als verwaltende Person möchte ich Mieterabrechnungen optional nutzen, damit die Gemeinschaftsverwaltung ohne Mieterdaten vollständig bedienbar bleibt.
32. Als vermietender Eigentümer möchte ich im Bereich „Mieter & Zeiträume“ nur die nötigen Abrechnungsdaten pflegen, damit keine unnötige Mietverwaltung entsteht.
33. Als vermietender Eigentümer möchte ich mehrere aufeinanderfolgende Mietverhältnisse einer Einheit erfassen können, damit ein Mieterwechsel korrekt abgerechnet werden kann.
34. Als vermietender Eigentümer möchte ich Verbrauchsmengen je Nutzungszeitraum angeben, damit ein erster Mieter mit 30 m³ und ein Nachmieter mit 70 m³ die entsprechenden Verbrauchsanteile tragen.
35. Als vermietender Eigentümer möchte ich, dass die Mengen der Nutzungszeiträume mit dem Jahresverbrauch der Einheit übereinstimmen, damit keine Menge fehlt oder doppelt berücksichtigt wird.
36. Als vermietender Eigentümer möchte ich Zeiträume ohne Mietverhältnis mit ihrem Anteil berücksichtigen, damit diese Kosten nicht auf die übrigen Mieter verschoben werden.
37. Als vermietender Eigentümer möchte ich nicht verbrauchsabhängige Kosten weiterhin nach dem Nutzungszeitraum aufteilen können, damit die bestehende Zeitverteilung erhalten bleibt.
38. Als verwaltende Person möchte ich fertige externe Kostenbeträge über die allgemeine Kostenerfassung übernehmen, damit kein eigener Heizkostenbereich erforderlich ist.
39. Als vermietender Eigentümer möchte ich extern bereits aufgeteilte Beträge einem Nutzungszeitraum zuordnen können, damit die fertige Berechnung unverändert übernommen werden kann.
40. Als vermietender Eigentümer möchte ich, dass ein übernommener externer Heizkostenbetrag genau einmal eingeht, damit dieselben Kosten nicht zusätzlich über eine zweite Position belastet werden.
41. Als verwaltende Person möchte ich einen Vorschuss-Monatsbetrag für Januar bis Dezember übernehmen, damit ich zwölf Zahlungen nicht einzeln neu anlegen muss.
42. Als verwaltende Person möchte ich vor der Übernahme eine Monatsübersicht sehen, damit ich die Sammelerfassung prüfen kann.
43. Als verwaltende Person möchte ich einzelne Monate ändern oder auslassen, damit abweichende oder ausgebliebene Zahlungen korrekt erfasst werden.
44. Als verwaltende Person möchte ich tatsächlich eingegangene Zahlungen ausdrücklich bestätigen, damit ein Monatsbetrag nicht als Beweis für zwölf Zahlungseingänge gilt.
45. Als verwaltende Person möchte ich bei einer erneuten Sammelerfassung vorhandene Zahlungen erkennen, damit keine Duplikate entstehen.
46. Als verwaltende Person möchte ich verspätete Vorschüsse ihrem zugehörigen Jahr zuordnen, damit beispielsweise ein im Januar 2026 eingegangener Dezembervorschuss 2025 zur Abrechnung 2025 zählt.
47. Als verwaltende Person möchte ich eine abgeschlossene Periode nur nachvollziehbar berichtigen können, damit verspätete Eingaben keine veröffentlichte Fassung still verändern.
48. Als verwaltende Person möchte ich Anfangs- und Endbestand je Bankkonto und Jahr vom Kontoauszug übernehmen, damit tatsächliche Bankbestände unabhängig von Rechnungsjahren dargestellt werden.
49. Als verwaltende Person möchte ich fehlende Bankbestände von null Euro unterscheiden, damit ein nicht erfasster Wert nicht als tatsächlicher Bestand erscheint.
50. Als verwaltende Person möchte ich Rücklagenkonten in der Bankübersicht erkennen, damit der zweckgebundene Bestand sichtbar bleibt.
51. Als verwaltende Person möchte ich die tatsächlich zugeführte Rücklage als eigenen Jahresbetrag erfassen, damit Zinsen und Entnahmen nicht irrtümlich als Zuführung gelten.
52. Als verwaltende Person möchte ich auch für die Rücklagenzuführung einen Umlageschlüssel wählen, damit dafür keine erzwungene MEA-Verteilung gilt.
53. Als verwaltende Person möchte ich bereits aus der Rücklage finanzierte Kosten erkennen, damit sie nicht nochmals auf die Eigentümer verteilt werden.
54. Als Eigentümer möchte ich in meiner Einzelabrechnung Gesamtkosten, den verwendeten Maßstab und meinen Eurobetrag sehen, damit ich meinen Anteil nachrechnen kann.
55. Als Mieter möchte ich in der Betriebskostenabrechnung die Herleitung vom Ausgangsbetrag über den Einheitsbetrag bis zu meinem Anteil sehen, damit auch ein Mieterwechsel nachvollziehbar ist.
56. Als Empfänger eines Dokuments möchte ich MEA nur bei einer tatsächlich nach MEA verteilten Position sehen, damit der Ausdruck keinen anderen Rechenweg suggeriert.
57. Als Eigentümer möchte ich im Wirtschaftsplan Jahresvorschuss und daraus abgeleitete Monatsrate erkennen, damit die geplanten Zahlungen verständlich sind.
58. Als Empfänger einer Abrechnung möchte ich erkennen, ob Vorauszahlungen vereinbart oder tatsächlich geleistet sind und wie ein Zahlungssaldo zustande kommt, damit unterschiedliche Angaben nicht vermischt werden.
59. Als verwaltende Person möchte ich Gesamtabrechnung, Einzelabrechnung, Wirtschaftsplan und Betriebskostenabrechnung mit lesbaren Tabellen erhalten, damit die PDFs ohne Nachbearbeitung verwendbar sind.
60. Als verwaltende Person möchte ich die vorhandene Windows-Installation mit dem neuen Installer aktualisieren können, damit ich meine Verwaltung fortsetzen kann.
61. Als verwaltende Person möchte ich vor der Datenmigration eine wiederherstellbare Sicherung erhalten, damit mein vorhandener Datenbestand geschützt ist.
62. Als verwaltende Person möchte ich, dass bestehende relative Anteile ihre Bedeutung behalten, damit ein Update sie nicht als Eurobeträge interpretiert.
63. Als verwaltende Person möchte ich alte Buchungsdaten und abgeschlossene Fassungen unverändert wiederfinden, damit frühere Abrechnungen nachvollziehbar bleiben.
64. Als verwaltende Person möchte ich vorhandene Heizkostenangaben nach dem Update weiterhin prüfen und eindeutig zuordnen können, damit beim Wegfall des eigenen Bereichs keine Angaben verloren gehen.
65. Als verwaltende Person möchte ich eine kurze Anleitung für das Update und die neuen Eingaben erhalten, damit ich die installierte Anwendung selbst aktualisieren und weiterverwenden kann.

## Implementation Decisions

### Fachliche Grenzen und Testzugänge

- Die Kontexte Gemeinschaft und Vermietung bleiben getrennt. Die Gemeinschaft kennt keine Mieter; die Vermietung liest die zugeordneten Einheitsbeträge einer abgeschlossenen Gemeinschaftsfassung und schreibt nichts in die Gemeinschaft zurück.
- Die vorhandenen Anwendungsschnittstellen GemeinschaftAnwendung und VermietungAnwendung bleiben die höchsten fachlichen Testzugänge. Neue Befehle und Auskünfte werden dort ergänzt; keine neue parallele Fachfassade und keine Berechnungslogik nur in der Oberfläche.
- Eingabeprüfung, Verteilungsrechnung und Dokumentaufbereitung werden weiter gemeinsam genutzt. Die Oberfläche verbindet die öffentlichen Anwendungsschnittstellen, ohne die fachlichen Kontextgrenzen durch interne Importe zu umgehen.
- Die Begriffe des Zielmodells sind: Zuordnungsjahr als fachliches Jahr der Kosten beziehungsweise Vorschüsse; Verbrauchsmenge als direkt eingegebene verbrauchte Menge; feste Eurobeträge als unverändert zugeordnete Geldbeträge; Personentage als Personenzahl multipliziert mit den gültigen Tagen; Jahreskontostand als übernommener Anfangs- oder Endbestand laut Kontoauszug. Diese Begriffe ergänzen die bisherigen Kontextglossare bei der Umsetzung.

### Jahreserfassung und Bankbestände

- Die Eingabe neuer Kosten verlangt Jahr, Kostenart und Betrag. Ein genauer Zahlungstag und ein freier Beschreibungstext sind optional; die Anwendung erfindet weder einen Zahlungstag noch ein Rechnungsdatum. Eine automatisch zusammengesetzte Anzeige aus Kostenart und Jahr darf die fehlende Beschreibung ersetzen.
- Filter, Kostenaggregation, Änderungsprüfung, Abschlussprüfung und Nachweise verwenden das explizite Zuordnungsjahr. Ein Jahr in einem Freitext beeinflusst keine Zuordnung. Tatsächlicher Zahlungszeitpunkt und Kostenperiode sind unterschiedliche Sachverhalte.
- Die bisherige Beschränkung der normalen Buchung auf einen Betrag ungleich null bleibt erhalten. Gutschriften und Berichtigungen behalten ihre Vorzeichenbedeutung. Der Bereich der Rücklagenfinanzierung bleibt eindeutig zuordenbar, auch wenn die Kostenbuchung keinen Bankkontostand mehr verändert.
- Jahresanfangs- und Jahresendbestand werden pro Bankkonto und Wirtschaftsperiode gesondert gepflegt. Fehlend ist nicht null. Ein vorgeschlagener Folgestartwert darf aus dem bekannten Vorjahresendstand stammen, bleibt aber als Übernahme sichtbar und änderbar; eine Abweichung wird angezeigt und nicht still korrigiert.
- Eine neue Kostenbuchung, Vorschusserfassung oder Änderung des Zuordnungsjahrs verändert keinen manuell übernommenen Bankbestand. Die Darstellung bezeichnet die neuen Bestände als Werte laut Kontoauszug. Berechnete historische Bestände dürfen nicht nachträglich so beschriftet werden, als seien sie vom Nutzer bestätigt worden.
- Das neue Modell führt keine taggenaue Bankstandsberechnung aus Jahreskosten durch. Historische Tagesangaben und Geldbewegungen bleiben lesbar, sind aber kein Grund, in der neuen Jahreserfassung einen Tag zu verlangen.

### Schlüssel, feste Beträge und Verbrauch

- Ein Schlüssel gilt weiter je Kostenart und Wirtschaftsperiode. Bei neuen Festlegungen bedeutet fehlende Auswahl „noch nicht festgelegt“ und nicht MEA. Die Auswahl beginnt mit einer Aufforderung zur Auswahl; MEA steht hinter den übrigen regulären Angeboten.
- Wohnfläche, Einheitenzahl, Personenzahl und bewusst gewählte Miteigentumsanteile bleiben verfügbar. Neue feste Eurobeträge und Verbrauch sind eigenständige Schlüssel mit unterschiedlichen Eingabefeldern. Alte relative Anteile bleiben technisch unterscheidbar und dürfen nicht als Eurobeträge umgedeutet werden.
- Feste Eurobeträge werden je Einheit in Cent gespeichert. Ihre Summe muss einschließlich des Vorzeichens genau dem zu verteilenden Betrag entsprechen. Die Auskunft enthält Gesamtbetrag, zugeordnete Summe und Restdifferenz; auch eine Überverteilung ist unvollständig. Es gibt keine automatische Skalierung oder automatische Restzuweisung bei dieser Eingabeart.
- Ein Wechsel der Kosten oder des Schlüssels löst die Vollständigkeitsprüfung erneut aus. Bereits eingegebene Werte bleiben nachvollziehbar; sie werden nicht still passend gerechnet.
- Verbrauch wird je Kostenart, Wirtschaftsperiode und Einheit direkt erfasst. Die Maßeinheit ist eine verständliche frei benennbare Angabe; für dieselbe Verteilung gilt genau eine gemeinsame Einheit. Die Eingabe ist nicht auf Wasser, Heizung oder bestimmte Bezeichnungen beschränkt.
- Mengen sind nicht negativ, erlauben Nachkommastellen und unterscheiden fehlend von null. Die Speicherung und Rechnung dürfen keine unbemerkten Gleitkommafehler einführen; die gewählte Dezimalgenauigkeit wird durchgängig geprüft und im Formular erkennbar gemacht. Geld bleibt in ganzzahligen Cent.
- Bei Verbrauch entspricht der Euroanteil dem Gesamtbetrag multipliziert mit der Menge der Einheit geteilt durch den Gesamtverbrauch. Die bestehende Verteilung nach größten Resten gewährleistet auch bei Rundung die exakte Gesamtsumme. Gleichstände bleiben deterministisch; Gutschriften folgen derselben Verteilung mit umgekehrtem Vorzeichen.
- Bei einem zu verteilenden Betrag ungleich null und einem Gesamtverbrauch von null ist die Verteilung unvollständig. Kein Rückfall auf MEA, Gleichverteilung oder geschätzte Mengen. Ein Kostenposten von null erzeugt keinen künstlichen Bedarf nach positiven Verteilungsgewichten.
- Entwürfe dürfen fachlich unvollständig sein. Unlesbare Zahlen, unzulässige Mengen, unbekannte Referenzen und widersprüchliche Einheiten werden weiterhin als Eingabefehler abgewiesen. Fehlende Angaben werden nicht durch erfundene Nullwerte ersetzt.
- Die Anwendung liefert einen berechneten Vollständigkeitsstatus mit konkreten Gründen. Dieselbe serverseitige Prüfung sperrt den Abschluss und die betroffene PDF-Ausgabe; das Sperren eines Knopfs allein genügt nicht. Eine Korrektur hebt die Sperre ohne manuelle Statusreparatur auf.

### Personen, Mieter und gemeinsame Kostenwege

- Personenangaben gehören unmittelbar zur Einheit im Gemeinschaftskontext und benötigen kein Mietverhältnis. Sie werden mit „gültig ab“ geführt; eine durchgehende Zahl braucht nur einen Eintrag. Ein späterer Eintrag ersetzt den vorherigen ab seinem Gültigkeitstag. Am selben Gültigkeitstag wird eine bestehende Angabe ausdrücklich berichtigt statt doppelt gezählt.
- Die Verteilung nach Personenzahl verwendet Personentage innerhalb der Wirtschaftsperiode einschließlich ihrer Grenztage. Schaltjahre, Änderungen innerhalb des Jahres und ausdrücklich null Personen sind zu berücksichtigen. Fehlt für einen benötigten Zeitraum eine Angabe, bleibt dies ein Abschlussgrund und wird nicht rückwärts aus einer späteren Zahl erraten.
- Mieterdaten liefern höchstens eine ausdrücklich übernommene Eingabehilfe; sie überschreiben keine manuell gepflegten Personenzahlen. Die Gemeinschaft kann vollständig ohne aktivierten Vermietungsbereich verwendet werden.
- „Mieter & Zeiträume“ enthält die für die Betriebskostenabrechnung nötigen Mieterangaben, Beginn, Ende und Vorauszahlungen. Das Ende eines laufenden Mietverhältnisses bleibt offen möglich. Kaltmiete entfällt aus der vereinfachten Oberfläche, vorhandene Werte gehen bei der Migration nicht verloren.
- Verbrauchskosten werden zunächst auf die Einheiten verteilt. Für die Weiterverteilung des Einheitsbetrags erfasst die Vermietung Verbrauchsmengen je Nutzungszeitraum. Alle Nutzungen einschließlich der Zeiten ohne Mietverhältnis müssen zusammen dem Jahresverbrauch der Einheit entsprechen. Die Vermietung verteilt den Einheitsbetrag im Verhältnis dieser Mengen und berechnet ihn nicht erneut aus den Hausgesamtkosten.
- Bei genau einem unveränderten Nutzungszeitraum für das ganze Jahr darf dessen Menge erkennbar aus dem Jahresverbrauch übernommen werden. Bei mehreren Nutzungen werden keine Tagesanteile als vermeintliche Verbrauchsmengen erfunden. Fehlende oder nicht passende Mengen sperren die betreffende Betriebskostenabrechnung, nicht den Abschluss einer ansonsten vollständigen Gemeinschaftsabrechnung.
- Nicht verbrauchsabhängige Kosten bleiben grundsätzlich nach den Tagen der Nutzungszeiträume aufteilbar. Für bereits extern aufgeteilte Beträge kann stattdessen der fertige Eurobetrag je Nutzung übernommen werden; auch hier muss die Summe einschließlich der Eigentümernutzung dem Einheitsbetrag entsprechen.
- Der eigene Heizkosten-Menüpunkt entfällt. Die allgemeine Kostenerfassung nimmt feste externe Beträge oder Verbrauchsmengen entgegen und erhält den Bezug zur Quelle beziehungsweise zur übernommenen Abrechnung. Die Auswahl eines Kostenwegs bestimmt, was einmalig in den Mieteranteil eingeht; es gibt keinen zusätzlichen automatisch addierten Heizkostenblock für dieselben Kosten.
- Vorhandene externe Heizkostenbeträge bleiben mit ihrem ursprünglichen Bezug zugänglich. Ist die Zuordnung zu einer neuen Kostenposition nicht eindeutig, erfolgt keine automatische zusätzliche Belastung und keine Löschung, sondern ein sichtbarer Übernahmehinweis und gegebenenfalls ein unvollständiger Entwurf.
- Vorhandene Überschneidungen von Mietverhältnissen bleiben sichtbar korrigierbar. Eine widersprüchliche Nutzungsaufteilung darf keine endgültige Abrechnung mit doppelt gezählten Zeiträumen oder Mengen erzeugen.

### Vorschüsse, Rücklage und Fassungen

- Die Vorschuss-Sammelerfassung verwendet Eigentümer, zugehöriges Jahr, Monatsbetrag und eine bearbeitbare Monatsliste. Sie ist eine Arbeitserleichterung für erfasste tatsächliche Zahlungen, keine automatische Sollstellung und keine Behauptung über künftig eingehendes Geld.
- Vor dem Übernehmen werden die ausgewählten Monate, Beträge, Jahressumme und bereits vorhandenen Zahlungen sichtbar. Ausgelassene Monate erzeugen keine neuen Zahlungseinträge. Bereits vorhandene Zahlungen werden nicht still überschrieben oder noch einmal hinzugefügt; ein erneuter identischer Auftrag ist ohne doppelte Wirkung zu behandeln.
- Die Zuordnung zu einem Monat kennzeichnet dessen Vorschusszweck und erfindet keinen tatsächlichen Zahlungstag. Ein vorhandener tatsächlicher Tag kann als zusätzliche historische Angabe erhalten bleiben. Das explizite Zuordnungsjahr bestimmt die Vorschussauswertung.
- Die Vorschüsse der Eigentümer bleiben fachlich von den Vorauszahlungen der Mieter getrennt. Der neue Zwölfmonatsdialog darf nicht versehentlich einen zweiten Erfassungsweg für dieselben Eigentümerzahlungen erzeugen.
- Die tatsächliche Zuführung zur Erhaltungsrücklage wird als eigener Jahresbetrag erfasst, netto nach Rückübertragungen wie im bisherigen Modell. Sie wird weder aus dem Bestandsunterschied des Rücklagenkontos noch zusätzlich aus historischen Umbuchungen ein zweites Mal angesetzt.
- Die Rücklagenzuführung verlangt einen bewusst gewählten Umlageschlüssel und dieselbe Vollständigkeitsprüfung wie die übrige Verteilung. Aus Rücklagen finanzierte Ausgaben bleiben erkennbar, dürfen aber nicht nochmals als von den Eigentümern aufzubringende Kosten belastet werden.
- Neue Abschlüsse frieren die verwendeten Beträge, Schlüssel, Mengen, Personenmaßstäbe, Bankbestände und Nachweise ein. Später eingetragene Jahresbestände oder verspätete Vorschüsse verändern keine bestehende Fassung.
- Änderungen einer abgeschlossenen Wirtschaftsperiode verwenden weiterhin das begründete Öffnen und eine neue Fassung. Der Wirtschaftsplan bleibt ein Dokument einer offenen Periode ohne künstliche Fassungsnummer. Unvollständige für seinen Druck benötigte Verteilungen verhindern auch seinen endgültigen PDF-Export.
- Zur Betriebskostenabrechnung gehören die verwendete Gemeinschaftsfassung und die zusätzlich berücksichtigten Nutzungsmengen beziehungsweise externen Beträge als nachvollziehbarer Ausgabestand. Ein Nachdruck darf keinen alten Rechenweg mit heute geänderten Mengen erklären; das vorhandene Prinzip eingefrorener Zahlen und Nachweise ist darauf anzuwenden, ohne eine unabhängige umfangreiche Dokumentplattform aufzubauen.

### Dokumente, Datenübernahme und Auslieferung

- Die vier vorhandenen fachlichen PDF-Arten bleiben: Gesamtabrechnung, Einzelabrechnung je Eigentümer, Wirtschaftsplan und Betriebskostenabrechnung je Mietverhältnis. Es wird kein zusätzlicher Nachweis-PDF-Typ vorausgesetzt.
- Verteilte Kostenzeilen zeigen Kostenart, Ausgangsbetrag, tatsächlich verwendeten Maßstab mit Werten und Maßeinheit sowie den eigenen Eurobetrag. Bei Bedarf kommt die zweite Stufe zum Mieter hinzu. Die Dokumente verwenden die vorhandenen Rechenergebnisse; es gibt keine zweite Verteilungsrechnung nur für den Druck.
- Beispiel Verbrauch: 8.000 Euro, Mengen 50/75/75 m³, Gesamtverbrauch 200 m³, Anteile 2.000/3.000/3.000 Euro. Beispiel feste Eurobeträge: 2.000/2.500/3.500 Euro ergeben 8.000 Euro. Einheiten, Quelle und etwaige Rundungscent müssen zur tatsächlichen Berechnung passen.
- Eine Position ohne MEA-Schlüssel erhält weder eine MEA-Spalte noch eine MEA-Erläuterung. Bei einem gemischten Dokument wird MEA ausschließlich den entsprechend festgelegten Positionen zugeordnet. Historische Fassungen werden nach ihren damaligen tatsächlichen Schlüsseln beschriftet; eine frühere MEA-Verteilung wird nicht nachträglich versteckt oder als Verbrauch ausgegeben.
- Die Gesamtabrechnung trennt Kostenaufstellung und übernommene Bankbestände. Die Einzelabrechnung enthält keine fremden personenbezogenen Einzelabrechnungsdaten. Der Wirtschaftsplan zeigt Jahresvorschuss und abgeleitete Monatsrate, ohne einen nicht erfassten Fälligkeitstag zu erfinden. Die Betriebskostenabrechnung weist Vorauszahlungen und den daraus resultierenden Saldo eindeutig aus.
- Vereinbarte Vorauszahlungen, tatsächlich geleistete Zahlungen, Rückstände und Zahlungssalden werden zutreffend bezeichnet. Ein aus tatsächlichen Zahlungen berechneter Zahlungssaldo darf nicht ohne sachliche Grundlage als beschlossene Abrechnungsspitze ausgegeben werden. Hieraus entsteht keine neue allgemeine Forderungs- oder Sollbuchhaltung.
- SQLite-Änderungen werden ausschließlich durch zusätzliche Migrationen eingeführt. Veröffentlichte Migrationen bleiben unverändert. Eingaben aus dem neuen Modell und Daten des bisherigen Modells müssen über ihre fachliche Bedeutung unterscheidbar sein; eine bloße Umbenennung bestehender Spalten genügt nicht.
- Vor der ersten produktiven Umstellung wird eine konsistente, wiederherstellbare Sicherung erstellt. Die automatische Migration muss bei erneutem Start ohne doppelte Daten oder neue Zuordnungen wiederholbar sein. Bei einem Fehlschlag bleibt die Sicherung erhalten und es wird kein halb migrierter Bestand als erfolgreich geöffnet angeboten.
- Bei bisherigen offenen Buchungen darf das bisherige Jahr als nachvollziehbarer Übernahmewert verwendet werden. Es wird kein anderes Rechnungsjahr aus Freitext geraten. Die verwaltende Person kann die Zuordnung anschließend bewusst berichtigen. Alte genaue Tage bleiben erhalten, werden aber für neue Jahresangaben nicht erfunden.
- Alte relative Gewichte, frühere Vorschüsse und Umbuchungen behalten ihre Bedeutung. Bestehende abgeschlossene Fassungen bleiben numerisch unverändert lesbar. Fehlende neue Daten einer alten Fassung werden als historisch nicht vorhanden kenntlich gemacht und nicht aus dem aktuellen Bestand nachgefüllt.
- Der Windows-Installer aktualisiert die vorhandene Installation unter derselben App-Identität und verwendet weiter den bestehenden Benutzer-Datenbestand. Neue Programmversion, Sicherung, Migration und neue Eingaben werden in einer kurzen aktualisierten Anleitung beschrieben. Bestehender macOS-Betrieb darf durch die fachlichen Änderungen nicht beschädigt werden.
- Die Veröffentlichung eines Releases oder die Installation auf dem fremden Nutzer-PC wird durch diese Spezifikation nicht vorweggenommen. Zum Umsetzungsumfang gehören das überprüfte Updatepaket und die Anleitung; tatsächliche Bereitstellung beziehungsweise Installation sind als eigene Schritte nachzuweisen.

## Testing Decisions

### Grundsatz und vorhandene Seams

- Gute Tests prüfen beobachtbares Verhalten: Eingaben über öffentliche Befehle, Auskünfte über öffentliche Abfragen, nachvollziehbare Fehlermeldungen, Abrechnungsergebnisse und Dokumentinhalte. Sie spiegeln nicht private Funktionen, Komponentenstrukturen oder die neue Tabellenanordnung.
- Hauptzugänge sind die bereits vorhandenen Seams A und B, also GemeinschaftAnwendung und VermietungAnwendung. Tests der Vermietung verwenden eine echte Gemeinschaft auf derselben temporären Datenbankdatei; keine Attrappe für die Kontextgrenze.
- Vorbilder sind die bestehenden Fachtests für Verteilung, Buchungen, Vorschüsse, Personenzahl, Betriebskostenabrechnung und Fassungen sowie die vorhandenen Dokumenttests und HTML-Schnappschüsse. Bestehende Hilfen für eine frische Anwendung, acht Einheiten und eine wiederöffnungsfähige Datenbankdatei werden weiterverwendet.
- Migration und Datenübernahme werden zusätzlich an der bestehenden Öffnungs-/Übernahmeschnittstelle mit einem tatsächlich alten Schema geprüft. Dort ist der Aufbau alter Tabellen als Fixture zulässig; die anschließenden fachlichen Zusicherungen werden über die Anwendungsschnittstellen geprüft.
- Ein begrenzter Integrationslauf durch die reale Oberfläche prüft die Benutzerabläufe und die API-Verbindung. Er ergänzt die Fachtests, ersetzt sie aber nicht. Für die Erstellung dieser Spezifikation werden keine neuen Laufzeit- oder UI-Tests implementiert.
- Die vorgeschlagenen Testzugänge wurden dem Nutzer während der Spezifikation zur Erwartungsprüfung vorgelegt. Es ist keine weitere fachliche Interviewrunde oder zusätzliche Triage für die Veröffentlichung der Spezifikation erforderlich.

### Verbindliche Prüffälle

1. Rechnung mit Zuordnungsjahr 2025 und bekanntem späterem Zahlungsjahr 2026 geht genau einmal in die Kostenabrechnung 2025 ein. Ein genauer Tag und ein Beschreibungstext sind für neue Jahreskosten nicht erforderlich; der manuelle Bankbestand bleibt unverändert.
2. Vorschuss für Dezember 2025, eingegangen im Januar 2026, wird dem Vorschussjahr 2025 zugeordnet. Eine abgeschlossene Fassung bleibt unverändert, bis eine begründete Berichtigung erfolgt.
3. Für neue Kosten ohne Schlüssel gibt es keinen stillen MEA-Anteil. Entwurfsspeicherung ist möglich, Abschluss und betroffene endgültige PDF-Ausgabe sind gesperrt.
4. 8.000 Euro und feste Beträge 1.000/1.000/1.000 ergeben eine Restdifferenz von 5.000 Euro und keinen automatischen Anteil von rund 2.666,67 Euro. Nach Berichtigung auf 2.000/2.500/3.500 ist die Verteilung vollständig. Auch Überverteilung und eine spätere Änderung des Gesamtbetrags werden erkannt.
5. 8.000 Euro und Verbrauch 50/75/75 ergeben exakt 2.000/3.000/3.000 Euro. Derselbe Rechenweg funktioniert für verschiedene frei benannte Kostenarten und Maßeinheiten sowie für Dezimalmengen.
6. Ein fehlender Verbrauch ist etwas anderes als null. Bei nicht null Kosten und ausschließlich null Mengen ist kein Abschluss möglich. Ungültige Zahlen, negative Mengen und unpassende Einheiten werden verständlich abgewiesen.
7. Nicht glatt teilbare Kosten, große gültige Mengen und Gutschriften ergeben deterministische Anteile mit exakter Cent-Gesamtsumme. Feste Eurobeträge werden auch in diesen Fällen nicht automatisch skaliert.
8. Personen werden ohne Mietverhältnis erfasst. Ein Wechsel von zwei Personen am 1. Januar auf drei am 1. Juli 2026 ergibt 2 × 181 + 3 × 184 = 914 Personentage. Zusätzlich werden Schaltjahr, explizite null Personen und fehlender Anfangszeitraum geprüft.
9. Zwölf ausgewählte tatsächliche Zahlungen von je 250 Euro ergeben 3.000 Euro. Wird ein Monat ausgelassen, werden elf Einträge mit zusammen 2.750 Euro erzeugt. Abweichende Monatsbeträge, vorhandene Zahlungen und ein wiederholter identischer Übernahmeversuch erzeugen keine Duplikate.
10. Geänderte Jahreskosten beeinflussen keine übernommenen Bankstände. Fehlende Bankstände erscheinen nicht als null; eingefrorene Bestände einer alten Fassung ändern sich nicht durch spätere Eingaben.
11. Die Rücklagenzuführung ist separat erfassbar, nutzt den gewählten Schlüssel und wird nicht nochmals aus historischen Umbuchungen addiert. Zinsen beziehungsweise rücklagenfinanzierte Ausgaben verändern nicht still die erfasste Zuführung und führen nicht zu einer zweiten Eigentümerbelastung.
12. Bei 100 m³ Einheitsverbrauch und Mieterwerten 30/70 wird der Einheitsbetrag im Verhältnis 30/70 verteilt. Mengenabweichungen, fehlende Nutzungsmengen und Zeiträume ohne Mietverhältnis werden geprüft. Der Mieteranteil wird nicht direkt aus dem Hausgesamtbetrag neu berechnet.
13. Nicht verbrauchsabhängige Kosten bleiben tagesanteilig verteilbar. Extern bereits aufgeteilte Eurobeträge je Nutzung werden unverändert übernommen und gegen den Einheitsbetrag geprüft.
14. Dieselben Heiz-/Warmwasserkosten gelangen trotz vorhandener allgemeiner Position und historischer externer Beträge nicht zweimal in den Saldo. Nicht eindeutig übernommene Altangaben gehen nicht verloren und erlauben keine unbemerkte endgültige Abrechnung.
15. Gemeinschaftsabschluss bleibt unabhängig von optional noch fehlenden Vermietungsangaben. Fehlende Angaben der Vermietung sperren gezielt deren Betriebskostenabrechnung. Überlappende Nutzungen ergeben keine doppelte Belastung.
16. Alle vier Dokumentarten zeigen die tatsächlich verwendeten Werte und Maßstäbe. Verbrauchsdokumente enthalten Menge und Einheit; neue Nicht-MEA-Positionen enthalten keine MEA-Erläuterung. Bewusst gewählte MEA-Positionen und historische MEA-Fassungen sind dagegen zutreffend bezeichnet.
17. Eigentümer- und Mieteradressaten, Fremddatenschutz der Einzelabrechnung, Quellenangaben externer Beträge, Jahres-/Monatsvorschuss, Vorauszahlungsart und Saldenbezeichnungen werden an konkreten Dokumentinhalten geprüft. Ein Wirtschaftsplan erhält keine künstliche Fassungsnummer.
18. Ein alter Datenbestand mit relativen Anteilen, Buchungstagen, Vorschüssen, Umbuchungen, Heizkosten und abgeschlossenen Fassungen wird migriert und erneut geöffnet. Alte relative Werte bleiben Gewichte; historische Zahlen und Nachweise bleiben unverändert. Wiederholtes Öffnen dupliziert nichts.
19. Fehlende neue Informationen einer alten Fassung werden sichtbar als fehlend behandelt. Sie werden weder geraten noch aus heutigen Personen-, Verbrauchs- oder Bankangaben nachgefüllt.
20. Eine Migration mit absichtlich ausgelöstem Fehler hinterlässt eine wiederherstellbare Sicherung und keinen als erfolgreich ausgegebenen Teilbestand. Auch ein Datenbestand mit noch nicht vollständig in die Hauptdatei geschriebenen SQLite-Änderungen muss konsistent gesichert werden.

### Oberfläche, PDFs und Windows-Update

- Den vollständigen Ablauf einmal mit neu angelegten Daten und einmal mit einem migrierten Altbestand durchgehen: Jahreskosten, Schlüsselwahl, unvollständiger Entwurf, Korrektur, Personenänderung, Verbrauch, Vorschuss-Sammelerfassung, Rücklage, Bankbestände, Abschluss und PDF.
- Die vereinfachte Navigation ohne eigenen Heizkostenbereich sowie den optionalen Vermietungsbereich prüfen. Die Anzeige eines Entwurfs muss die konkreten Hindernisse benennen und die Korrektur ermöglichen.
- Tatsächlich erzeugte PDFs rendern und visuell prüfen: lange Kostenart- und Einheitenbezeichnungen, frei benannte Einheiten, mehrere Seiten, Tabellenumbrüche, Rechenwege und Abschlusszeilen. HTML-Schnappschüsse allein belegen keine korrekte Druckdarstellung.
- Den Windows-Installer auf einer bereits vorhandenen Installation mit einem repräsentativen alten Datenbestand prüfen: App schließen, Sicherung, Update, erster Start und Migration, zweiter Start ohne erneute Migration, Kontrolle der historischen Fassungen und Erzeugung neuer PDFs. Ein bloß erfolgreicher Paketbau genügt nicht als Nachweis eines bestandenen Updates auf dem Zielsystem.
- Vor Fertigmeldung der Umsetzung die vorhandenen fachlichen Tests, Typprüfung und Lintprüfung ausführen sowie den Installerbau und die Prüfungen der erzeugten PDFs nachweisen. Nicht ausführbare Prüfungen werden mit ihrer konkreten Einschränkung benannt; sie gelten nicht als bestanden.

## Out of Scope

- Zählerverwaltung mit Anfangs-/Endständen, Gerätekennungen, automatischen Ablesungen oder Zählerwechseln.
- Gemischte Schlüssel aus Wohnfläche und Verbrauch sowie eine zusätzliche neue Prozenteingabe.
- Eine vollständige eigene Heizkostenberechnung nach allen gesetzlichen Sonderregeln, Grund-/Verbrauchskostenmodellen oder CO₂-Aufteilungen. Der allgemeine Verbrauchsschlüssel ist keine Zusicherung einer vollständigen gesetzlichen Heizkostenabrechnung; fertige externe Beträge bleiben übernehmbar.
- Taggenaue Bankbuchhaltung, automatische Kontoanbindung, Zahlungsimport oder eine vollständige Überleitungsrechnung zwischen Kostenjahr und Bankbewegungen.
- Neue Mietverwaltung für Kaltmieten, Kautionen, Mahnungen, Mieterhöhungen oder Forderungsverfolgung; automatische Sollstellung unterstellter Zahlungen.
- Ungefragte rückwirkende Neuberechnung abgeschlossener Fassungen oder automatische Ableitung fachlicher Rechnungsjahre aus alten Beschreibungstexten.
- Neue PDF-Arten, frei editierbare Dokumentvorlagen, umfassende Vorlagenversionierung oder eine eigenständige Dokumentplattform.
- Mehrbenutzerbetrieb, Cloud-Synchronisierung, mehrere Gemeinschaften oder ein neues Rollenmodell.
- Automatische Hintergrundupdates, Windows-ARM-Unterstützung, Code-Signierungsbeschaffung oder das eigenmächtige Veröffentlichen beziehungsweise Installieren einer Version auf dem Nutzer-PC.
- Implementierung der Funktionen, Erstellung von Umsetzungstickets oder Bau eines Installers allein durch das Erstellen dieser Spezifikation.

## Further Notes

### Verbindliche Gesprächsentscheidungen

- Q1: Vermietungsabrechnung optional behalten und auf „Mieter & Zeiträume“ vereinfachen.
- Q2/Q14: Jahresangabe statt verpflichtendem Tag; Kosten gehören zum fachlich zugewiesenen Jahr, nicht zwingend zum Zahlungsjahr. Die entscheidende Präzisierung ist Rechnung für 2025, bezahlt 2026, Zuordnung 2025.
- Q3/Q8: Nach mehrfacher Erklärung wurden feste Eurobeträge mit exakter Summenprüfung bestätigt. Die ursprüngliche Absicht war keine neue relative Gewichtseingabe.
- Q4/Q9: keine automatische MEA-Vorauswahl, MEA weiter hinten, ausschließlich tatsächliche MEA-Positionen entsprechend drucken; Rücklagenzuführung ebenfalls wählbar verteilen.
- Q5/Q10: Personen unabhängig vom Mietverhältnis; Änderungen mit „gültig ab“ nach Personentagen berücksichtigen.
- Q6 und abschließendes Zielbild: Heizkosten über allgemeine feste Beträge beziehungsweise Verbrauch integrieren und den eigenen Bereich entfernen.
- Q7: Vorschüsse für zwölf Monate gemeinsam erfassen, Monate änderbar oder auslassbar, tatsächliche Zahlungen bestätigen und Duplikate verhindern.
- Q11 und nachfolgende Präzisierungen: direkt verbrauchte Mengen eingeben, keine Zählerstände; allgemein für Heizung, Wasser und andere Kostenarten.
- Q12: keine Kombination aus Wohnfläche und Verbrauch.
- Q13: unvollständige Entwürfe speichern; Abschluss und endgültige PDF-Ausgabe sperren.
- Q15: Verbrauchsmengen je Mieterzeitraum bei Mieterwechsel.
- Q16: Jahresanfangs- und Jahresendstände je Bankkonto vom Kontoauszug übernehmen.
- Q17: tatsächliche Rücklagenzuführung separat als Jahresbetrag erfassen.
- Q18: Vorschüsse dem Jahr zuordnen, für das sie bestimmt sind; abgeschlossene Fassungen nur nachvollziehbar berichtigen.
- Das abschließend zusammengeführte Zielbild einschließlich Migration und Update wurde insgesamt mit „das passt“ bestätigt. Der anschließende Auftrag lautet ausdrücklich `/mattpocock-skills:to-spec`.

### Bestehende Entscheidungen und Quellen

- [Kontextkarte](../../CONTEXT-MAP.md), [Gemeinschaft](../../src/gemeinschaft/CONTEXT.md) und [Vermietung](../../src/vermietung/CONTEXT.md) geben Sprache und Grenzen des bestehenden Modells vor. Wo diese noch das bisherige Verhalten beschreiben, sind sie bei der Implementierung mit den hier bestätigten Zielentscheidungen abzugleichen.
- [ADR-0018: fachliches Zuordnungsjahr](../../docs/adr/0018-kosten-nach-fachlichem-zuordnungsjahr.md), [ADR-0019: Jahreskontostände](../../docs/adr/0019-bankkontostaende-laut-jahreskontoauszug.md) und [ADR-0020: Vorschussjahr](../../docs/adr/0020-vorschuesse-nach-zugehoerigem-jahr.md) dokumentieren die bereits getroffenen neuen Modellentscheidungen; die Implementierung steht noch aus.
- Die neue Kostenjahreszuordnung löst die bisherige ausschließliche Ist-Zuordnung aus [ADR-0001](../../docs/adr/0001-jahresabrechnung-nach-zufluss-und-abfluss.md) für neue Kosten ab. Die Bankentscheidung ersetzt für neue Jahresbestände die Ableitung aus drei Geldbewegungsarten aus [ADR-0011](../../docs/adr/0011-der-kontostand-summiert-drei-vorgangsarten.md). Die beschlossene Personenzeitreihe präzisiert die frühere Einschränkung in [ADR-0012](../../docs/adr/0012-die-oberflaeche-ist-die-einzige-bruecke-zwischen-den-kontexten.md), ohne die Kontextgrenze aufzuheben.
- [ADR-0002](../../docs/adr/0002-trennung-gemeinschaft-und-vermietung.md), [ADR-0005](../../docs/adr/0005-fassungen-frieren-zahlen-ein-nicht-das-layout.md), [ADR-0008](../../docs/adr/0008-der-wirtschaftsplan-traegt-keine-fassungsnummer.md), [ADR-0009](../../docs/adr/0009-der-nachweis-wird-mit-der-fassung-eingefroren.md) und [ADR-0010](../../docs/adr/0010-die-betriebskostenabrechnung-kommt-vom-vermieter.md) bleiben für Trennung, Fassungen, Nachweise und Dokumentadressaten maßgeblich.
- [Recherche und PDF-Vorlagenvergleich](../../docs/recherche/2026-12-01-abrechnungsvorlagen.md) enthält Quellen, konkrete Muster und die gefundenen Inhaltslücken. Ältere Musterdokumente sind Darstellungsbeispiele, keine ungeprüft zu übernehmenden aktuellen Fachregeln. Die Recherche ersetzt keine visuelle Prüfung der künftig erzeugten App-PDFs.
- [Windows-Installations- und Updateanleitung](../../docs/WINDOWS-INSTALLATION.md) beschreibt den bisherigen manuellen Installerweg. Dieser wird für die neue Version und die datenerhaltende Migration aktualisiert.

Die Spezifikation ist als `ready-for-agent` veröffentlicht. Eine neue
Interviewrunde ist nicht Voraussetzung für die Umsetzung. Reversible
Detailentscheidungen zu Darstellung und interner Struktur werden anhand
dieser Anforderungen und der vorhandenen Konventionen getroffen; sie dürfen
die bestätigten Fachregeln nicht verändern.
