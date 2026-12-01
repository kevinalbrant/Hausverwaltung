import type { Bankkontozweck } from './bankkonten-begriffe.ts'

/** Die Herkunft eines Anfangsbestands, wenn er eingetragen ist. */
export type JahreskontostandHerkunft = 'kontoauszug' | 'vorjahresendstand'

/** Die beiden Bestände eines Bankkontos in einer Wirtschaftsperiode. */
export type JahreskontostandEingabe = {
  readonly anfangsbestandCent: number | null
  readonly anfangsbestandHerkunft: JahreskontostandHerkunft | null
  readonly endbestandCent: number | null
}

/** Die Eingabe eines Bankkontos beim gemeinsamen Speichern der Jahresbestände. */
export type JahreskontostandSpeicherung = JahreskontostandEingabe & {
  readonly bankkontoId: number
}

/**
 * Was für ein Bankkonto aus einer Wirtschaftsperiode erfasst wurde.
 *
 * Ein fehlender Betrag ist `null`, ein erfasster Nullbestand die Zahl `0`.
 * Der Vorschlag und die Abweichung vergleichen ausschließlich ausdrücklich
 * erfasste Endbestände — historische Summen aus Geldbewegungen sind dafür
 * keine bestätigte Quelle.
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
  readonly endbestandHerkunft: 'kontoauszug' | null
  readonly vorgeschlagenerAnfangsbestandCent: number | null
  readonly abweichungZumVorjahrCent: number | null
}

