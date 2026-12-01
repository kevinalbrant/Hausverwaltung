import type { DatabaseSync } from 'node:sqlite'

import { verteile } from '../rechnen/verteilung.ts'
import {
  type Einheit,
  type Kostenart,
  type Posten,
  type Schluesseltyp,
  type Verteilungsposten,
} from './begriffe.ts'
import { liste as kostenartenliste } from './kostenarten.ts'
import {
  gespeicherteAnteile,
  gespeicherteEurobetraege,
  gespeicherteSchluessel,
  personenzahlen,
} from './umlageschluessel.ts'

/**
 * Die eine Stelle, an der ein Umlageschlüssel angewandt wird.
 *
 * `umlageschluessel.ts` führt die Regel, `verteilung.ts` teilt eine Zahl auf
 * Gewichte auf — dieses Modul bringt beides zusammen: es sucht dem Schlüssel
 * seine Gewichte und macht aus einem Betrag einen Posten mit Anteilen je
 * Einheit.
 *
 * Es steht zwischen den beiden, weil zwei Aufstellungen es brauchen: die
 * Jahresabrechnung verteilt, was gebucht wurde, der Wirtschaftsplan, was
 * geplant ist. Dass beide denselben Schlüssel, dieselben Gewichte und dieselbe
 * Restcent-Zuteilung benutzen, ist damit keine Verabredung zwischen zwei
 * Modulen, sondern folgt daraus, dass es diese eine Stelle gibt — und Planung
 * und Abrechnung vergleichbar zu halten ist genau der Grund, aus dem es sie
 * gibt.
 */

/**
 * Das Gewicht je Einheit — für jeden Schlüsseltyp die Größe, die er meint.
 *
 * Als Funktion und nicht als gespeicherte Zahl: der Schlüssel wählt aus, welche
 * Eigenschaft der Einheit gerade das Gewicht ist, und die steht in den
 * Stammdaten.
 */
export type Gewichtsquelle = (einheit: Einheit) => number

export function gewichtsquellen(
  personenzahlen: ReadonlyMap<number, number>,
  festeAnteile: ReadonlyMap<number, number> | undefined,
): Record<Schluesseltyp, Gewichtsquelle> {
  return {
    miteigentumsanteil: (einheit) => einheit.miteigentumsanteil,
    wohnflaeche: (einheit) => einheit.wohnflaecheQuadratdezimeter,
    einheitenzahl: () => 1,
    // Nicht erfasst heißt null und nicht eins: eine geratene Person verteilte
    // Kosten auf jemanden, von dem niemand weiß, ob es ihn gibt.
    personenzahl: (einheit) => personenzahlen.get(einheit.id) ?? 0,
    festeAnteile: (einheit) => festeAnteile?.get(einheit.id) ?? 0,
    // Feste Eurobeträge verwenden keine Gewichte; der Eintrag hält die Zuordnung vollständig.
    festeEurobetraege: () => 0,
  }
}

/**
 * Verteilt einen Betrag nach einem Schlüssel auf die Einheiten und macht daraus
 * einen Posten.
 *
 * Ist die Summe der Gewichte null, bleibt der Betrag unverteilt und der Posten
 * sagt es (`verteilbar`) — statt aus einer Aufstellung zu verschwinden.
 */
export function verteilePosten(
  posten: Posten,
  schluessel: Schluesseltyp | null,
  betragCent: number,
  einheiten: readonly Einheit[],
  quellen: Record<Schluesseltyp, Gewichtsquelle>,
  festeEurobetraege?: ReadonlyMap<number, number | null>,
): Verteilungsposten {
  const gewichte = schluessel === null ? einheiten.map(() => 0) : einheiten.map(quellen[schluessel])
  const verteilt =
    schluessel === null
      ? null
      : schluessel === 'festeEurobetraege'
        ? einheiten.map((einheit) => festeEurobetraege?.get(einheit.id) ?? null)
        : verteile(betragCent, gewichte)
  const anteile = einheiten.map((einheit, stelle) => {
    const betrag = verteilt?.[stelle] ?? null
    return {
      einheitId: einheit.id,
      gewicht:
        schluessel === null || schluessel === 'festeEurobetraege'
          ? null
          : (gewichte[stelle] ?? 0),
      betragCent: betrag ?? 0,
      betragErfasst: betrag !== null,
    }
  })
  const zugeordnetCent = anteile.reduce(
    (summe, anteil) => summe + (anteil.betragErfasst ? anteil.betragCent : 0),
    0,
  )

  return {
    ...posten,
    schluessel,
    betragCent,
    anteile,
    zugeordnetCent,
    offenCent: betragCent - zugeordnetCent,
    verteilbar:
      verteilt !== null &&
      (schluessel !== 'festeEurobetraege' || anteile.every((anteil) => anteil.betragErfasst)),
  }
}

/**
 * Je Kostenart ein Posten, verteilt nach dem Schlüssel dieser Periode — und
 * zwar nach demselben, gleich woher der Betrag kommt.
 *
 * Was zu verteilen ist, sagt `betragJeKostenart`: die Jahresabrechnung reicht
 * die gebuchten Beträge herein, der Wirtschaftsplan die geplanten.
 *
 * Jede Kostenart steht darin, auch die mit dem Betrag null: eine Kostenart, für
 * die nichts anfiel, ist eine Auskunft, und in einer Aufstellung, aus der sie
 * verschwindet, fällt niemandem auf, dass sie fehlt.
 */
export function postenJeKostenart(
  datenbank: DatabaseSync,
  jahr: number,
  einheiten: readonly Einheit[],
  betragJeKostenart: (kostenart: Kostenart) => number,
): readonly Verteilungsposten[] {
  const schluessel = gespeicherteSchluessel(datenbank, jahr)
  const anteile = gespeicherteAnteile(datenbank, jahr)
  const eurobetraege = gespeicherteEurobetraege(datenbank, jahr)
  const nachEinheit = new Map(
    personenzahlen(datenbank, jahr).map((eintrag) => [eintrag.einheitId, eintrag.anzahl]),
  )

  return kostenartenliste(datenbank).map((kostenart) =>
    verteilePosten(
      { kostenart, bezeichnung: kostenart.bezeichnung },
      schluessel.get(kostenart.id) ?? null,
      betragJeKostenart(kostenart),
      einheiten,
      gewichtsquellen(nachEinheit, anteile.get(kostenart.id)),
      eurobetraege.get(kostenart.id),
    ),
  )
}
