/**
 * Die Begriffe rund um Vorschüsse der Eigentümer. Teil der Aufteilung von
 * `begriffe.ts` nach Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Bankkonto } from './bankkonten-begriffe.ts'
import type { Eigentuemer } from './einheiten-begriffe.ts'

export type VorschussEingabe = {
  /**
   * Das Jahr, für das die Zahlung bestimmt ist. Es entscheidet, in welche
   * Wirtschaftsperiode der Vorschuss zählt und kann vom Jahr des Zahlungstags
   * abweichen.
   */
  readonly zuordnungsjahr: number
  /**
   * Der bekannte tatsächliche Tag des Zahlungseingangs als `JJJJ-MM-TT`.
   * `null`, wenn der Tag nicht bekannt ist; aus dem Zuordnungsjahr wird keiner
   * abgeleitet.
   */
  readonly datum: string | null
  /**
   * Der Monat, dem die Zahlung innerhalb des Zuordnungsjahrs gilt. Er ist
   * unabhängig vom tatsächlichen Zahlungstag und bei älteren oder einzeln
   * erfassten Zahlungen optional.
   */
  readonly zuordnungsmonat?: number | null
  /**
   * Ganzzahlig in Cent, mit Vorzeichen: positiv fließt der Gemeinschaft zu.
   * Ein negativer Betrag ist eine **Erstattung** — die Rückzahlung eines
   * Guthabens an den Eigentümer, derselbe Vorgang in der Gegenrichtung.
   */
  readonly betragCent: number
  /**
   * Gezahlt wird vom Eigentümer und nicht von der Einheit: wem mehrere
   * Einheiten gehören, überweist einen Betrag.
   */
  readonly eigentuemerId: number
  /**
   * Das Bankkonto, auf dem die Zahlung einging — Pflichtangabe. Der Vorschuss
   * ist eine Geldbewegung und zählt auf dessen Stand (ADR-0011); ohne Konto
   * wäre er wieder eine Behauptung neben dem Vermögen statt in ihm.
   *
   * Eine Kostenart und ein Umlage-Merkmal trägt er trotzdem nicht: er ist kein
   * Aufwand und kann deshalb nie in die Kostenverteilung geraten.
   */
  readonly bankkontoId: number
}

export type Vorschuss = VorschussEingabe & {
  readonly id: number
  readonly zuordnungsmonat: number | null
}

/** Die ausdrücklich bestätigten Monatszahlungen einer Sammelerfassung. */
export type VorschussStapelEingabe = {
  /** Die verwaltende Person bestätigt, dass die enthaltenen Zahlungen eingegangen sind. */
  readonly bestaetigt: boolean
  /** Bleibt für einen wiederholten HTTP-Aufruf desselben Stapels unverändert. */
  readonly idempotenzschluessel: string
  readonly zuordnungsjahr: number
  readonly eigentuemerId: number
  readonly bankkontoId: number
  readonly zahlungen: readonly {
    readonly zuordnungsmonat: number
    readonly betragCent: number
  }[]
}

/** Was ein Eigentümer in der gezeigten Periode gezahlt hat. */
export type Vorschusszeile = {
  readonly eigentuemer: Eigentuemer
  /** Die einzelnen Zahlungen; bekannte Zahlungstage zuerst, darin nach Erfassung geordnet. */
  readonly vorschuesse: readonly Vorschuss[]
  readonly summeCent: number
}

export type Vorschussuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /**
   * Jeder Eigentümer eine Zeile — auch der, von dem nichts eingegangen ist. Wer
   * nichts gezahlt hat, ist die Nachricht und darf nicht aus der Aufstellung
   * verschwinden, nur weil zu ihm keine Zahlung erfasst ist.
   */
  readonly jeEigentuemer: readonly Vorschusszeile[]
  /**
   * Die Bankkonten, auf denen ein Vorschuss eingehen kann — mitsamt ihrem
   * heutigen Stand, weil die Auskunft sie ohnehin liest. Sie stehen hier, damit
   * die Oberfläche die Pflichtangabe zur Auswahl stellen kann, ohne eine zweite
   * Auskunft dafür zu holen.
   */
  readonly bankkonten: readonly Bankkonto[]
  /** Was in der Periode insgesamt eingegangen ist. */
  readonly summeCent: number
}
