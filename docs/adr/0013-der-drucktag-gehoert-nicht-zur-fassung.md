# Der Drucktag gehört nicht zur Fassung

**Historical context:** ADR-0023 removes community Fassungen. The print date is still supplied at document generation and is not an output-state field.

Jedes Dokument trägt den Tag, an dem es gedruckt wurde, ausgeschrieben und mit dem Ort des Absenders („Berlin, 18. September 2026"). Beim Mieter hängt daran die Abrechnungsfrist des § 556 Abs. 3 BGB.

Der Tag ist **kein Bestandteil der Fassung**. Er ist wie Kopfzeile, Fußzeile und Anschreiben „beim Druck aktuell gelesen": ein Nachdruck trägt den Tag des Nachdrucks. Wann abgerechnet wurde, sagt die Fassungshistorie, die den Abschluss ohnehin mit Zeitpunkt führt.

Der Tag kommt als Parameter herein (ohne Angabe: heute in der Zeitzone des Rechners); kein Dokumentmodul liest eine Uhr. Nur so bleiben die Schnappschüsse der Dokumente prüfbar.

## Verworfene Gegenposition

Ein **eingefrorenes Abschlussdatum** in der Fassung wäre der bessere Fristnachweis: jeder Nachdruck trüge denselben Tag wie das Original. Wir haben es verworfen, weil es eine andere, größere Entscheidung ist (ADR-0005 friert Zahlen ein, nicht das Blatt) und ein Nachdruck sonst behauptete, an einem Tag gedruckt worden zu sein, an dem ihn niemand in der Hand hatte. Wer den Nachweis braucht, findet ihn in der Fassungshistorie; sollte er auf dem Blatt stehen müssen, ist das ein eigener Beschluss.
