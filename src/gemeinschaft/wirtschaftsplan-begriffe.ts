/**
 * Die Begriffe rund um den Wirtschaftsplan einer Periode. Teil der Aufteilung
 * von `begriffe.ts` nach Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Eigentuemer, Einheit } from './einheiten-begriffe.ts'
import type { Schluesseltyp, Verteilungsposten, Vollstaendigkeit } from './verteilung-begriffe.ts'

/**
 * Was für eine Kostenart in einer Wirtschaftsperiode geplant ist.
 *
 * Mit Vorzeichen: positive Beträge sind Ausgaben, negative Beträge Einnahmen,
 * die den Finanzierungsbedarf mindern.
 */
export type GeplanteKosten = {
  readonly kostenartId: number
  /** Ganzzahlig in Cent; das Vorzeichen trennt Ausgabe und Einnahme. */
  readonly betragCent: number
}

/** Die bisherige Monatsrate einer Einheit im Wirtschaftsplan. */
export type WirtschaftsplanEinheitswerteEingabe = {
  readonly einheitId: number
  /** Bisheriges Hausgeld je Monat, einschließlich Rücklagen. */
  readonly bisherigerVorschussMonatlichCent: number
}

/** Das Soll der Rücklage für die Planperiode. */
export type WirtschaftsplanPlanwerteEingabe = {
  /** Alte gespeicherte Monatsraten bleiben lesbar, werden nicht mehr neu erfasst. */
  readonly einheitswerte?: readonly WirtschaftsplanEinheitswerteEingabe[]
  readonly ruecklagenGesamtCent: number | null
  /** Automatisch übernommenes Soll des Vorjahres für den Planvergleich. */
  readonly ruecklagenVorjahrGesamtCent?: number | null
  /** Der Schlüssel, mit dem das Vorjahres-Soll auf die Einheiten verteilt wird. */
  readonly ruecklagenVorjahrSchluessel?: RuecklagenVorjahrSchluessel | null
}

/** Automatisch berechenbare Schlüssel für die Rücklagenverteilung im Vorjahr. */
export const ruecklagenVorjahrSchluesseltypen = [
  'wohnflaeche',
  'einheitenzahl',
  'personenzahl',
  'miteigentumsanteil',
] as const satisfies readonly Schluesseltyp[]

export type RuecklagenVorjahrSchluessel = (typeof ruecklagenVorjahrSchluesseltypen)[number]

/** Was eine Einheit nach dem Wirtschaftsplan in der Periode aufzubringen hat. */
export type Planvorschuss = {
  readonly einheit: Einheit
  /** Geplante Ausgaben abzüglich der geplanten Einnahmen. */
  readonly kostenCent: number
  /** Ihr geplanter Anteil an der Jahresrücklage, oder `null`, solange er offen ist. */
  readonly ruecklagenJahrCent: number | null
  /** Der eigene Anteil am Vorjahres-Soll der Rücklage, sofern es erfasst ist. */
  readonly ruecklagenVorjahrCent: number | null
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
  /** Tatsächliche Vorschüsse des Vorjahres, netto; null, wenn kein Vorjahr vorliegt. */
  readonly vorjahrGezahltCent: number | null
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
  /** Geplante Ausgaben abzüglich der Einnahmen. */
  readonly kostenCent: number
  /** Die Summe der positiven Planbeträge. */
  readonly ausgabenCent: number
  /** Die Summe der geplanten Einnahmen, als positiver Betrag. */
  readonly einnahmenCent: number
  /** Das Rücklagen-Soll der ausgewählten Wirtschaftsperiode. */
  readonly ruecklagenGesamtCent: number | null
  /** Das automatisch übernommene Rücklagen-Soll des Vorjahres. */
  readonly ruecklagenVorjahrGesamtCent: number | null
  readonly ruecklagenVorjahrSchluessel: RuecklagenVorjahrSchluessel | null
  readonly ruecklagenVorjahrVerteilungVollstaendig: boolean
  /** Die Schlüsselgewichte und Anteile der geplanten Jahresrücklage. */
  readonly ruecklagenposten: Verteilungsposten | null
  /** Der in Verteilung gewählte Schlüssel für die Rücklage. */
  readonly ruecklagenSchluessel: Schluesseltyp | null
  /** Ob die Jahressumme nach diesem Schlüssel vollständig zugeordnet ist. */
  readonly ruecklagenVerteilungVollstaendig: boolean
  /**
   * Was davon auf die Einheiten verteilt werden konnte. Weicht es von
   * `kostenCent` ab, blieb mindestens ein Posten ohne Gewicht —
   * und genau diese Abweichung ist die Nachricht.
   */
  readonly verteiltCent: number
  /** Je Einheit ein Vorschuss, in der Reihenfolge der Einheiten. */
  readonly jeEinheit: readonly Planvorschuss[]
  /** Ob Rücklagenverteilung und Vorjahresvergleich vollständig sind. */
  readonly vorschussplanungVollstaendig: boolean
  /**
   * Je Eigentümer der Plan gegen den Zahlungseingang — auch für den ohne
   * Einheit: eingegangenes Geld, dem kein Plan gegenübersteht, ist ein Fehler
   * in den Stammdaten und soll auffallen.
   */
  readonly jeEigentuemer: readonly Rueckstandszeile[]
  /** Gemeinsame fachliche Gründe, die die Ausgabe als PDF verhindern. */
  readonly vollstaendigkeit: Vollstaendigkeit
}
