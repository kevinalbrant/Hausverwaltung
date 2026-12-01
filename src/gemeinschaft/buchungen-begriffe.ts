/**
 * Die Begriffe rund um Buchungen und Umbuchungen. Teil der Aufteilung von
 * `begriffe.ts` nach Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Bankkonto } from './bankkonten-begriffe.ts'
import type { Kostenart } from './kostenarten-begriffe.ts'

export type BuchungEingabe = {
  /** Das Jahr, zu dem die Kosten gehören, unabhängig vom Zahlungstag. */
  readonly jahr: number
  /** Der bekannte Tag des Zu- oder Abflusses als `JJJJ-MM-TT`; darf fehlen. */
  readonly datum?: string | null
  /** Ganzzahlig in Cent, Zufluss positiv und Abfluss negativ. */
  readonly betragCent: number
  readonly bankkontoId: number
  readonly kostenartId: number
  /** Wofür — in den Worten der verwaltenden Person; darf fehlen. */
  readonly text?: string
  /**
   * Ob die Buchung in die Verteilung auf die Einheiten eingeht.
   *
   * Fehlt die Angabe, heißt das beim Erfassen „nimm die Vorbelegung des
   * Kontozwecks" und beim Ändern „lass den gespeicherten Wert stehen". Nie
   * heißt es `false`: eine aus der Rücklage bezahlte Dachsanierung, die
   * ausnahmsweise doch umzulegen ist, bleibt es auch nach einer Korrektur.
   */
  readonly umlagerelevant?: boolean
}

export type Buchung = {
  readonly id: number
  readonly jahr: number
  readonly datum: string | null
  readonly betragCent: number
  readonly bankkonto: Bankkonto
  readonly kostenart: Kostenart
  readonly text: string
  readonly umlagerelevant: boolean
}

/**
 * Eine Verschiebung zwischen zwei eigenen Bankkonten — ein Vorgang und nicht
 * zwei Buchungen. Ab- und Zufluss sind dieselbe Bewegung; getrennt erfasst
 * könnten sie getrennt falsch werden, und das Vermögen der Gemeinschaft sähe
 * größer oder kleiner aus, als es ist.
 *
 * Sie trägt weder Kostenart noch Umlage-Merkmal: bei einer Umbuchung entsteht
 * kein Aufwand, das Geld liegt danach nur woanders. Damit kann sie gar nicht
 * erst in die Verteilung auf die Einheiten geraten — die Zusicherung steht im
 * Modell und hängt nicht an einer Bedingung in einer Abfrage.
 *
 * Was die Zuführung zur Erhaltungsrücklage davon unberührt trotzdem zu einem
 * Posten der Abrechnung macht, steht bei `zufuehrungErhaltungsruecklage`.
 */
export type UmbuchungEingabe = {
  /** Der Tag der Verschiebung als `JJJJ-MM-TT`. */
  readonly datum: string
  /**
   * Ganzzahlig in Cent und größer als null. Die Richtung sagen die beiden
   * Konten; ein Vorzeichen wäre eine zweite Art, dasselbe zu sagen, und zwei
   * Arten widersprechen sich irgendwann.
   */
  readonly betragCent: number
  readonly vonBankkontoId: number
  readonly nachBankkontoId: number
  /** Wofür — in den Worten der verwaltenden Person. */
  readonly text: string
}

export type Umbuchung = {
  readonly id: number
  readonly datum: string
  readonly betragCent: number
  readonly von: Bankkonto
  readonly nach: Bankkonto
  readonly text: string
}

/**
 * Wonach die Buchungen eingegrenzt werden. Jede Angabe ist auslassbar; was
 * fehlt, grenzt nicht ein.
 */
export type Buchungsfilter = {
  /** Das fachliche Zuordnungsjahr. */
  readonly jahr?: number
  /** Frühester Tag, einschließlich. */
  readonly von?: string
  /** Spätester Tag, einschließlich. */
  readonly bis?: string
  readonly kostenartId?: number
  readonly bankkontoId?: number
}

export type Buchungsuebersicht = {
  /** Die Buchungen des Filters, nach Zuordnungsjahr, Zahlungstag und Erfassung geordnet. */
  readonly buchungen: readonly Buchung[]
  /**
   * Alle Bankkonten mit ihrem Stand — vom Filter unberührt, denn der Stand
   * gehört dem Konto und nicht der Anzeige. Sie gehören in dieselbe Auskunft
   * wie die Buchungen: wer filtern oder erfassen will, braucht die Auswahl.
   */
  readonly bankkonten: readonly Bankkonto[]
  /** Alle Kostenarten, aus demselben Grund. */
  readonly kostenarten: readonly Kostenart[]
  /**
   * Die Umbuchungen des Filters, nach Datum und darin nach Erfassung geordnet.
   * Sie stehen neben den Buchungen und nicht unter ihnen: wer die Konten
   * durchsieht, will jede Bewegung sehen, aber eine Umbuchung ist keine
   * Buchung — sie hat keine Kostenart und geht in keine Verteilung ein.
   */
  readonly umbuchungen: readonly Umbuchung[]
  /**
   * Summe der aufgeführten Buchungen in Cent. Was der Filter zeigt, zählt er
   * auch — sonst müsste die Anzeige nachrechnen, um zu sagen, was auf eine
   * Kostenart entfallen ist.
   *
   * Ohne die Umbuchungen: sie verschieben Geld, statt es zu bringen oder zu
   * kosten, und mitgezählt machten sie diese Summe zu einer Zahl, die nichts
   * mehr bedeutet.
   */
  readonly summeCent: number
}

/**
 * Der Eintrag, auf den ein Datensatz verweist.
 *
 * Kein `Eingabefehler`: die Fremdschlüssel der Datenbank schließen diesen Fall
 * aus. Trifft er trotzdem ein, ist der Bestand beschädigt, und das soll laut
 * abbrechen, statt als leere Zelle in einer Aufstellung zu enden.
 */
export function verwiesen<T>(eintraege: ReadonlyMap<number, T>, id: number, was: string): T {
  const eintrag = eintraege.get(id)
  if (eintrag === undefined) {
    throw new Error(`${was} ${id} fehlt, obwohl ein Datensatz darauf verweist`)
  }
  return eintrag
}
