import type { Bankkontozweck } from './bankkonten-begriffe.ts'

/** Die Herkunft eines Anfangsbestands, wenn er eingetragen ist. */
export type JahreskontostandHerkunft = 'kontoauszug' | 'vorjahresendstand'

/**
 * Was für ein Bankkonto aus Eröffnungsbestand und Jahresbewegungen berechnet wurde.
 *
 * Ein fehlender Betrag ist `null`, ein erfasster Nullbestand die Zahl `0`.
 * Neue Endbestände werden stets aus Anfangsbestand und Bewegungen berechnet.
 */
export type Jahreskontostand = {
  readonly jahr: number
  readonly bankkonto: {
    readonly id: number
    readonly bezeichnung: string
    readonly zweck: Bankkontozweck
  }
  readonly anfangsbestandCent: number | null
  readonly anfangsbestandHerkunft: JahreskontostandHerkunft | null
  readonly endbestandCent: number | null
  readonly endbestandHerkunft: 'berechnet' | null
  /** Jahresbewegungen nach Zahlungsjahr, mit der vereinbarten Ersatzregel für undatierte Buchungen. */
  readonly bewegungenCent: number
  /** Ohne bestätigten Anfangsbestand bleibt der berechnete Endbestand ausdrücklich offen. */
  readonly berechneterEndbestandCent: number | null
  readonly vorgeschlagenerAnfangsbestandCent: number | null
  readonly abweichungZumVorjahrCent: number | null
}

