import type { DatabaseSync } from 'node:sqlite'

import {
  schluesselVorbelegung,
  type Einheit,
  type Kostenart,
  type Schluesseltyp,
  type Verteilungsposten,
  type Verteilungsuebersicht,
} from './begriffe.ts'
import { uebersicht as einheitenuebersicht } from './einheiten.ts'
import { liste as kostenartenliste } from './kostenarten.ts'
import { gespeicherteAnteile, gespeicherteSchluessel } from './umlageschluessel.ts'
import { verteile } from './verteilung.ts'
import { liste as periodenliste, personenzahlen, pruefeAngelegt } from './wirtschaftsperioden.ts'

/**
 * Die Verteilung einer Periode: je Kostenart, was auf sie gebucht wurde, nach
 * welchem Schlüssel es verteilt wird und was davon auf jede Einheit entfällt.
 *
 * Alles in einer Auskunft, weil die Frage, um derentwillen sie gelesen wird —
 * „stimmt das?" —, sich nur aus allem zusammen beantwortet: der Schlüssel
 * erklärt die Beträge, und ohne die Einheiten ordnet sie niemand zu.
 *
 * Ohne Jahresangabe die jüngste Periode; ohne jede Periode eine leere Auskunft,
 * die die Oberfläche anzeigen kann, statt eine Fehlermeldung zu brauchen.
 */
export function uebersicht(datenbank: DatabaseSync, jahr?: number): Verteilungsuebersicht {
  const jahre = periodenliste(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null
  const einheiten = einheitenuebersicht(datenbank).einheiten

  if (gezeigt === null) {
    return { jahr: null, jahre, einheiten, personenzahlen: [], posten: [], summeCent: 0 }
  }
  pruefeAngelegt(datenbank, gezeigt)

  const erfasstePersonenzahlen = personenzahlen(datenbank, gezeigt)
  const schluessel = gespeicherteSchluessel(datenbank, gezeigt)
  const anteile = gespeicherteAnteile(datenbank, gezeigt)
  const betraege = umlagerelevanteBetraege(datenbank, gezeigt)
  const nachEinheit = new Map(
    erfasstePersonenzahlen.map((eintrag) => [eintrag.einheitId, eintrag.anzahl]),
  )

  const posten = kostenartenliste(datenbank).map((kostenart) =>
    zuPosten(
      kostenart,
      schluessel.get(kostenart.id) ?? schluesselVorbelegung,
      betraege.get(kostenart.id) ?? 0,
      einheiten,
      gewichtsquellen(nachEinheit, anteile.get(kostenart.id)),
    ),
  )

  return {
    jahr: gezeigt,
    jahre,
    einheiten,
    personenzahlen: erfasstePersonenzahlen,
    posten,
    summeCent: posten.reduce((bisher, eintrag) => bisher + eintrag.betragCent, 0),
  }
}

/** Das Gewicht je Einheit — für jeden Schlüsseltyp die Größe, die er meint. */
type Gewichtsquelle = (einheit: Einheit) => number

function gewichtsquellen(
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
  }
}

function zuPosten(
  kostenart: Kostenart,
  schluessel: Schluesseltyp,
  betragCent: number,
  einheiten: readonly Einheit[],
  quellen: Record<Schluesseltyp, Gewichtsquelle>,
): Verteilungsposten {
  const gewichte = einheiten.map(quellen[schluessel])
  const verteilt = verteile(betragCent, gewichte)

  return {
    kostenart,
    schluessel,
    betragCent,
    anteile: einheiten.map((einheit, stelle) => ({
      einheitId: einheit.id,
      gewicht: gewichte[stelle] ?? 0,
      betragCent: verteilt?.[stelle] ?? 0,
    })),
    verteilbar: verteilt !== null,
  }
}

/**
 * Was in dieser Periode auf jede Kostenart entfallen ist — nur aus Buchungen,
 * die in die Verteilung eingehen. Eine aus der Erhaltungsrücklage bezahlte
 * Ausgabe ist bereits aufgebracht und ginge sonst ein zweites Mal auf die
 * Eigentümer.
 *
 * Die Periode ist das Kalenderjahr, und das Datum steht als `JJJJ-MM-TT`: ihre
 * Grenzen sind damit ein Vergleich zweier Zeichenketten.
 */
function umlagerelevanteBetraege(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number, number> {
  return new Map(
    datenbank
      .prepare(
        `SELECT kostenart_id, SUM(betrag_cent) AS betrag_cent
         FROM buchung
         WHERE umlagerelevant = 1 AND datum >= ? AND datum <= ?
         GROUP BY kostenart_id`,
      )
      .all(`${jahr}-01-01`, `${jahr}-12-31`)
      .map((zeile) => [Number(zeile['kostenart_id']), Number(zeile['betrag_cent'])]),
  )
}
