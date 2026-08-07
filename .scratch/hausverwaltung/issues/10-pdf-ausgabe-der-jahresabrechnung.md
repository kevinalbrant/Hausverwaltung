# 10 — PDF-Ausgabe der Jahresabrechnung

**What to build:** Die verwaltende Person erzeugt aus einer abgeschlossenen Fassung die Dokumente, die sie tatsächlich verschickt: die Gesamtabrechnung für die Unterlagen und je Eigentümer eine Einzelabrechnung als eigenständiges PDF, das die Zahlen der anderen Eigentümer nicht enthält.

Kopfdaten, Fußdaten und der Anschreibentext sind **Stammdaten** und werden beim Druck aktuell gelesen — sie sind nicht Teil der Fassung. Ein Nachdruck kann deshalb anders aussehen als das Original in den Händen der Eigentümer; die Zahlen bleiben identisch (ADR-0005). Ein Vorlagen-Editor ist ausdrücklich nicht Teil dieses Tickets, die Tabellenstruktur steht im Programm.

Jedes erzeugte Dokument trägt seine **Fassungsnummer sichtbar** in Kopf- oder Fußzeile. Ohne das ist die gesamte Fassungsverwaltung folgenlos.

PDFs entstehen aus HTML und CSS, gedruckt durch einen Headless-Browser.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Aus einer abgeschlossenen Fassung ist die Gesamtabrechnung als PDF erzeugbar
- [ ] Je Eigentümer ist eine Einzelabrechnung als eigenständiges PDF erzeugbar, ohne Zahlen anderer Eigentümer
- [ ] Jedes PDF trägt die Fassungsnummer sichtbar
- [ ] Kopfdaten, Fußdaten und Anschreibentext sind als Stammdaten pflegbar und erscheinen im Dokument
- [ ] Ein Nachdruck einer älteren Fassung liefert die damaligen Zahlen mit den aktuellen Kopf- und Fußdaten
- [ ] Je Dokumenttyp sichert ein Snapshot des erzeugten HTML ab, dass Beträge, Adressat und Fassungsnummer enthalten sind — nicht als PDF-Bytes geprüft
