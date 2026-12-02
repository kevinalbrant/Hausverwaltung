import type { DatabaseSync } from 'node:sqlite'

import { geltendeFassung } from './fassungen.ts'
import { fuehrtErhaltungsruecklage } from './bankkonten.ts'
import {
  zufuehrungErhaltungsruecklage,
  type Einheit,
  type Verteilungsposten,
  type Verteilungsuebersicht,
} from './begriffe.ts'
import { einheitenDerPeriode } from './einheiten.ts'
import { nachweiseDerPeriode, summeCent } from './nachweise.ts'
import { fuerPeriode as personenzahlenFuerPeriode } from './personenzahlen.ts'
import { personenzahlen as altePersonenzahlen } from './umlageschluessel.ts'
import { bestimmeVollstaendigkeit } from './vollstaendigkeit.ts'
import { gewichtsquellen, postenJeKostenart, verteilePosten } from './verteilungsposten.ts'
import { liste as periodenliste, pruefeAngelegt } from './wirtschaftsperioden.ts'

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
    return {
      jahr: null,
      jahre,
      einheiten,
      personenzahlen: [],
      personenzeiten: [],
      posten: [],
      summeCent: 0,
      verteiltCent: 0,
      vollstaendigkeit: { vollstaendig: true, gruende: [] },
      abgeschlossen: false,
    }
  }
  pruefeAngelegt(datenbank, gezeigt)

  const personenzeiten = personenzahlenFuerPeriode(datenbank, gezeigt, einheiten)
  const jahreswerte = altePersonenzahlen(datenbank, gezeigt)
  // Was auf einen Posten entfällt, ist die Summe der Bewegungen, die ihn
  // ergeben — dieselben, die der Nachweis der Jahresabrechnung aufführt. Eine
  // eigene Summenabfrage daneben wäre eine zweite Bedingung dafür, was
  // dazugehört, und die beiden liefen irgendwann auseinander.
  const nachweise = nachweiseDerPeriode(datenbank, gezeigt)
  const nachEinheit = new Map(
    personenzeiten.map((eintrag) => [eintrag.einheitId, eintrag.personentage]),
  )

  const posten = [
    ...postenJeKostenart(
      datenbank,
      gezeigt,
      einheiten,
      (kostenart) => summeCent(nachweise.get(kostenart.id) ?? []),
      personenzeiten,
    ),
    ...zufuehrungsposten(datenbank, einheiten, nachEinheit, summeCent(nachweise.get(null) ?? [])),
  ]

  return {
    jahr: gezeigt,
    jahre,
    einheiten,
    personenzahlen: jahreswerte,
    personenzeiten,
    posten,
    summeCent: posten.reduce((bisher, eintrag) => bisher + eintrag.betragCent, 0),
    verteiltCent: posten.reduce((bisher, eintrag) => bisher + eintrag.zugeordnetCent, 0),
    vollstaendigkeit: bestimmeVollstaendigkeit(posten, einheiten),
    abgeschlossen: geltendeFassung(datenbank, gezeigt) !== null,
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
 * Der Betrag kommt fertig herein und trägt schon das Vorzeichen der Kosten:
 * zugeführtes Geld ist für die Eigentümer ein Aufwand. Welche Umbuchungen ihn
 * ergeben, entscheidet `nachweise.ts` — dieselbe Auswahl, die der Nachweis der
 * Abrechnung aufführt.
 */
function zufuehrungsposten(
  datenbank: DatabaseSync,
  einheiten: readonly Einheit[],
  personenzahlen: ReadonlyMap<number, number | null>,
  betragCent: number,
): readonly Verteilungsposten[] {
  if (!fuehrtErhaltungsruecklage(datenbank)) return []

  return [
    verteilePosten(
      { kostenart: null, bezeichnung: zufuehrungErhaltungsruecklage },
      // Fest und nicht wählbar: der Umlageschlüssel wird je Kostenart und
      // Periode festgelegt, und dieser Posten hat keine Kostenart.
      'miteigentumsanteil',
      betragCent,
      einheiten,
      // Feste Anteile gibt es hier nicht; die übrigen Quellen stehen bereit,
      // weil `verteilePosten` sich seine nach dem Schlüssel aussucht.
      gewichtsquellen(personenzahlen, undefined),
    ),
  ]
}
