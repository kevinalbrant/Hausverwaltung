import type { DatabaseSync } from 'node:sqlite'

import { gewichtssumme } from '../rechnen/verteilung.ts'
import { schluesselVorbelegung, type Kostenanteile } from './begriffe.ts'
import { abrechnung } from './jahresabrechnung.ts'
import { liste, pruefeAngelegt } from './wirtschaftsperioden.ts'

/**
 * Die Kostenanteile je Einheit samt der Hausgrundlage und Schlüsselwerte aus
 * derselben aktuellen Berechnung — die Angaben, die die Vermietung für ihren
 * nachvollziehbaren Weiterverteilungsweg braucht (ADR-0002).
 *
 * Es wird hier nichts neu verteilt. Die Anteile stehen in der Jahresabrechnung,
 * fertig gerechnet, und werden nur noch je Einheit herausgereicht: die
 * Betriebskostenabrechnung soll sich gegen die Jahresabrechnung prüfen lassen,
 * und zwei Wege zu derselben Zahl wären zwei Gelegenheiten, dass sie
 * auseinanderlaufen.
 *
 * Sie werden aus jeder angelegten Periode live berechnet.
 */

/**
 * Alle angelegten Perioden, jüngste zuerst.
 */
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

  const stand = abrechnung(datenbank, jahr)

  // Der Posten und sein Nachweis gehören zur selben aktuellen Rechnung wie die
  // Einheitsbeträge. Über die Kostenart zusammengeführt und nicht über die
  // Stelle in der Liste: dass beide in derselben Reihenfolge stehen, ist eine
  // Zusicherung der Aufstellung und keine, an der eine Zuordnung hängen sollte.
  const posten = new Map(
    stand.gesamtaufstellung.flatMap((zeile) =>
      zeile.kostenart === null ? [] : [[zeile.kostenart.id, zeile] as const],
    ),
  )

  return {
    jahr,
    jeEinheit: stand.einzelabrechnungen.map((einzelabrechnung) => ({
      einheitId: einzelabrechnung.einheit.id,
      // Ohne Kostenart ist es die Zuführung zur Erhaltungsrücklage: sie trägt
      // keine Umlagefähigkeit, weil sie keine Kostenart ist, und fällt damit
      // schon an der Grenze weg statt erst hinter ihr.
      anteile: einzelabrechnung.anteile.flatMap((anteil) => {
        if (anteil.kostenart === null) return []

        const gesamtposten = posten.get(anteil.kostenart.id)
        if (gesamtposten === undefined) {
          throw new Error(
            `Der Posten „${anteil.bezeichnung}“ fehlt in der aktuellen Abrechnung der Wirtschaftsperiode ${jahr}`,
          )
        }

        const nachweis = gesamtposten.nachweis
        const gewichte = nachweis.gewichte
        const gewicht = gewichte.find((wert) => wert.einheitId === einzelabrechnung.einheit.id)

        return [
          {
            kostenart: anteil.kostenart,
            schluessel: gesamtposten.schluessel ?? schluesselVorbelegung,
            betragCent: anteil.betragCent,
            verteilungsgrundlage: {
              ausgangsbetragCent: gesamtposten.betragCent,
              gewicht: gewicht?.gewicht ?? null,
              gesamtgewicht: gewichte.length === 0 ? null : gewichtssumme(gewichte),
              personentage: nachweis.personenzeiten !== undefined,
              nachweisUeberliefert: true,
            },
            ...(anteil.verbrauch === undefined || anteil.verbrauch === null
              ? {}
              : { verbrauch: anteil.verbrauch }),
          },
        ]
      }),
    })),
  }
}
