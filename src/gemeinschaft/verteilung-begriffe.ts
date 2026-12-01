/**
 * Die Begriffe rund um die Verteilung der Kosten einer Wirtschaftsperiode auf
 * die Einheiten. Teil der Aufteilung von `begriffe.ts` nach Themen;
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Einheit } from './einheiten-begriffe.ts'
import type { Kostenart } from './kostenarten-begriffe.ts'

/**
 * Wonach die Kosten einer Kostenart auf die Einheiten verteilt werden.
 *
 * Die berechneten Schlüssel nutzen eine Eigenschaft der Einheit. Feste
 * Eurobeträge werden unverändert übernommen; `festeAnteile` bleibt der alte,
 * proportionale Schlüssel für bestehende Daten.
 */
export type Schluesseltyp =
  | 'miteigentumsanteil'
  | 'wohnflaeche'
  | 'einheitenzahl'
  | 'personenzahl'
  | 'festeEurobetraege'
  | 'festeAnteile'

/** Die frühere MEA-Vorbelegung, nur noch für migrierte Bestandsdaten. */
export const schluesselVorbelegung: Schluesseltyp = 'miteigentumsanteil'

export const schluesseltypen: readonly Schluesseltyp[] = [
  'wohnflaeche',
  'einheitenzahl',
  'personenzahl',
  'festeEurobetraege',
  'festeAnteile',
  'miteigentumsanteil',
]

/** Das Gewicht, mit dem eine Einheit an einer Verteilung teilnimmt. */
export type Einheitsgewicht = {
  readonly einheitId: number
  readonly gewicht: number
}

/** Ein fester Betrag, oder ein ausdrücklich noch offener Betrag, je Einheit. */
export type FesterEurobetrag = {
  readonly einheitId: number
  readonly betragCent: number | null
}

export type UmlageschluesselEingabe = {
  readonly typ: Schluesseltyp
  /**
   * Nur bei `festeAnteile`: das Gewicht je Einheit. Was hier steht, ersetzt die
   * bisherigen Anteile vollständig — eine nicht genannte Einheit hat das
   * Gewicht null. Bei jedem anderen Schlüssel wird die Angabe nicht gebraucht;
   * sie bleibt aber erhalten, damit ein Hin- und Herwechseln des Typs die
   * mühsam eingetragenen Anteile nicht verwirft.
   */
  readonly festeAnteile?: readonly Einheitsgewicht[]
  /**
   * Nur bei `festeEurobetraege`: der vorzeichenbehaftete Betrag je Einheit.
   * `null` oder eine nicht genannte Einheit bedeutet eine offene Angabe; null
   * Cent ist dagegen ein ausdrücklich erfasster Betrag. Die Werte werden nie
   * an die Gesamtkosten angepasst.
   */
  readonly festeEurobetraege?: readonly FesterEurobetrag[]
}

/** Wie viele Personen eine Einheit in einer Wirtschaftsperiode bewohnen. */
export type Personenzahl = {
  readonly einheitId: number
  readonly anzahl: number
}

/** Was auf eine Einheit entfällt, und das Gewicht, aus dem es folgt. */
export type Verteilungsanteil = {
  readonly einheitId: number
  /** null bei festen Eurobeträgen und einem noch nicht gewählten Schlüssel. */
  readonly gewicht: number | null
  /** Beträge bleiben numerisch; `betragErfasst` kennzeichnet eine leere Angabe. */
  readonly betragCent: number
  /** Unterscheidet ausdrücklich erfasste null Cent von einem fehlenden Betrag. */
  readonly betragErfasst: boolean
}

export type Vollstaendigkeitsgrund = {
  readonly code:
    | 'schluessel-fehlt'
    | 'feste-eurobetraege-fehlen'
    | 'vorzeichen-falsch'
    | 'verteilungsdifferenz'
    | 'keine-verteilungsgrundlage'
  readonly bezeichnung: string
  readonly fehlendeEinheiten?: readonly string[]
  readonly betragCent?: number
  readonly zugeordnetCent?: number
  readonly offenCent?: number
}

/** Gemeinsamer Vollständigkeitsstatus für Verteilung, Abrechnung und Plan. */
export type Vollstaendigkeit = {
  readonly vollstaendig: boolean
  readonly gruende: readonly Vollstaendigkeitsgrund[]
}

/**
 * Was in einer Aufstellung eine Zeile trägt.
 *
 * Fast immer ist das eine Kostenart. Die Zuführung zur Erhaltungsrücklage ist
 * die Ausnahme: sie ist keine Ausgabe der Gemeinschaft, sondern eine
 * Verschiebung ihres eigenen Geldes — und trotzdem ein Posten, den die
 * Eigentümer tragen. Sie hat deshalb keine Kostenart, sondern nur einen Namen.
 */
export type Posten = {
  /** Die Kostenart, oder `null` bei der Zuführung zur Erhaltungsrücklage. */
  readonly kostenart: Kostenart | null
  /** Wie der Posten in der Aufstellung heißt. */
  readonly bezeichnung: string
}

/**
 * Wie die Zuführung zur Erhaltungsrücklage in jeder Aufstellung heißt.
 *
 * Sie ist der eine Posten ohne Kostenart. Die Umbuchung, aus der sie entsteht,
 * geht wie jede andere nicht in die Verteilung ein — verteilt wird nicht die
 * Bewegung, sondern was sie den Eigentümern abverlangt: die Rücklage aufzufüllen
 * ist das Geld, das sie in diesem Jahr für künftige Erhaltung aufbringen. Ohne
 * diesen Posten stünde die Zuführung nirgends, und die Entnahme später
 * erschiene als Kosten, die niemand je bezahlt hat.
 *
 * Verteilt wird sie nach Miteigentumsanteil und nicht nach einem wählbaren
 * Schlüssel: sie hängt an keiner Kostenart, und der Umlageschlüssel wird je
 * Kostenart und Periode festgelegt.
 */
export const zufuehrungErhaltungsruecklage = 'Zuführung zur Erhaltungsrücklage'

/**
 * Ein Posten in der Aufstellung einer Periode: was auf ihn entfällt und wonach
 * es verteilt wird — ohne die Aufschlüsselung auf die Einheiten.
 *
 * Die Gesamtaufstellung der Jahresabrechnung besteht aus diesen Posten; wer
 * zusätzlich wissen will, was auf jede Einheit entfällt, liest einen
 * `Verteilungsposten`.
 */
export type Gesamtposten = Posten & {
  /** `null` heißt: Für eine neue Verteilung wurde noch kein Schlüssel gewählt. */
  readonly schluessel: Schluesseltyp | null
  /**
   * Was verteilt wird: bei einer Kostenart die Summe der umlagerelevanten
   * Buchungen des Jahres auf sie, bei der Zuführung zur Erhaltungsrücklage das,
   * was die Periode netto in die Rücklage gebracht hat. Vorzeichenbehaftet wie
   * die Buchungen selbst — Kosten sind negativ.
   */
  readonly betragCent: number
  /**
   * Ob der Schlüssel überhaupt ein Gewicht hergibt. Ist die Summe der Gewichte
   * null — etwa weil zu einer Verteilung nach Personenzahl noch keine Person
   * erfasst ist —, bleibt der Betrag unverteilt und steht sichtbar da, statt
   * stillschweigend in einer Aufstellung zu fehlen.
   */
  readonly verteilbar: boolean
}

export type Verteilungsposten = Gesamtposten & {
  /** Je Einheit ein Anteil, in der Reihenfolge der Einheiten. */
  readonly anteile: readonly Verteilungsanteil[]
  /** Summe der erfassten oder berechneten Beträge, ohne fehlende Angaben. */
  readonly zugeordnetCent: number
  /** Vorzeichenbehaftete Differenz zwischen Gesamtbetrag und Zuordnung. */
  readonly offenCent: number
}

export type Verteilungsuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Die Einheiten in stabiler Reihenfolge: sie ordnen jeden Posten. */
  readonly einheiten: readonly Einheit[]
  /** Die erfassten Personenzahlen der Periode; eine fehlende Einheit steht auf null. */
  readonly personenzahlen: readonly Personenzahl[]
  /**
   * Jede Kostenart als ein Posten — auch die, auf die nichts gebucht ist —,
   * und danach die Zuführung zur Erhaltungsrücklage, sobald ein Rücklagenkonto
   * geführt wird.
   */
  readonly posten: readonly Verteilungsposten[]
  readonly summeCent: number
  /** Was davon auf die Einheiten verteilt wurde; weicht es von `summeCent` ab, bleibt ein Posten unverteilt. */
  readonly verteiltCent: number
  /** Gründe, die Abschluss oder Plan-PDF verhindern. */
  readonly vollstaendigkeit: Vollstaendigkeit
  /**
   * Ob die Periode abgeschlossen ist. Ihre Gewichte — Umlageschlüssel,
   * Personenzahlen, feste Anteile — sind dann mit der Fassung eingefroren.
   */
  readonly abgeschlossen: boolean
}
