import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, type Kostenanteile } from './begriffe.ts'
import { geltendeFassung, zahlen } from './fassungen.ts'
import { liste, pruefeAngelegt } from './wirtschaftsperioden.ts'

/**
 * Die Kostenanteile je Einheit — das eine, was die Gemeinschaft der Vermietung
 * über ihre Zahlen sagt (ADR-0002).
 *
 * Es wird hier nichts gerechnet. Die Anteile stehen in der geltenden Fassung,
 * fertig verteilt, und werden nur noch je Einheit herausgereicht: die
 * Betriebskostenabrechnung soll sich gegen die Jahresabrechnung prüfen lassen,
 * und zwei Wege zu derselben Zahl wären zwei Gelegenheiten, dass sie
 * auseinanderlaufen.
 *
 * Deshalb auch nur aus einer **abgeschlossenen** Periode: eine offene hat noch
 * keine Zahlen, sondern nur, was bisher erfasst ist.
 */

/**
 * Die abgeschlossenen Perioden, jüngste zuerst — die, für die es überhaupt
 * Kostenanteile gibt.
 *
 * Die Vermietung wählt daraus, statt aus allen angelegten: eine offene Periode
 * anzubieten hieße, eine Auswahl anzubieten, die als Fehler endet.
 */
export function abgeschlossenePerioden(datenbank: DatabaseSync): readonly number[] {
  return liste(datenbank).filter((jahr) => geltendeFassung(datenbank, jahr) !== null)
}

/**
 * Die Kostenanteile aller Einheiten der Periode, je Kostenart und mit deren
 * Umlagefähigkeit.
 *
 * Eine offene Periode ist ein `Eingabefehler` und kein leeres Ergebnis: wer
 * danach fragt, würde sonst mit vorläufigen Zahlen weiterrechnen und es nicht
 * merken.
 */
export function kostenanteile(datenbank: DatabaseSync, jahr: number): Kostenanteile {
  pruefeAngelegt(datenbank, jahr)

  const fassung = geltendeFassung(datenbank, jahr)
  if (fassung === null) {
    throw new Eingabefehler(
      `Die Wirtschaftsperiode ${jahr} ist nicht abgeschlossen. Ihre Kostenanteile stehen erst ` +
        'mit dem Abschluss fest — bis dahin gibt es nur, was bisher erfasst ist.',
    )
  }

  const stand = zahlen(datenbank, jahr, fassung)
  if (stand === null) {
    throw new Error(`Die Fassung ${fassung} der Wirtschaftsperiode ${jahr} fehlt, obwohl sie gilt`)
  }

  return {
    jahr,
    fassung,
    jeEinheit: stand.einzelabrechnungen.map((einzelabrechnung) => ({
      einheitId: einzelabrechnung.einheit.id,
      // Ohne Kostenart ist es die Zuführung zur Erhaltungsrücklage: sie trägt
      // keine Umlagefähigkeit, weil sie keine Kostenart ist, und fällt damit
      // schon an der Grenze weg statt erst hinter ihr.
      anteile: einzelabrechnung.anteile.flatMap((anteil) =>
        anteil.kostenart === null
          ? []
          : [{ kostenart: anteil.kostenart, betragCent: anteil.betragCent }],
      ),
    })),
  }
}
