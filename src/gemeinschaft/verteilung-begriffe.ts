/**
 * Die Begriffe rund um die Verteilung der Kosten einer Wirtschaftsperiode auf
 * die Einheiten. Teil der Aufteilung von `begriffe.ts` nach Themen;
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Einheit } from './einheiten-begriffe.ts'
import type { Kostenart } from './kostenarten-begriffe.ts'

/**
 * Wonach die Kosten einer Kostenart oder die Zuführung zur Erhaltungsrücklage auf die Einheiten
 * verteilt werden.
 *
 * Die berechneten Schlüssel nutzen eine Eigenschaft der Einheit.
 * Verbrauchsmengen werden je Kostenart, Periode und Einheit erfasst; feste
 * Eurobeträge werden unverändert übernommen. `festeAnteile` bleibt der alte,
 * proportionale Schlüssel für bestehende Daten.
 */
export type Schluesseltyp =
  | 'miteigentumsanteil'
  | 'wohnflaeche'
  | 'einheitenzahl'
  | 'personenzahl'
  | 'verbrauch'
  | 'festeEurobetraege'
  | 'festeAnteile'

/** Die frühere MEA-Vorbelegung, nur noch für migrierte Bestandsdaten. */
export const schluesselVorbelegung: Schluesseltyp = 'miteigentumsanteil'

export const schluesseltypen: readonly Schluesseltyp[] = [
  'wohnflaeche',
  'einheitenzahl',
  'personenzahl',
  'verbrauch',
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

/** Die direkt verbrauchte Menge einer Einheit; `null` ist noch nicht erfasst. */
export type Verbrauchsmenge = {
  readonly einheitId: number
  readonly menge: string | null
}

/** Der gemeinsame Maßstab einer Verbrauchsverteilung. */
export type Verbrauchsverteilung = {
  readonly masseinheit: string
  /** Eine gemeinsame Genauigkeit für alle Mengen, von null bis sechs Stellen. */
  readonly dezimalstellen: number
  readonly mengen: readonly Verbrauchsmenge[]
}

/** Eine unveränderliche Verbrauchsangabe, wie sie in Fassung und Leseschnittstelle reist. */
export type Verbrauchsangabe = {
  readonly masseinheit: string
  readonly dezimalstellen: number
  readonly menge: string | null
  /** Gesamtmenge aller Einheiten, als eingefrorener Nenner der Verteilung. */
  readonly gesamtmenge: string | null
}

/** Verbrauchsmaßstab eines Kostenpostens samt bekannter Gesamtmenge. */
export type Verbrauchsmasstab = {
  readonly masseinheit: string
  readonly dezimalstellen: number
  /** `null`, wenn mindestens eine Einheit noch keine Menge hat. */
  readonly gesamtmenge: string | null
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
  /** Nur bei `verbrauch`: eine gemeinsame Einheit, Genauigkeit und Mengen je Einheit. */
  readonly verbrauch?: Verbrauchsverteilung
}

/** Alter, je Wirtschaftsperiode erfasster Personenzahlwert aus Bestandsdaten. */
export type Personenzahl = {
  readonly einheitId: number
  readonly anzahl: number
}

/** Die größte Zahl, deren Personentage in jedem Kalenderjahr sicher bleiben. */
export const maximalePersonenzahl = Math.floor(Number.MAX_SAFE_INTEGER / 366)
export const personenzahlZuGrossMeldung =
  'Die Zahl ist zu groß, um Personentage zuverlässig zu berechnen.'

/** Eine Personenzahl, die ab einem einschließlich geltenden Tag fortgilt. */
export type PersonenzahlAenderung = Personenzahl & {
  readonly gueltigAb: string
}

/** Ein Abschnitt der Personenzahl innerhalb einer Wirtschaftsperiode. */
export type PersonenzahlZeitraum = {
  /** Auf die Wirtschaftsperiode begrenzter Abschnitt, beide Tage einschließlich. */
  readonly von: string
  readonly bis: string
  readonly tage: number
  /** `null`, wenn für diesen Teil der Periode keine Angabe gilt. */
  readonly anzahl: number | null
  readonly personentage: number | null
  /** Das ursprüngliche Gültigkeitsdatum, oder `null` für einen alten Jahreswert. */
  readonly gueltigAb: string | null
  readonly herkunft: 'zeitpunkt' | 'jahreswert' | 'fehlend'
}

/** Personentage je Einheit samt Zeiträumen, aus denen sie berechnet wurden. */
export type PersonenzahlGewicht = {
  readonly einheitId: number
  /** `null`, wenn mindestens ein Tag der Wirtschaftsperiode nicht belegt ist. */
  readonly personentage: number | null
  readonly fehlendeTage: number
  readonly zeitraeume: readonly PersonenzahlZeitraum[]
}

/** Was auf eine Einheit entfällt, und das Gewicht, aus dem es folgt. */
export type Verteilungsanteil = {
  readonly einheitId: number
  /** null bei festen Eurobeträgen, Verbrauch und einem noch nicht gewählten Schlüssel. */
  readonly gewicht: number | null
  /** Beträge bleiben numerisch; `betragErfasst` kennzeichnet eine leere Angabe. */
  readonly betragCent: number
  /** Unterscheidet ausdrücklich erfasste null Cent von einem fehlenden Betrag. */
  readonly betragErfasst: boolean
  /** Nur beim Schlüssel `verbrauch`; die Menge bleibt neben dem Geldbetrag nachvollziehbar. */
  readonly verbrauch?: Verbrauchsangabe | null
}

export type Vollstaendigkeitsgrund = {
  readonly code:
    | 'schluessel-fehlt'
    | 'feste-eurobetraege-fehlen'
    | 'vorzeichen-falsch'
    | 'verteilungsdifferenz'
    | 'keine-verteilungsgrundlage'
    | 'verbrauchsverteilung-fehlt'
    | 'verbrauchsmengen-fehlen'
    | 'keine-verbrauchsgrundlage'
    | 'personenzeiten-fehlen'
  readonly bezeichnung: string
  readonly fehlendeEinheiten?: readonly string[]
  readonly betragCent?: number
  readonly zugeordnetCent?: number
  readonly offenCent?: number
  readonly fehlendeTage?: number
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
 * Ob ein Aufstellungsposten die Zuführung zur Erhaltungsrücklage ist. Sie ist
 * der einzige Posten ohne Kostenart.
 */
export function istZufuehrungZurErhaltungsruecklage(
  posten: Pick<Posten, 'kostenart'>,
): boolean {
  return posten.kostenart === null
}

/**
 * Wie die Zuführung zur Erhaltungsrücklage in jeder Aufstellung heißt.
 *
 * Sie ist der eine Posten ohne Kostenart. Der Nettobetrag wird separat
 * erfasst; solange er fehlt, bleiben historische Perioden aus den Umbuchungen
 * abgeleitet. Aus der Rücklage bezahlte Kosten sind bereits aufgebracht und
 * werden deshalb nicht ein zweites Mal belastet.
 *
 * Ihr Umlageschlüssel wird ausdrücklich je Periode gewählt. Sie trägt dafür
 * eigene Eingabewerte, geht aber durch dieselbe Verteilung wie jede Kostenart.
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
   * Buchungen des Jahres auf sie, bei der Zuführung zur Erhaltungsrücklage der
   * separat erfasste Nettobetrag mit umgekehrtem Vorzeichen oder, solange
   * keiner erfasst ist, die aus historischen Umbuchungen abgeleitete Summe.
   */
  readonly betragCent: number
  /**
   * Ob der Schlüssel überhaupt ein Gewicht hergibt. Ist die Summe der Gewichte
   * null — etwa weil zu einer Verteilung nach Personenzahl noch keine Person
   * erfasst ist —, bleibt der Betrag unverteilt und steht sichtbar da, statt
   * stillschweigend in einer Aufstellung zu fehlen.
   */
  readonly verteilbar: boolean
  /** Nur bei Verbrauch, sonst fehlt dieses Feld. */
  readonly verbrauch?: Verbrauchsmasstab | null
}

export type Verteilungsposten = Gesamtposten & {
  /** Nur beim Rücklagenposten, wenn ein manueller Jahresbetrag den Altpfad ersetzt. */
  readonly herkunft?: 'jahresbetrag'
  /** Der manuell erfasste Nettobetrag in Bankrichtung; Rückübertragungen sind negativ. */
  readonly nettoZugefuehrtCent?: number
  /** Je Einheit ein Anteil, in der Reihenfolge der Einheiten. */
  readonly anteile: readonly Verteilungsanteil[]
  /** Summe der erfassten oder berechneten Beträge, ohne fehlende Angaben. */
  readonly zugeordnetCent: number
  /** Vorzeichenbehaftete Differenz zwischen Gesamtbetrag und Zuordnung. */
  readonly offenCent: number
  /** Die Zeiträume hinter dem Personentagegewicht, nur bei diesem Schlüssel. */
  readonly personenzeiten?: readonly PersonenzahlGewicht[]
}

export type Verteilungsuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Die Einheiten in stabiler Reihenfolge: sie ordnen jeden Posten. */
  readonly einheiten: readonly Einheit[]
  /** Alte, periodenbezogene Werte aus Bestandsdaten, unverändert lesbar. */
  readonly personenzahlen: readonly Personenzahl[]
  /** Personentage und ihre Zeiträume je Einheit, einschließlich offener Lücken. */
  readonly personenzeiten: readonly PersonenzahlGewicht[]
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
