# Anzeigefehler und Startmeldung

Status: resolved

Nachtrag zu `.scratch/abweisungen-und-dokumentdatum/spec.md`. Deren sieben Tickets (24–30) sind
gebaut; beim erneuten Durchspielen der Anwendung im Browser blieben drei Stellen übrig, die dort
ausdrücklich **ohne** Ticket mitlaufen sollten. Sie sind es nicht geworden, und sie sind kleiner
als der Aufwand, sie ein drittes Mal zu beschreiben. Die Ticketnummern laufen weiter bei 31.

## Problem Statement

Die Anwendung rechnet richtig und sagt inzwischen auch, was sie tut. An drei Stellen sieht sie
trotzdem kaputt aus.

**Eine Tabelle läuft aus ihrer Karte.** Auf der Verteilungsseite ist der Knopf „Übernehmen" am
rechten Rand abgeschnitten, und der erklärende Satz unter der Personenzahl-Tabelle endet mitten im
Wort. Gemessen bei 1470 Pixel Fensterbreite: die Karte ist 958 Pixel breit, die Tabelle darin 1041.
Die Karte darf waagerecht schieben — das ist so gewollt, ein verborgener Knopf wäre schlimmer als
ein Schiebebalken —, aber der Balken erscheint erst beim Darüberfahren, und bis dahin sieht die
verwaltende Person einen halben Satz und einen halben Knopf.

**Die Filterreihe über den Buchungen sitzt schief.** „Von" und „Bis" stehen auf anderer Höhe als
„Kostenart" und „Bankkonto", und das Datumsfeld „Bis" schiebt sich unter das Feld daneben. Vier
Felder, die zusammen eine Zeile bilden sollen, bilden zwei.

**Der Serverstart bricht mit einem Stapelauszug ab.** Wer die Anwendung ein zweites Mal startet,
ohne zu merken, dass sie schon läuft, bekommt `Unhandled 'error' event`, zehn Zeilen Node-Interna
und den Hinweis `EADDRINUSE`. Die verwaltende Person ist keine Entwicklerin; für sie ist das ein
Absturz ohne Grund.

## Solution

Drei Berichtigungen, zusammen etwa fünf Zeilen.

Die Regel, die der Knopfspalte den Zeilenumbruch nimmt, wird auf Zellen eingegrenzt, die
tatsächlich einen Knopf tragen. Sie zielt heute auf eine **Stelle** in der Zeile und meint einen
**Zweck**; das ist der Grund, aus dem sie eine Fußzeile mit ganzem Satz erwischt.

Die Filterreihe richtet ihre Felder auf einer Höhe aus, und ein Feld bleibt innerhalb seiner
Beschriftung, statt über sie hinauszuwachsen.

Der Serverstart sagt in einem Satz, dass der Port belegt ist und die Anwendung vermutlich schon
läuft. Jeder andere Startfehler bleibt, wie er ist.

## User Stories

1. Als verwaltende Person möchte ich den Knopf „Übernehmen" ganz sehen, damit ich ihn treffen kann,
   ohne die Tabelle vorher zur Seite zu schieben.
2. Als verwaltende Person möchte ich den Hinweis unter der Personenzahl-Tabelle zu Ende lesen
   können, damit ich erfahre, dass die Übernahme meine Entscheidung ist und nicht die der Software.
3. Als verwaltende Person möchte ich, dass die Tabelle in ihre Karte passt, damit ein Schiebebalken
   die Ausnahme bleibt und nicht der Regelfall auf einem gewöhnlichen Bildschirm.
4. Als verwaltende Person möchte ich, dass Knöpfe weiterhin nebeneinander stehen und nicht
   umbrechen, damit die Berichtigung nicht eintauscht, wofür die Regel einmal gedacht war.
5. Als verwaltende Person möchte ich, dass die Berichtigung für jede Tabelle gilt und nicht nur für
   die eine, auf der sie aufgefallen ist, damit dieselbe Stelle nicht in einem Jahr erneut bricht.
6. Als verwaltende Person möchte ich die vier Beschriftungen der Filterreihe auf einer Höhe lesen,
   damit ich sie als eine Zeile wahrnehme.
7. Als verwaltende Person möchte ich, dass sich die Filterfelder nicht überlappen, damit ich sehe,
   wo eines endet und das nächste beginnt.
8. Als verwaltende Person möchte ich, dass die Filterreihe auch in einem schmalen Fenster ordentlich
   umbricht, damit die Berichtigung nicht nur bei einer Fensterbreite stimmt.
9. Als verwaltende Person möchte ich beim Start in einem Satz erfahren, dass der Port belegt ist,
   damit ich weiß, dass die Anwendung schon läuft, statt einen Absturz zu vermuten.
10. Als verwaltende Person möchte ich, dass die Anwendung in diesem Fall mit einem
    Fehlschlag-Status endet, damit ein Startskript den Fehlversuch bemerkt.
11. Als Entwickler möchte ich, dass jeder andere Startfehler unverändert mit seinem Stapelauszug
    erscheint, damit eine unbekannte Ursache nicht hinter einem beruhigenden Satz verschwindet.
12. Als Entwickler möchte ich, dass keine dieser drei Berichtigungen eine neue Abstraktion
    einführt, damit fünf Zeilen fünf Zeilen bleiben.

## Implementation Decisions

Die Entscheidungen wurden ohne den Nutzer getroffen — diese Sitzung hatte keinen Zugang zu ihm.
Jede steht deshalb mit ihrer verworfenen Alternative da, damit sie nachträglich geprüft und
umgestoßen werden kann.

**Die Knopfregel wird auf Zellen mit Knopf eingegrenzt.** Die heutige Regel wählt die letzte Zelle
einer Zeile und nimmt ihr den Zeilenumbruch. Gemeint ist die Spalte der Knöpfe; getroffen wird
jede letzte Zelle. Im Projekt gibt es siebenundzwanzig Zellen, die mehrere Spalten überspannen —
genau eine davon ist eine letzte Zelle mit Fließtext, und genau die bricht. Dass die Regel auf die
Stelle statt auf den Zweck zielt, hat schon einmal geschadet: die Klasse für leere Tabellen musste
als `td.leer` geschrieben werden statt als `.leer`, weil sonst die Rechtsbündigkeit der Knopfspalte
gewinnt, und der Kommentar daneben sagt es. Das ist ein Workaround für dieselbe Ursache. Die Regel
prüft künftig, ob die Zelle einen Knopf enthält. _Verworfen_: eine eigene Klasse an jeder
Knopfzelle — neun Fundstellen statt einer Zeile; die Regel ersatzlos streichen — dann brechen die
Knöpfe um, wogegen sie einmal geschrieben wurde.

**Die Bedingung darf auf den Elternteil sehen.** Das setzt einen CSS-Wähler voraus, der den Inhalt
einer Zelle prüft. Er ist hier unbedenklich: die Anwendung läuft lokal auf dem Rechner der
verwaltenden Person (ADR-0004), die Oberfläche in deren Browser, und das erzeugte Dokument wird von
einem installierten Chrome, Chromium oder Edge gedruckt (ADR-0007). Es gibt keinen fremden Browser,
auf den Rücksicht zu nehmen wäre.

**Der Workaround für leere Tabellen bleibt stehen.** Nach der Eingrenzung bräuchte `td.leer` seine
Verschärfung nicht mehr. Ihn zurückzubauen wäre eine Änderung ohne sichtbaren Gewinn an einer
Stelle, die mittig ausgerichtet ist und es bleiben soll. _Verworfen_: mit aufräumen — das Risiko,
die Zentrierung zu verlieren, ist größer als der Gewinn, eine überflüssige Zeile loszuwerden.

**Die Filterreihe hat zwei Ursachen, und beide werden benannt.** Die erste: die Reihe richtet ihre
Beschriftungsblöcke an deren Unterkante aus, und Chromes Datumsfeld ist höher als ein Auswahlfeld —
deshalb stehen die Beschriftungen auf zwei Höhen. Die zweite: die Obergrenze für die Breite liegt
auf dem Beschriftungsblock, nicht auf dem Feld darin, sodass das Feld über seinen Block
hinauswachsen und das nächste überlappen kann. Welche Deklarationen das beheben, wird beim Bauen im
Browser nachgemessen und nicht hier festgeschrieben: eine Spec, die CSS diktiert, das niemand
gemessen hat, veraltet schneller als sie geschrieben ist. _Verworfen_: den Feldern eine feste Höhe
geben — eine Zahl, die bei anderer Schriftgröße wieder bricht.

_Nachtrag aus der Messung_: Die erste Ursache stimmte — Datumsfeld 40 Pixel hoch, Auswahlfeld 35,
an der Unterkante ausgerichtet standen die Beschriftungen auf 248 und 253. Die zweite stimmte
nicht. Die Obergrenze auf dem Beschriftungsblock war nicht das Problem; ein `input` zählte
Innenabstand und Rahmen nicht zu seiner Breite, ein `select` dagegen schon. Bei gleichem Platz
maßen sie deshalb 163 gegen 142 Pixel, und nur die Datumsfelder ragten über ihren Block. Behoben
ist es an dieser Ursache, und damit für **jedes** Feld der Oberfläche und nicht nur für die vier
in der Filterreihe: die Felder aller Formulare sind seither rund zwanzig Pixel schmaler und halten
die Obergrenzen ein, die das Stylesheet ihnen ohnehin schon zuschrieb.

**Nur der belegte Port wird übersetzt.** Der Serverstart bekommt eine Fehlerbehandlung, die genau
den einen bekannten Fall in einen Satz fasst und das Programm mit einem Fehlschlag-Status beendet;
jeder andere Fehler wird unverändert weitergereicht. _Verworfen_: jeden Startfehler abfangen und in
Klartext fassen — das verschluckt genau die Ursachen, die man nicht vorhergesehen hat, hinter einer
Meldung, die dann falsch ist.

**Der Port bleibt fest verdrahtet.** Ihn konfigurierbar zu machen, wäre die naheliegende
Anschlussidee und ist hier keine: ein Nutzer, ein Rechner, eine Anwendung. Wer zwei Stände
gleichzeitig braucht, hat ein anderes Problem als eine Umgebungsvariable.

**Kein ADR.** Gemessen an den drei Bedingungen: Alle drei sind in einer Minute umkehrbar, keine
wird einen späteren Leser nach dem Warum fragen lassen, und keine ist das Ergebnis eines echten
Zielkonflikts — es sind Berichtigungen, keine Weggabelungen. Ein ADR für sie schriebe die
Entscheidungen auf, die man am wenigsten nachschlagen muss.

**Kein Eintrag in den Kontextbeschreibungen.** Es entsteht kein neuer Fachbegriff. Knopfspalte,
Filterreihe und Startmeldung sind Bauteile der Oberfläche und des Betriebs, nicht Gegenstände der
Gemeinschaft oder der Vermietung; das Glossar ist ein Glossar der Fachsprache und keine Ablage für
alles, was einmal entschieden wurde.

## Testing Decisions

Ein guter Test prüft, was die verwaltende Person erlebt, über die Anwendungsschnittstelle und nicht
über die Innereien. Für diese drei gibt es nichts, was diese Bedingung erfüllen könnte, und es wird
auch nichts dafür erfunden.

**Die beiden Anzeigefehler bleiben ohne Naht.** Sie liegen ganz in der Oberfläche, die im Projekt
keine Tests hat. Was hier zu prüfen wäre — ob ein Knopf sichtbar ist, ob vier Beschriftungen auf
einer Höhe stehen —, ist eine Aussage über gerechnetes Layout und nicht über eine Zahl; sie
verlangte einen Browser im Testlauf. Geprüft wird von Hand im Browser, an der Stelle, an der
gemessen wurde: die Verteilungsseite bei 1470 Pixel Fensterbreite, die Karte der Personenzahlen
ohne waagerechten Überhang, und die Filterreihe der Buchungen bei voller wie bei schmaler
Fensterbreite. Dazu die Gegenprobe, dass die Knöpfe in den übrigen Tabellen weiterhin nebeneinander
stehen und rechtsbündig sitzen.

**Die Startmeldung bleibt ebenfalls ohne Naht.** Sie entsteht beim Hochfahren des Prozesses, und
der Prozess ist im Projekt keine geprüfte Einheit — die Tests sprechen mit den beiden
Anwendungsschnittstellen und starten keinen Server. Eine Naht dafür hieße, das Hochfahren aus dem
Startskript herauszulösen, damit ein Test es aufrufen kann: mehr neue Struktur als behobener
Fehler. Geprüft wird von Hand, indem die Anwendung ein zweites Mal gestartet wird, während die
erste läuft.

**Die vorhandenen Tests bleiben der Wächter dagegen, dass nebenbei etwas anderes kaputtgeht.** Sie
müssen nach diesen Änderungen unverändert durchlaufen; keine der drei berührt eine Zahl, ein
Dokument oder eine Anwendungsschnittstelle.

## Out of Scope

- **Ein konfigurierbarer Port.** Fest verdrahtet, und das bleibt so.
- **Tests für die Oberfläche.** Weder für diese Berichtigungen noch nebenbei.
- **Ein Umbau der Tabellen.** Die Karte darf weiterhin waagerecht schieben; dass sie es auf einem
  gewöhnlichen Bildschirm nicht mehr muss, ist der ganze Zweck.
- **Der Rückbau des Workarounds für leere Tabellen.** Er wird überflüssig und bleibt trotzdem.
- **Ein Seitentitel je Bereich, Routing und Browser-Zurück.** Beim Durchspielen genannt, bewusst
  nicht aufgegriffen — siehe die vorige Spec.

## Further Notes

Die Grilling-Runde zu diesen drei Punkten wurde ohne den Nutzer geführt: die Sitzung, die sie
entschieden hat, hatte keinen Zugang zu ihm. Jede Entscheidung steht oben mit ihrer verworfenen
Alternative, damit sie sich nachträglich prüfen lässt. Drei Punkte verdienen einen zweiten Blick:
der CSS-Wähler, der auf den Inhalt einer Zelle sieht; die Entscheidung, die Deklarationen der
Filterreihe erst beim Bauen im Browser festzulegen; und dass es für keinen der drei einen Test
gibt.

Die Further Notes der vorigen Spec sagen, diese drei Berichtigungen liefen „ohne Ticket" mit. Das
war die Absicht und ist nicht eingetreten; der Satz dort ist entsprechend berichtigt und verweist
hierher. Die vierte in jener Aufzählung — die fehlende Zeile „davon auf die Einheiten verteilt" auf
der Verteilungsseite — ist tatsächlich ohne Ticket gebaut worden und beim Durchspielen bestätigt.

**Zuschnitt der Tickets**, drei Stück ab Nummer 31: die Knopfregel trifft nur noch Knöpfe · die
Filterreihe steht auf einer Höhe · der Serverstart sagt, wenn der Port belegt ist.
