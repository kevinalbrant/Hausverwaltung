/**
 * Die Begriffe für das, was über die Grenze zur Vermietung fließt (ADR-0002).
 * Teil der Aufteilung von `begriffe.ts` nach Themen; Erläuterung der Begriffe:
 * `CONTEXT.md`.
 */

import type { Kostenart } from './kostenarten-begriffe.ts'
import type { Schluesseltyp, Verbrauchsangabe } from './verteilung-begriffe.ts'

/** Die eingefrorene Hausgrundlage und der tatsächlich verwendete Schlüsselwert. */
export type Gemeinschaftsverteilungsgrundlage = {
  readonly ausgangsbetragCent: number
  readonly gewicht: number | null
  readonly gesamtgewicht: number | null
  readonly personentage: boolean
  readonly nachweisUeberliefert: boolean
}

/**
 * Was einer Einheit in einer Wirtschaftsperiode an einer Kostenart
 * zugefallen ist.
 *
 * Die Kostenart steht vollständig dabei, weil ihre **Umlagefähigkeit** die
 * Auskunft ist, um derentwillen der Anteil gelesen wird: die Vermietung
 * entscheidet daran, was sie an einen Mieter weiterreicht. Sie kommt aus der
 * aktuelle Umlagefähigkeit; eine spätere Änderung wirkt sich auch auf
 * rückwirkend berechnete Betriebskostenabrechnungen aus.
 */
export type Einheitskostenanteil = {
  readonly kostenart: Kostenart
  /**
   * Wonach die Gemeinschaft diese Kostenart auf die Einheiten verteilt hat.
   *
   * Er reist mit, weil die Betriebskostenabrechnung ihn ausweisen muss: er ist
   * der Maßstab, nach dem der Einheitsbetrag zustande kam, und ohne ihn stünde
   * dort eine Zahl ohne Herkunft. Aus der aktuellen Berechnung — wie die
   * Umlagefähigkeit daneben.
   */
  readonly schluessel: Schluesseltyp
  /**
   * Der Anteil dieser Einheit, vorzeichenbehaftet wie in der Einzelabrechnung:
   * Kosten sind negativ. Dieselbe Zahl, die dort steht — und nicht eine zweite
   * Rechnung, die von ihr abweichen könnte.
   */
  readonly betragCent: number
  /**
   * Die Hausgrundlage und der tatsächlich verwendete Schlüsselwert aus
   * derselben aktuellen Berechnung. Archivstände ohne Nachweis bleiben
   * ausdrücklich ohne Schlüsselwerte.
   */
  readonly verteilungsgrundlage: Gemeinschaftsverteilungsgrundlage
/** Die aktuelle Menge dieser Einheit samt Gesamtverbrauch und Maßeinheit. */
  readonly verbrauch?: Verbrauchsangabe
}

/** Was einer Einheit über alle Kostenarten hinweg zugefallen ist. */
export type Einheitskostenanteile = {
  readonly einheitId: number
  /**
   * Je Kostenart ein Anteil, in der Reihenfolge der Gesamtaufstellung. Die
   * Zuführung zur Erhaltungsrücklage steht nicht darunter: sie hat keine
   * Kostenart und damit keine Umlagefähigkeit — sie ist Vermögensbildung der
   * Gemeinschaft und geht keinen Mieter etwas an.
   */
  readonly anteile: readonly Einheitskostenanteil[]
}

/**
 * Die Kostenanteile aller Einheiten einer Periode samt der je Posten
 * verwendeten Hausgrundlage und Schlüsselwerte — das, was für die
 * nachvollziehbare Weiterverteilung über die Grenze zur Vermietung fließt
 * (ADR-0002).
 */
export type Kostenanteile = {
  readonly jahr: number
  /** Je Einheit eine Zeile, in der Reihenfolge der aktuellen Verteilung. */
  readonly jeEinheit: readonly Einheitskostenanteile[]
}
