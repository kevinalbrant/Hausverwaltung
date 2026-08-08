import type { DatabaseSync } from 'node:sqlite'

import { fuehrtErhaltungsruecklage } from './bankkonten.ts'
import {
  zufuehrungErhaltungsruecklage,
  type Einheit,
  type Verteilungsposten,
  type Verteilungsuebersicht,
} from './begriffe.ts'
import { einheitenDerPeriode } from './einheiten.ts'
import { zufuehrungCent } from './umbuchungen.ts'
import { personenzahlen } from './umlageschluessel.ts'
import { gewichtsquellen, postenJeKostenart, verteilePosten } from './verteilungsposten.ts'
import { grenzen, liste as periodenliste, pruefeAngelegt } from './wirtschaftsperioden.ts'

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
  // Der Eigentümer zum Ende der Periode: wer im Juni verkauft hat, bekommt die
  // Abrechnung des Jahres nicht mehr.
  const einheiten = einheitenDerPeriode(datenbank, gezeigt)

  if (gezeigt === null) {
    return { jahr: null, jahre, einheiten, personenzahlen: [], posten: [], summeCent: 0 }
  }
  pruefeAngelegt(datenbank, gezeigt)

  const erfasstePersonenzahlen = personenzahlen(datenbank, gezeigt)
  const betraege = umlagerelevanteBetraege(datenbank, gezeigt)
  const nachEinheit = new Map(
    erfasstePersonenzahlen.map((eintrag) => [eintrag.einheitId, eintrag.anzahl]),
  )

  const posten = [
    ...postenJeKostenart(
      datenbank,
      gezeigt,
      einheiten,
      (kostenart) => betraege.get(kostenart.id) ?? 0,
    ),
    ...zufuehrungsposten(datenbank, gezeigt, einheiten, nachEinheit),
  ]

  return {
    jahr: gezeigt,
    jahre,
    einheiten,
    personenzahlen: erfasstePersonenzahlen,
    posten,
    summeCent: posten.reduce((bisher, eintrag) => bisher + eintrag.betragCent, 0),
  }
}

/**
 * Die Zuführung zur Erhaltungsrücklage als Posten der Periode — als Liste,
 * weil es sie nur gibt, solange eine Rücklage geführt wird.
 *
 * Sie steht hier und nicht in der Jahresabrechnung, damit sie durch dieselbe
 * Verteilung geht wie jede Kostenart: dieselbe Restcent-Zuteilung, dieselbe
 * Zusicherung, dass die Summe der Anteile den Betrag trifft. Eine zweite
 * Rechnung neben dieser wäre genau die, die irgendwann abwiche.
 *
 * Zugeführtes Geld ist für die Eigentümer ein Aufwand und trägt deshalb das
 * Vorzeichen der Kosten.
 */
function zufuehrungsposten(
  datenbank: DatabaseSync,
  jahr: number,
  einheiten: readonly Einheit[],
  personenzahlen: ReadonlyMap<number, number>,
): readonly Verteilungsposten[] {
  if (!fuehrtErhaltungsruecklage(datenbank)) return []

  // Die Null bekommt kein Vorzeichen: ein Jahr ohne Zuführung stünde sonst als
  // „-0,00 €" da — die eine Zahl, über die niemand hinwegliest.
  const zugefuehrt = zufuehrungCent(datenbank, jahr)

  return [
    verteilePosten(
      { kostenart: null, bezeichnung: zufuehrungErhaltungsruecklage },
      // Fest und nicht wählbar: der Umlageschlüssel wird je Kostenart und
      // Periode festgelegt, und dieser Posten hat keine Kostenart.
      'miteigentumsanteil',
      zugefuehrt === 0 ? 0 : -zugefuehrt,
      einheiten,
      // Feste Anteile gibt es hier nicht; die übrigen Quellen stehen bereit,
      // weil `verteilePosten` sich seine nach dem Schlüssel aussucht.
      gewichtsquellen(personenzahlen, undefined),
    ),
  ]
}

/**
 * Was in dieser Periode auf jede Kostenart entfallen ist — nur aus Buchungen,
 * die in die Verteilung eingehen. Eine aus der Erhaltungsrücklage bezahlte
 * Ausgabe ist bereits aufgebracht und ginge sonst ein zweites Mal auf die
 * Eigentümer.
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
      .all(...grenzen(jahr))
      .map((zeile) => [Number(zeile['kostenart_id']), Number(zeile['betrag_cent'])]),
  )
}
