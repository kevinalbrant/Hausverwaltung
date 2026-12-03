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
 * Was einer Einheit in einer abgeschlossenen Periode an einer Kostenart
 * zugefallen ist.
 *
 * Die Kostenart steht vollständig dabei, weil ihre **Umlagefähigkeit** die
 * Auskunft ist, um derentwillen der Anteil gelesen wird: die Vermietung
 * entscheidet daran, was sie an einen Mieter weiterreicht. Sie kommt aus der
 * Fassung und damit aus dem Stand, der beim Abschluss galt — eine später
 * umgestellte Umlagefähigkeit ändert eine bereits herausgegebene
 * Betriebskostenabrechnung nicht.
 */
export type Einheitskostenanteil = {
  readonly kostenart: Kostenart
  /**
   * Wonach die Gemeinschaft diese Kostenart auf die Einheiten verteilt hat.
   *
   * Er reist mit, weil die Betriebskostenabrechnung ihn ausweisen muss: er ist
   * der Maßstab, nach dem der Einheitsbetrag zustande kam, und ohne ihn stünde
   * dort eine Zahl ohne Herkunft. Aus der Fassung und damit in dem Stand, der
   * beim Abschluss galt — wie die Umlagefähigkeit daneben.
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
   * derselben Fassung. Alte Fassungen ohne Nachweis bleiben ausdrücklich ohne
   * Schlüsselwerte; dafür wird nichts aus dem heutigen Bestand ergänzt.
   */
  readonly verteilungsgrundlage: Gemeinschaftsverteilungsgrundlage
  /** Die eingefrorene Menge dieser Einheit samt Gesamtverbrauch und Maßeinheit. */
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
 * Die Kostenanteile aller Einheiten einer abgeschlossenen Periode samt der je
 * Posten eingefrorenen Hausgrundlage und Schlüsselwerte — das, was für die
 * nachvollziehbare Weiterverteilung über die Grenze zur Vermietung fließt
 * (ADR-0002).
 */
export type Kostenanteile = {
  readonly jahr: number
  /**
   * Die Fassung, aus der die Zahlen stammen. Sie reist mit, weil jedes daraus
   * erzeugte Dokument sie sichtbar trägt: wer eine Betriebskostenabrechnung in
   * der Hand hält, soll erkennen, auf welchem Stand der Jahresabrechnung sie
   * beruht.
   */
  readonly fassung: number
  /** Je Einheit eine Zeile, in der Reihenfolge der Fassung. */
  readonly jeEinheit: readonly Einheitskostenanteile[]
}
