import type { DatabaseSync } from 'node:sqlite'

import { verteile } from '../rechnen/verteilung.ts'
import {
  zufuehrungErhaltungsruecklage,
  type Einheit,
  type Kostenart,
  type Posten,
  type PersonenzahlGewicht,
  type Schluesseltyp,
  type Verteilungsposten,
} from './begriffe.ts'
import type { RuecklagenVorjahrSchluessel } from './wirtschaftsplan-begriffe.ts'
import { liste as kostenartenliste } from './kostenarten.ts'
import {
  gespeicherteAnteile,
  gespeicherteEurobetraege,
  gespeicherteSchluessel,
  gespeicherteVerbrauchsverteilungen,
  gespeicherteErhaltungsruecklageVerteilung,
  alsVerbrauchsmenge,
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
export type Gewichtsquelle = (einheit: Einheit) => number | null

export function gewichtsquellen(
  personenzahlen: ReadonlyMap<number, number | null>,
  festeAnteile: ReadonlyMap<number, number> | undefined,
): Record<Schluesseltyp, Gewichtsquelle> {
  return {
    miteigentumsanteil: (einheit) => einheit.miteigentumsanteil,
    wohnflaeche: (einheit) => einheit.wohnflaecheQuadratdezimeter,
    einheitenzahl: () => 1,
    // Nicht erfasst heißt null und nicht eins: eine geratene Person verteilte
    // Kosten auf jemanden, von dem niemand weiß, ob es ihn gibt.
    personenzahl: (einheit) => personenzahlen.get(einheit.id) ?? null,
    verbrauch: () => 0,
    festeAnteile: (einheit) => festeAnteile?.get(einheit.id) ?? 0,
    // Feste Eurobeträge verwenden keine Gewichte; der Eintrag hält die Zuordnung vollständig.
    festeEurobetraege: () => 0,
  }
}

/** Verteilt die Rücklagensumme des Vorjahres nach ihrem eigenen Schlüssel. */
export function ruecklagenVorjahrVerteilen(
  betragCent: number,
  schluessel: RuecklagenVorjahrSchluessel,
  einheiten: readonly Einheit[],
  personenzeiten: readonly PersonenzahlGewicht[],
): ReadonlyMap<number, number | null> {
  const personentage = new Map(
    personenzeiten.map((eintrag) => [eintrag.einheitId, eintrag.personentage]),
  )
  const posten = verteilePosten(
    { kostenart: null, bezeichnung: 'Rücklagen gesamt im Vorjahr' },
    schluessel,
    betragCent,
    einheiten,
    gewichtsquellen(personentage, undefined),
    undefined,
    undefined,
    personenzeiten,
  )
  return new Map(
    posten.anteile.map((anteil) => [
      anteil.einheitId,
      anteil.betragErfasst ? anteil.betragCent : null,
    ]),
  )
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
  verbrauch?: {
    readonly masseinheit: string
    readonly dezimalstellen: number
    readonly mengen: ReadonlyMap<number, number | null>
  },
  personenzeiten?: readonly PersonenzahlGewicht[],
): Verteilungsposten {
  const verbrauchsMengen =
    schluessel === 'verbrauch'
      ? einheiten.map((einheit) => verbrauch?.mengen.get(einheit.id) ?? null)
      : null
  const vollstaendigeVerbrauchsmengen =
    verbrauchsMengen !== null && verbrauchsMengen.every((menge) => menge !== null)
  const gesamtverbrauch =
    vollstaendigeVerbrauchsmengen && verbrauchsMengen !== null
      ? verbrauchsMengen.reduce((summe, menge) => summe + (menge ?? 0), 0)
      : null
  const gesamtmenge =
    verbrauch === undefined || gesamtverbrauch === null
      ? null
      : alsVerbrauchsmenge(gesamtverbrauch, verbrauch.dezimalstellen)
  const rohgewichte =
    schluessel === null
      ? einheiten.map(() => 0)
      : schluessel === 'verbrauch'
        ? verbrauchsMengen?.map((menge) => menge ?? 0) ?? einheiten.map(() => 0)
        : einheiten.map(quellen[schluessel])
  const gewichte = rohgewichte.map((gewicht) => gewicht ?? 0)
  const personenzeitFehlt =
    schluessel === 'personenzahl' && rohgewichte.some((gewicht) => gewicht === null)
  const verteilbarNachVerbrauch =
    schluessel === 'verbrauch' && betragCent !== 0
      ? verbrauch !== undefined && vollstaendigeVerbrauchsmengen && (gesamtverbrauch ?? 0) > 0
      : true
  const verteilt =
    schluessel === null
      ? null
      : schluessel === 'festeEurobetraege'
        ? einheiten.map((einheit) => festeEurobetraege?.get(einheit.id) ?? null)
        : personenzeitFehlt
          ? null
        : schluessel === 'verbrauch' && betragCent === 0
          ? einheiten.map(() => 0)
          : schluessel === 'verbrauch' && !verteilbarNachVerbrauch
            ? null
            : verteile(betragCent, gewichte)
  const anteile = einheiten.map((einheit, stelle) => {
    const betrag = verteilt?.[stelle] ?? null
    const menge = verbrauchsMengen?.[stelle] ?? null
    const anteil = {
      einheitId: einheit.id,
      gewicht:
        schluessel === null || schluessel === 'festeEurobetraege' || schluessel === 'verbrauch'
          ? null
          : (rohgewichte[stelle] ?? null),
      betragCent: betrag ?? 0,
      betragErfasst: betrag !== null,
    }
    return schluessel === 'verbrauch'
      ? {
          ...anteil,
          verbrauch:
            verbrauch === undefined
              ? null
              : {
                  masseinheit: verbrauch.masseinheit,
                  dezimalstellen: verbrauch.dezimalstellen,
                  menge: menge === null ? null : alsVerbrauchsmenge(menge, verbrauch.dezimalstellen),
                  gesamtmenge,
                },
        }
      : anteil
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
      schluessel === 'verbrauch'
        ? betragCent === 0 || verteilbarNachVerbrauch
        : schluessel === 'personenzahl' && betragCent === 0
          ? true
        : verteilt !== null &&
          (schluessel !== 'festeEurobetraege' || anteile.every((anteil) => anteil.betragErfasst)),
    ...(schluessel === 'verbrauch'
      ? {
          verbrauch:
            verbrauch === undefined
              ? null
              : {
                  masseinheit: verbrauch.masseinheit,
                  dezimalstellen: verbrauch.dezimalstellen,
                  gesamtmenge,
                },
        }
      : {}),
    ...(schluessel === 'personenzahl' ? { personenzeiten: personenzeiten ?? [] } : {}),
  }
}

/** Wendet denselben Jahres-Umlageschlüssel auf tatsächliche oder geplante Rücklagen an. */
export function erhaltungsruecklageVerteilen(
  datenbank: DatabaseSync,
  jahr: number,
  betragCent: number,
  einheiten: readonly Einheit[],
  personenzeiten: readonly PersonenzahlGewicht[],
): Verteilungsposten {
  const werte = gespeicherteErhaltungsruecklageVerteilung(datenbank, jahr)
  const personentage = new Map(
    personenzeiten.map((eintrag) => [eintrag.einheitId, eintrag.personentage]),
  )
  return verteilePosten(
    { kostenart: null, bezeichnung: zufuehrungErhaltungsruecklage },
    werte.schluessel,
    betragCent,
    einheiten,
    gewichtsquellen(personentage, werte.festeAnteile),
    werte.festeEurobetraege,
    werte.verbrauch,
    personenzeiten,
  )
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
  personenzeiten: readonly PersonenzahlGewicht[],
): readonly Verteilungsposten[] {
  const schluessel = gespeicherteSchluessel(datenbank, jahr)
  const anteile = gespeicherteAnteile(datenbank, jahr)
  const eurobetraege = gespeicherteEurobetraege(datenbank, jahr)
  const verbrauch = gespeicherteVerbrauchsverteilungen(datenbank, jahr)
  const nachEinheit = new Map(
    personenzeiten.map((eintrag) => [eintrag.einheitId, eintrag.personentage]),
  )

  return kostenartenliste(datenbank).map((kostenart) =>
    verteilePosten(
      { kostenart, bezeichnung: kostenart.bezeichnung },
      schluessel.get(kostenart.id) ?? null,
      betragJeKostenart(kostenart),
      einheiten,
      gewichtsquellen(nachEinheit, anteile.get(kostenart.id)),
      eurobetraege.get(kostenart.id),
      verbrauch.get(kostenart.id),
      personenzeiten,
    ),
  )
}
