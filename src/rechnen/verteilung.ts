/**
 * Die eine Verteilungsfunktion: Betrag und Gewichte hinein, Beträge heraus.
 *
 * Sie hängt an nichts — keine Datenbank, keine Begriffe, kein Kontext. Wer
 * etwas auf Einheiten, auf Nutzungszeiträume oder auf sonst etwas aufteilt,
 * benutzt diese Funktion und erbt damit ihre Zusicherungen, statt sie ein
 * zweites Mal zu formulieren.
 *
 * Sie steht deshalb neben den Kontexten und nicht in einem von ihnen: die
 * Gemeinschaft verteilt Kosten auf Einheiten, die Vermietung den Einheitsbetrag
 * auf Nutzungszeiträume, und dass beide dieselbe Restcent-Zuteilung benutzen,
 * ist die Zusicherung, um derentwillen es diese Funktion gibt. Läge sie in der
 * Gemeinschaft, wäre ihre Benutzung ein Durchgriff über die Grenze (ADR-0002) —
 * und sie trägt nichts über die Grenze, weil sie von nichts weiß.
 */

/** Die Summe der in einem Nachweis überlieferten Gewichte. */
export function gewichtssumme(
  gewichte: readonly { readonly gewicht?: number | null }[],
): number {
  return gewichte.reduce((summe, eintrag) => summe + (eintrag.gewicht ?? 0), 0)
}

/**
 * Verteilt `betragCent` im Verhältnis der `gewichte`.
 *
 * Zugesichert wird:
 *
 * - **Die Summe der Ergebnisse ist exakt `betragCent`.** Das ist die Aufgabe
 *   dieser Funktion und nicht die ihrer Aufrufer; eine Abrechnung, die um
 *   Cent-Beträge nicht aufgeht, ist genau der Fehler, der in einer
 *   Tabellenkalkulation entsteht und hier nicht mehr entstehen soll.
 * - **Rundungsreste gehen an den größten Rest.** Wer beim Teilen am meisten
 *   verliert, bekommt den übrigen Cent — das ist nachvollziehbar und
 *   benachteiligt niemanden systematisch.
 * - **Bei Gleichstand entscheidet die Reihenfolge der Gewichte.** Dieselbe
 *   Eingabe ergibt dasselbe Ergebnis, heute wie in fünf Jahren.
 * - **Das Vorzeichen ändert an der Rundung nichts.** Verteilt wird der Betrag
 *   ohne Vorzeichen, das Ergebnis trägt es wieder — eine Ausgabe wird nicht
 *   anders geteilt als eine Einnahme.
 *
 * Ohne Gewicht keine Verteilung: ist die Summe der Gewichte null, gibt es
 * nichts, wonach verteilt werden könnte — dann `null`. Der Aufrufer weist den
 * Betrag dann als unverteilt aus, statt ihn stillschweigend verschwinden zu
 * lassen.
 *
 * Betrag und Gewichte müssen ganzzahlig sein und die Gewichte nicht negativ;
 * das prüft, wer sie entgegennimmt, und nicht diese Funktion. Ein gebrochener
 * Wert bricht hier laut ab und rechnet nicht still falsch weiter.
 */
export function verteile(
  betragCent: number,
  gewichte: readonly number[],
): readonly number[] | null {
  const summeDerGewichte = gewichte.reduce((bisher, gewicht) => bisher + gewicht, 0)
  if (summeDerGewichte <= 0) return null

  const vorzeichen = betragCent < 0 ? -1 : 1
  const zuVerteilen = BigInt(Math.abs(betragCent))
  const nenner = BigInt(summeDerGewichte)

  // Gerechnet wird in ganzen Zahlen beliebiger Größe. Betrag mal Gewicht
  // überschreitet sonst irgendwann die Genauigkeit einer Gleitkommazahl, und
  // ein einziger Cent zu viel im Grundanteil verteilte am Ende mehr, als
  // hereingekommen ist — an einer Stelle, an der es niemandem auffiele.
  const produkte = gewichte.map((gewicht) => zuVerteilen * BigInt(gewicht))

  // Der Grundanteil ist der abgerundete Bruchteil. Der Rest bleibt sein Zähler
  // — der Nenner ist überall die Summe der Gewichte, und Brüche zu vergleichen
  // heißt damit, ihre Zähler zu vergleichen.
  const grundanteile = produkte.map((produkt) => Number(produkt / nenner))
  const reste = produkte.map((produkt) => produkt % nenner)

  const uebrig =
    Math.abs(betragCent) - grundanteile.reduce((bisher, anteil) => bisher + anteil, 0)
  const nachRest = grundanteile
    .map((_, stelle) => stelle)
    .sort((eine, andere) => vergleiche(reste[andere], reste[eine]) || eine - andere)

  for (const stelle of nachRest.slice(0, uebrig)) {
    grundanteile[stelle] = (grundanteile[stelle] ?? 0) + 1
  }

  // Die Null bekommt kein Vorzeichen: `-0` sähe in der Anzeige als „-0,00 €"
  // aus und wäre die eine Zahl, über die niemand hinwegliest.
  return grundanteile.map((anteil) => (anteil === 0 ? 0 : anteil * vorzeichen))
}

/** Ordnet zwei Reste, ohne ihre Differenz in eine Gleitkommazahl zu zwängen. */
function vergleiche(eine: bigint | undefined, andere: bigint | undefined): number {
  const links = eine ?? 0n
  const rechts = andere ?? 0n
  if (links === rechts) return 0
  return links > rechts ? 1 : -1
}
