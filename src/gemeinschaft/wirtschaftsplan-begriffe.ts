/**
 * Die Begriffe rund um den Wirtschaftsplan einer Periode. Teil der Aufteilung
 * von `begriffe.ts` nach Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Eigentuemer, Einheit } from './einheiten-begriffe.ts'
import type { Verteilungsposten, Vollstaendigkeit } from './verteilung-begriffe.ts'

/**
 * Was für eine Kostenart in einer Wirtschaftsperiode geplant ist.
 *
 * Ohne Vorzeichen, anders als der Betrag einer Buchung: der Plan sagt nicht,
 * wohin Geld fließt, sondern was die Eigentümer aufzubringen haben. Der
 * Vorschuss, der daraus folgt, trägt damit dieselbe Richtung wie der erfasste
 * Zahlungseingang — und beide nebeneinanderzulegen ist der Zweck des Plans.
 */
export type GeplanteKosten = {
  readonly kostenartId: number
  /** Ganzzahlig in Cent und nicht negativ. */
  readonly betragCent: number
}

/** Die bisherigen und geplanten Monatswerte einer Einheit im Wirtschaftsplan. */
export type WirtschaftsplanEinheitswerteEingabe = {
  readonly einheitId: number
  /** Bisheriges Hausgeld je Monat, einschließlich Rücklagen. */
  readonly bisherigerVorschussMonatlichCent: number
  /** Geplante Rücklagen je Monat. */
  readonly ruecklagenMonatlichCent: number
}

/** Was eine Einheit nach dem Wirtschaftsplan in der Periode aufzubringen hat. */
export type Planvorschuss = {
  readonly einheit: Einheit
  /** Die Summe ihrer Anteile an allen geplanten Kosten. */
  readonly kostenCent: number
  /** Ihre geplante Rücklage je Monat, oder `null`, solange sie noch fehlt. */
  readonly ruecklagenMonatlichCent: number | null
  /** Ihr bisheriges Hausgeld je Monat, oder `null`, solange es noch fehlt. */
  readonly bisherigerVorschussMonatlichCent: number | null
  /** Kostenanteil und zwölf Rücklagenmonate; ohne Rücklagenangabe zunächst nur der Kostenanteil. */
  readonly vorschussCent: number
}

/**
 * Der Plan gegen die Wirklichkeit, je Eigentümer.
 *
 * Es entsteht dabei keine Sollstellung als Buchung (ADR-0001): der Rückstand
 * ist nichts Erfasstes, sondern die Differenz zwischen dem geplanten Vorschuss
 * und dem, was tatsächlich eingegangen ist.
 */
export type Rueckstandszeile = {
  readonly eigentuemer: Eigentuemer
  /**
   * Ob ihm zum Ende der gezeigten Periode überhaupt eine Einheit gehört —
   * unabhängig davon, was sein geplanter Vorschuss beträgt. Ein geplanter
   * Vorschuss von 0 Cent kann auch heißen, dass der Wirtschaftsplan der
   * Periode noch nicht befüllt wurde.
   */
  readonly hatEinheit: boolean
  /** Was seine Einheiten nach dem Plan zusammen aufzubringen haben. */
  readonly geplantCent: number
  /**
   * Was er in der Periode tatsächlich gezahlt hat — nur die Zuflüsse. Eine
   * **Erstattung** bleibt außen vor: wer sein Guthaben zurückbekommt und danach
   * voll zahlt, hat nichts versäumt. Die Vorschussübersicht und der
   * Zahlungssaldo zählen dagegen beide Richtungen.
   */
  readonly gezahltCent: number
  /**
   * Gezahlt minus geplant: negativ ist ein Rückstand, positiv eine
   * Vorauszahlung. Nicht umgekehrt, damit die Zahl dasselbe Vorzeichen trägt
   * wie der Zahlungssaldo: negativ heißt, dass die erfassten Zahlungen die
   * Kosten nicht decken.
   */
  readonly differenzCent: number
}

/**
 * Die Vorausschau auf eine Wirtschaftsperiode: die geplanten Kosten, die daraus
 * folgenden Vorschüsse je Einheit und was davon bisher eingegangen ist.
 *
 * Alles in einer Auskunft, weil die Fragen, um derentwillen sie gelesen wird —
 * „was ist zu planen?" und „wer ist im Rückstand?" —, dieselben Zahlen
 * benutzen: der Rückstand ist ohne den geplanten Vorschuss keine Aussage, und
 * der geplante Vorschuss folgt aus den geplanten Kosten.
 *
 * Ohne Jahresangabe die jüngste Periode; ohne jede Periode eine leere Auskunft,
 * die die Oberfläche anzeigen kann, statt eine Fehlermeldung zu brauchen.
 */
export type Wirtschaftsplan = {
  /** Die geplante Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Die Einheiten in stabiler Reihenfolge: sie ordnen jeden Posten. */
  readonly einheiten: readonly Einheit[]
  /**
   * Jede Kostenart als ein Posten — auch die, für die nichts geplant ist —,
   * mit dem Umlageschlüssel derselben Periode und den Anteilen je Einheit.
   *
   * Die Zuführung zur Erhaltungsrücklage steht nicht darunter: sie folgt aus
   * den Umbuchungen eines abgelaufenen Jahres und ist nichts, was sich je
   * Kostenart planen ließe.
   */
  readonly posten: readonly Verteilungsposten[]
  /** Die Summe der geplanten Kosten. */
  readonly kostenCent: number
  /**
   * Was davon auf die Einheiten verteilt werden konnte. Weicht es von
   * `kostenCent` ab, blieb mindestens ein Posten ohne Gewicht — und genau diese
   * Abweichung ist die Nachricht.
   */
  readonly verteiltCent: number
  /** Je Einheit ein Vorschuss, in der Reihenfolge der Einheiten. */
  readonly jeEinheit: readonly Planvorschuss[]
  /** Ob Rücklage und bisheriger Monatsvorschuss je Einheit erfasst sind. */
  readonly vorschussplanungVollstaendig: boolean
  /**
   * Je Eigentümer der Plan gegen den Zahlungseingang — auch für den ohne
   * Einheit: eingegangenes Geld, dem kein Plan gegenübersteht, ist ein Fehler
   * in den Stammdaten und soll auffallen.
   */
  readonly jeEigentuemer: readonly Rueckstandszeile[]
  /** Gemeinsame fachliche Gründe, die die Ausgabe als PDF verhindern. */
  readonly vollstaendigkeit: Vollstaendigkeit
  /**
   * Ob die Periode abgeschlossen ist. Dann ist der Plan nur noch lesbar — wie
   * alles andere, was diese Periode betrifft.
   */
  readonly abgeschlossen: boolean
}
