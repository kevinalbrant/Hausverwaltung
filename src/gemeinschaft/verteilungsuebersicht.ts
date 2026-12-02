import type { DatabaseSync } from 'node:sqlite'

import { geltendeFassung } from './fassungen.ts'
import { fuehrtErhaltungsruecklage } from './bankkonten.ts'
import {
  zufuehrungErhaltungsruecklage,
  type Einheit,
  type PersonenzahlGewicht,
  type Verteilungsposten,
  type Verteilungsuebersicht,
} from './begriffe.ts'
import { einheitenDerPeriode } from './einheiten.ts'
import { nachweiseDerPeriode, summeCent } from './nachweise.ts'
import { fuerPeriode as personenzahlenFuerPeriode } from './personenzahlen.ts'
import {
  gespeicherteErhaltungsruecklageVerteilung,
  personenzahlen as altePersonenzahlen,
} from './umlageschluessel.ts'
import { manuellErfassterNettobetrag } from './jahresbetragErhaltungsruecklage.ts'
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
  const manuellZugefuehrtCent = manuellErfassterNettobetrag(datenbank, gezeigt)
  const zufuehrungCent =
    manuellZugefuehrtCent === null
      ? summeCent(nachweise.get(null) ?? [])
      : -manuellZugefuehrtCent

  const posten = [
    ...postenJeKostenart(
      datenbank,
      gezeigt,
      einheiten,
      (kostenart) => summeCent(nachweise.get(kostenart.id) ?? []),
      personenzeiten,
    ),
    ...zufuehrungsposten(
      datenbank,
      gezeigt,
      einheiten,
      nachEinheit,
      personenzeiten,
      zufuehrungCent,
      manuellZugefuehrtCent,
    ),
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
 * Der Betrag kommt fertig herein und trägt das Vorzeichen des Postens:
 * zugeführtes Geld ist für die Eigentümer ein Aufwand. Ohne manuellen
 * Jahresbetrag stammt er aus denselben historischen Umbuchungen, die der
 * Nachweis der Abrechnung aufführt.
 */
function zufuehrungsposten(
  datenbank: DatabaseSync,
  jahr: number,
  einheiten: readonly Einheit[],
  personenzahlen: ReadonlyMap<number, number | null>,
  personenzeiten: readonly PersonenzahlGewicht[],
  betragCent: number,
  manuellZugefuehrtCent: number | null,
): readonly Verteilungsposten[] {
  if (!fuehrtErhaltungsruecklage(datenbank)) return []

  const werte = gespeicherteErhaltungsruecklageVerteilung(datenbank, jahr)
  const posten = verteilePosten(
    { kostenart: null, bezeichnung: zufuehrungErhaltungsruecklage },
    werte.schluessel,
    betragCent,
    einheiten,
    gewichtsquellen(personenzahlen, werte.festeAnteile),
    werte.festeEurobetraege,
    werte.verbrauch,
    personenzeiten,
  )

  return [
    manuellZugefuehrtCent === null
      ? posten
      : {
          ...posten,
          herkunft: 'jahresbetrag',
          nettoZugefuehrtCent: manuellZugefuehrtCent,
        },
  ]
}
