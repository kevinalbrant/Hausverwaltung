# Abrechnungsvorlagen: Internetmuster und Abgleich mit der Anwendung

Recherchestand: 01.12.2026. **Status: offen; Recherche und Vorschläge, keine beschlossenen Fachregeln.** Untersucht wurden die tatsächlichen Dokumentgeneratoren und HTML-Schnappschüsse für Gesamtabrechnung, Einzelabrechnung, Wirtschaftsplan und Mieter-Betriebskostenabrechnung. Externe PDFs wurden inhaltlich ausgelesen; eine vollständige visuelle Druckprüfung der Anwendung ist damit nicht erfolgt. Keine Implementierung und kein ADR geändert.

## Frei zugängliche konkrete Dokumente

| Quelle | Tatsächliches Dokument | Für den Vergleich brauchbar | Einschränkung |
| --- | --- | --- | --- |
| Akademie für Wohnungseigentümer / ImmoTaxx | [Jahresabrechnung, 4 Seiten](https://www.akademie-wohnungseigentuemer.de/wp-content/uploads/2017/07/ImmoTaxx-Beispiel-WEG-Abrechnung-1.pdf) | Gesamtteil mit Geldbeständen/Einnahmen/Ausgaben, Rücklagenentwicklung; Einzelteil mit Gesamtkosten, Gesamtverteiler, Wohnungsverteiler und Kostenanteil | Abrechnung 2009, erstellt 2010. Abgrenzungen und damalige Rechtsdarstellung nicht ungeprüft übernehmen. |
| Akademie für Wohnungseigentümer / ImmoTaxx | [Gesamt- und Einzelwirtschaftsplan, 4 Seiten](https://www.akademie-wohnungseigentuemer.de/wp-content/uploads/2017/07/ImmoTaxx-Beispiel-Wirtschaftsplan-1.pdf) | Gesamtansätze; getrennte umlagefähige/nicht umlagefähige Positionen; Rücklage; Einzelplan mit Zähler/Nenner; Jahres- und Monatsvorschuss | Planjahr 2010. Layoutbeispiel, keine aktuelle Rechtsreferenz. |
| Verbraucherzentrale Energieberatung | [Muster-Nebenkostenabrechnung, 3 Seiten](https://verbraucherzentrale-energieberatung.de/wp-content/uploads/2019/02/Beispiel-Nebenkostenabrechnung-gesamt.pdf) | Kostenaufstellung, Heiz-/Warmwassertrennung, Verteilungsrechnung mit Gesamt- und Nutzereinheiten, Vorauszahlungen/Ergebnis | Beispielzeitraum 2022; Schwerpunkt Energie und Wasser, kein vollständiger Katalog kalter Betriebskosten. |
| ista, eigener Downloadbereich | [Einzelabrechnung Energiekosten, Muster 2025, 8 Seiten](https://www.ista.com/fileadmin/media_ista/germany_de/Dokumente/Dienstleistungen_Technik/Heizkostenabrechnung/Heizkostenabrechnung_Muster_2025.pdf) | Aktuelleres Beispiel eines externen Messdienst-Dokuments; enthält insbesondere CO₂-Kostenaufteilung Vermieter/Mieter | Textauslesung nur teilweise vollständig. Detaillierte Seitenprüfung vor einer Layoutübernahme nötig. |
| Haus & Grund Bochum-Wattenscheid | [Checkliste Betriebskosten, 3 Seiten](https://www.hausundgrund.de/verein/bochum-wattenscheid/sites/default/files/filefield_paths/Checkliste%20%20Betriebskosten.pdf) | Tatsächliche Ausfüll-/Vorbereitungshilfe: Kostenbelege, Flächen/Personen, Personenänderungen, Ein-/Auszug, Leerstand, getrennte BK-/HK-Vorauszahlungen | Eingabecheckliste, keine fertige Abrechnung. |
| Haus & Grund Kiel | [Auftrag mit Ausfüllhinweisen, Stand 09/2024, 3 Seiten](https://www.hausundgrund.de/verein/kiel/sites/default/files/downloads/auftragbetriebskostenabrechnung0924interaktiv.pdf) | Verlangt Mietverträge/Schlüssel, Flächen, geleistete Vorauszahlungen, externe Heizkostenabrechnung und Verwaltungs-Einzelabrechnung bei Eigentumswohnungen | Auftrag für den Vereinsservice, keine neutrale Abrechnungsvorlage. |

Die [Akademie-Downloadseite](https://www.akademie-wohnungseigentuemer.de/veranstaltungskalender-service-downloads/) verlinkt beide ImmoTaxx-Muster ausdrücklich. Die [VDIV-NRW-Musterabrechnung 3.0](https://www.vdiv-nrw.de/shop/publikationen) berücksichtigt nach Anbieterangabe die WEMoG-Neufassung, ist für Nichtmitglieder aber kostenpflichtig (zum Abruf 25 Euro); ihr Inhalt wurde nicht gekauft oder geprüft. Sie ist daher keine hier geprüfte frei zugängliche Vorlage.

[Haus & Grund Wedel: Betriebskostenabrechnung](https://www.hausundgrundwedel.de/vorlagen/abrechnung.pdf) wurde im Suchindex mit Gesamtkosten-, Schlüssel- und Mieteranteilspalten gefunden, ließ sich mehrfach nicht öffnen (502). Daher kein vollständiger Abgleich auf dieser Basis.

## Bestätigte Befunde im Code

1. **Heizkosten können doppelt in das Mieterergebnis eingehen.** Der [Katalog](../../src/gemeinschaft/betriebskostenkatalog.ts) legt Heizung und Warmwasserversorgung als umlagefähig an. Die [Betriebskostenberechnung](../../src/vermietung/betriebskostenabrechnung.ts) übernimmt bei `abrechnungenDerEinheit` alle umlagefähigen WEG-Kosten ohne gesonderten Ausschluss und addiert danach den manuell übertragenen Messdienst-Heizkostenbetrag. Beispiel: 1.000 Euro Heizkosten im WEG-Anteil plus 1.000 Euro aus dem Messdienst ergeben 2.000 Euro Mieterbelastung, wenn beide dieselben Kosten meinen. Das ist ein bestätigter möglicher Datenpfad, kein Nachweis bereits falsch abgerechneter Nutzerdaten. Auch Heiznebenkosten, Warmwasser oder vom Messdienst mitabgerechnetes Wasser können sich überschneiden. Der [Kieler Auftrag](https://www.hausundgrund.de/verein/kiel/sites/default/files/downloads/auftragbetriebskostenabrechnung0924interaktiv.pdf) behandelt externe Heizkostenabrechnung und WEG-Einzelabrechnung als unterschiedliche Eingangsbelege; die Abgrenzung muss deshalb fachlich eindeutig sein.

2. **Der Mieter-Wohnungsbetrag ist korrekt beschriftet, aber seine Herleitung fehlt.** Der [Mieter-Generator](../../src/dokumente/betriebskostenabrechnung.ts) und [Schnappschuss](../../test/schnappschuesse/betriebskostenabrechnung.html) nennen den Jahresbetrag der Einheit „Ihre Wohnung“, nicht „Gesamtkosten“. Gedruckt werden Schlüsselwort und Nutzungstage, aber kein Betrag der Haus-/Abrechnungseinheit und kein numerisches Verhältnis für die Verteilung Haus → Wohnung. Nachrechenbar ist damit nur Wohnung → Nutzungszeit. Beispiel einer vollständigen Darstellung: 2.000 Euro Abrechnungseinheit × 125/1.000 MEA = 250 Euro Wohnung × 183/365 Tage = Mieteranteil. Rundung muss der tatsächlichen Verteilungslogik entsprechen. Dies ist ein Transparenzbefund; ob gerade die konkrete Abrechnung rechtlich genügt, ist gesondert zu prüfen.

3. **Auch WEG-Einzelabrechnung und Wirtschaftsplan drucken nur den Namen des Schlüssels.** Die [Jahresabrechnung](../../src/dokumente/jahresabrechnung.ts) enthält Gesamtbetrag und eigenen Anteil in getrennten Tabellen, der [Wirtschaftsplan](../../src/dokumente/wirtschaftsplan.ts) entsprechend Plan und eigenen Vorschuss. Der numerische Zähler/Nenner fehlt. Die ImmoTaxx-Muster drucken beides. Die Gewichte sind zumindest bei der Jahresabrechnung im Nachweis bereits vorhanden; eine neue Berechnung allein für den Druck wäre zu vermeiden.

4. **„Abrechnungsspitze“ wird derzeit aus Ist-Zahlungen gebildet.** Die [WEG-Berechnung](../../src/gemeinschaft/jahresabrechnung.ts) liest tatsächliche Vorschüsse und verrechnet diese mit den Kosten; Zahlungen eines Eigentümers auf mehrere Einheiten werden nach deren Ist-Kosten verteilt. Das entspricht dem vorhandenen [ADR zu Vorschussaufteilung](../adr/0006-vorschuesse-nach-kosten-auf-die-einheiten.md), ist aber von der beschlossenen Soll-Vorschussverpflichtung zu unterscheiden. Ob die gedruckte Kennzahl als beschlussfähige Abrechnungsspitze gedacht ist oder als persönlicher Zahlungssaldo, muss geklärt werden.

5. **Mieter-Vorauszahlungen haben eine dokumentierte Ersatzannahme.** Ohne erfasste Zahlungen verwendet die [Mieter-Berechnung](../../src/vermietung/betriebskostenabrechnung.ts) vertragliche Monatsbeträge, andernfalls erfasste Ist-Zahlungen. Der [Druck](../../src/dokumente/betriebskostenabrechnung.ts) unterscheidet „vereinbart“ und „geleistet“ ausdrücklich. Diese Unterscheidung ist vorhanden; eine pauschale Behauptung, das Dokument täusche geleistete Zahlungen vor, wäre falsch.

6. **WEG-Gesamtdarstellung und Vermögen sind begrenzt.** Die [Gesamtabrechnung](../../src/dokumente/jahresabrechnung.ts) zeigt umlagerelevante Kosten, Vorschusssummen je Einheit und Endstände der Bankkonten. Eine vollständige Einnahmen-/Ausgabenaufstellung mit Anfangsbestand und Kontenabstimmung sowie Rücklagenentwicklung wird hier nicht gedruckt. Die „Vermögensübersicht“ umfasst nur Bankguthaben, keine gesonderte Aufstellung sonstigen wesentlichen Gemeinschaftsvermögens. Der [Wirtschaftsplan](../../src/dokumente/wirtschaftsplan.ts) druckt Kosten und Jahresvorschuss, aber weder gesonderte Einnahmenplanung noch Monatsrate/Fälligkeit. Diese Auslassungen sind bestätigt; ihre Relevanz hängt vom gewollten Dokumentumfang und den tatsächlich vorhandenen Vermögenswerten/Einnahmen ab.

## Belastbare Leitplanken und offene fachliche Fragen

- [§ 28 WEG](https://www.gesetze-im-internet.de/woeigg/__28.html) unterscheidet Wirtschaftsplan mit voraussichtlichen Einnahmen/Ausgaben, Beschluss über Vorschüsse, Jahresabrechnung mit Einnahmen/Ausgaben sowie Vermögensbericht mit Rücklagen und wesentlichem Gemeinschaftsvermögen. Deshalb genügt eine reine Layoutanpassung nicht zur Klärung von Soll/Ist, Einnahmen und Vermögensbericht. Eine als Bankkonto geführte Rücklage und eine allein per Kontoumbuchung ermittelte Zuführung sind außerdem auf ihre fachliche Bedeutung zu prüfen.
- [§ 556a Abs. 3 BGB](https://www.gesetze-im-internet.de/bgb/__556a.html) erlaubt bei vermietetem Wohnungseigentum grundsätzlich den WEG-Maßstab, wenn nichts anderes vereinbart ist, mit Billigkeitsvorbehalt. Daher ist WEG → Mieter nicht grundsätzlich falsch; abweichende Mietverträge und besondere Verbrauchsregeln müssen aber berücksichtigt werden.
- [§ 7 HeizkostenV](https://www.gesetze-im-internet.de/heizkostenv/__7.html) regelt grundsätzlich einen Verbrauchskostenanteil von 50–70 Prozent und einen übrigen Flächen-/Raumanteil. Eine bloße pauschale Tagesverteilung eines WEG-Heizbetrags ersetzt diese Abrechnung nicht. Das externe Messdienst-Dokument und seine korrekte Übernahme sind daher wesentlich.
- Das [AG Brandenburg, Urteil vom 27.05.2021, 31 C 295/19](https://gerichtsentscheidungen.brandenburg.de/gerichtsentscheidung/18784) beschreibt die Angabe der Kosten der gewählten Abrechnungseinheit und erläutert, dass eine Mieterabrechnung mit Soll- statt Ist-Vorauszahlungen formell wirksam sein kann. Deshalb hier **keine** Aussage „Soll-Vorauszahlungen machen die Abrechnung unwirksam“ und **keine** pauschale Unwirksamkeitsbehauptung wegen fehlender Hausbeträge. Die behauptete materielle Forderung, Zahlungsrückstände und Anlagen sind getrennt zu prüfen. Das dort zitierte BGH-Original VIII ZR 93/15 konnte über den offiziellen Server nicht abgerufen werden.

## Vorschläge zur nächsten Entscheidung, noch nicht beschlossen

1. Kosten fachlich kennzeichnen, die vollständig durch die externe Heiz-/Warmwasserabrechnung übernommen werden; dieselben Kosten dürfen nicht zusätzlich im kalten Betriebskostenblock verbleiben. Die Erkennung allein anhand frei eingegebener Namen wäre unzuverlässig.
2. Für jede gedruckte Verteilungszeile Abrechnungseinheit, Ausgangsbetrag, Schlüssel mit Zähler/Nenner, Wohnungsanteil und gegebenenfalls Zeitanteil zeigen; Informationen aus der eingefrorenen Fassung verwenden.
3. WEG-Soll-Vorschüsse, tatsächliche Zahlungseingänge, Rückstände und beschlossene Nachschüsse fachlich auseinanderhalten; den gewünschten Dokumentzweck festlegen, bevor Kennzahlen umbenannt oder Rechenregeln geändert werden.
4. Einnahmen-/Ausgabenrechnung, Kontenabstimmung, Rücklagenentwicklung und Vermögensbericht anhand einer vollständig belegten Musterperiode zusammen prüfen. Anschließend erst Druckgestaltung und gezielte fachliche Regressionstests ableiten.

Offen bleiben insbesondere aktuelle Rechtsprechung zur konkreten WEG-Abrechnungsspitze, Verträge/Teilungserklärung/Beschlüsse der Zielgemeinschaft, Heizkosten-Ausnahmen, genauer Umfang externer Abrechnungen, CO₂-Vermieteranteil und bereits vorhandene ergänzende Anlagen. Recherchequellen sind Vergleichs- und Prüfhilfen, keine Übernahmeentscheidung.

## Ergänzung vom 01.12.2026: Sichtprüfung vorhandener Beispielausgaben

Nach der Nachfrage des Nutzers wurden die vorhandenen HTML-Schnappschüsse
mit dem installierten Chrome und einem getrennten temporären Profil als
echte PDFs gedruckt. Das CSS-Seitenformat wurde verwendet, zusätzliche
Browser-Kopf-/Fußzeilen wurden unterdrückt. Anschließend wurden sämtliche
Seiten mit Poppler in Bilder gerendert und einzeln visuell geprüft.

Das ist eine Bestandsprüfung der gespeicherten Testbeispiele. Es ist keine
Prüfung der noch nicht implementierten neuen Ausgaben, kein Lauf gegen die
echte Nutzerdatenbank und kein Nachweis des Drucks mit Electron auf dem
Windows-PC. Die ursprüngliche Einschränkung am Anfang dieses Berichts
bezieht sich auf den vorherigen Recherchestand.

| Beispiel | Geprüfte Seiten | Ergebnis |
| --- | --- | --- |
| [Gesamtabrechnung](../../test/schnappschuesse/gesamtabrechnung.html) | 1 | Lesbar, keine erkennbar abgeschnittenen Inhalte. 1.000 Euro Kosten minus 300 Euro Vorschüsse ergeben die ausgewiesenen 700 Euro Nachzahlung. |
| [Einzelabrechnung](../../test/schnappschuesse/einzelabrechnung.html) | 1 | Lesbar, keine sichtbaren Überlagerungen. 400 Euro Kosten minus 300 Euro Vorschüsse ergeben 100 Euro Nachzahlung. |
| [Wirtschaftsplan](../../test/schnappschuesse/wirtschaftsplan.html) | 2 | Tabellen sind lesbar; die zweite Seite enthält nur die kurze Zusammenfassung der eigenen Einheiten. 600 plus 300 Euro ergeben 900 Euro Jahresvorschuss. Eine Monatsrate wird nicht gedruckt; rechnerisch wären das zusammen 75 Euro. |
| [Betriebskostenabrechnung, vereinbarte Vorauszahlungen](../../test/schnappschuesse/betriebskostenabrechnung.html) | 2 | Tabellen und Abschluss sind vollständig sichtbar. 1.825 plus 840 Euro Kosten minus 1.080 und 780 Euro Vorauszahlungen ergeben 805 Euro Nachzahlung. |
| [Betriebskostenabrechnung, geleistete Vorauszahlungen](../../test/schnappschuesse/betriebskostenabrechnung-geleistet.html) | 2 | Vollständig lesbar; geleistete und vereinbarte Vorauszahlungen sind tatsächlich unterschiedlich bezeichnet. Mit 720 statt 1.080 Euro Betriebskostenvorauszahlung ergeben sich die ausgewiesenen 1.165 Euro Nachzahlung. |

Damit wurden fünf Ausgaben mit insgesamt acht Seiten geprüft. In diesen
Seiten wurden keine abgeschnittenen Tabellen, überlappenden Texte oder
fehlenden Abschlussbeträge festgestellt. Das belegt keine allgemeine
Fehlerfreiheit für längere oder anders zusammengesetzte Datenbestände.

### Konkrete Verbesserungen aus der Sichtprüfung

- Die Inhaltsbefunde zur fehlenden numerischen Herleitung werden durch die
  Druckbilder bestätigt: Eigentümer- und Planzeilen nennen den Schlüssel,
  aber nicht dessen Zähler/Nenner. Im Mieter-PDF fehlen die Hausgrundlage
  und das numerische Verhältnis Haus zu Einheit; die Nutzungstage sind
  dagegen sichtbar.
- Die mehrseitigen Beispiele haben keine Seitenzahlen. Eine Kennzeichnung
  „Seite x von y“ und eine ausreichende Zuordnung der Folgeseite zum
  Empfänger beziehungsweise zur Einheit sind für die Überarbeitung zu prüfen.
- Im Wirtschaftsplan fehlt die Monatsrate. Die nahezu leere zweite Seite
  bietet zudem eine konkrete Gelegenheit, Abstände und Zusammenfassung
  platzsparender zu gestalten, ohne Tabellen oder Beträge abzuschneiden.
- Kosten erscheinen im bisherigen Druck mit negativem Vorzeichen. Die
  geprüften Rechnungen gehen damit mathematisch auf; eine einheitliche,
  für Empfänger verständliche Darstellung von Kosten, Guthaben und
  Nachzahlungen bleibt ein Prüfkriterium der Überarbeitung.
- Die mögliche doppelte Heizkostenübernahme ist in diesen Beispieldaten
  nicht ausgelöst: Der kalte Kostenblock enthält Gartenpflege und
  Versicherung. Der zuvor belegte problematische Codepfad bleibt deshalb
  ein eigener fachlicher Regressionstest, kein in diesen Seiten
  nachgewiesener Rechnungsfehler.

Die Befunde wurden bei den vorhandenen PDF- und Integrationstickets als
Prüfhinweise ergänzt. Die Umsetzungstickets sind damit nicht erledigt;
neue endgültige PDFs müssen nach ihrer Implementierung erneut inhaltlich,
rechnerisch und visuell sowie auf dem Zielsystem geprüft werden.
