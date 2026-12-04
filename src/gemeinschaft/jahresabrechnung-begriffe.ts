/**
 * Die Begriffe rund um die Jahresabrechnung: Nachweis, Einzelabrechnung und die
 * Fassungshistorie einer Periode. Teil der Aufteilung von `begriffe.ts` nach
 * Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Einheit } from './einheiten-begriffe.ts'
import type { Bankkonto } from './bankkonten-begriffe.ts'
import type { Jahreskontostand } from './jahreskontostaende-begriffe.ts'
import type {
  Einheitsgewicht,
  Gesamtposten,
  Posten,
  PersonenzahlGewicht,
  Verbrauchsangabe,
  Vollstaendigkeit,
} from './verteilung-begriffe.ts'

/** Was an einem Posten der Gesamtaufstellung auf eine Einheit entfällt. */
export type Einzelanteil = Posten & {
  readonly betragCent: number
  /** Nur bei einem Entwurf false, solange der feste Eurobetrag noch fehlt. */
  readonly betragErfasst?: boolean
  /** Die im Abschluss verwendete Menge dieser Einheit, falls nach Verbrauch verteilt wurde. */
  readonly verbrauch?: Verbrauchsangabe | null
}

/**
 * Eine Geldbewegung, die zum Betrag eines Postens beigetragen hat — bei einer
 * Kostenart eine **Buchung**, bei der Zuführung zur Erhaltungsrücklage eine
 * **Umbuchung**. Der gemeinsame Oberbegriff steht im Namen, weil die beiden
 * eben nicht dasselbe sind: eine Umbuchung ist keine Buchung.
 *
 * Flach und nicht als `Buchung`: eine Buchung trägt ihr Bankkonto mitsamt
 * dessen heutigem Stand, und ein in eine Fassung eingefrorener Kontostand wäre
 * eine Zahl, die alt wird, ohne dass es ihr jemand ansieht. Aufgeschrieben wird
 * deshalb, was die Frage beantwortet, um derentwillen der Nachweis gelesen
 * wird: wann, wofür, von welchem Konto und wie viel.
 */
export type Nachweisbewegung = {
  readonly datum: string | null
  /**
   * Ganzzahlig in Cent und mit dem Vorzeichen, mit dem die Zeile in den Posten
   * eingeht — Kosten sind negativ. Bei der Zuführung ist das nicht das
   * Vorzeichen der Umbuchung, die keines hat: was in die Rücklage geht, ist für
   * die Eigentümer ein Aufwand, was zurückgeholt wird, mindert ihn.
   */
  readonly betragCent: number
  /** Wofür — in den Worten der verwaltenden Person. */
  readonly text: string
  /**
   * Das Bankkonto in Worten und nicht als Kennung: der Nachweis wird gelesen
   * und nicht weiterverfolgt. Bei der Zuführung ist es das Rücklagenkonto — von
   * welchem Konto das Geld kam, sagt der Text, und die Richtung das Vorzeichen.
   */
  readonly bankkonto: string
}

/**
 * Woraus ein Betrag der Gesamtaufstellung entstanden ist und wonach er verteilt
 * wurde.
 *
 * Er wird mit der Fassung eingefroren und nicht bei jeder Rückfrage neu
 * gesammelt (ADR-0009): eine wieder geöffnete und erneut abgeschlossene Periode
 * hat andere Buchungen, und eine ältere Fassung, die mit ihnen erklärt würde,
 * erklärte nicht ihre eigenen Zahlen.
 */
export type Postennachweis = {
  /** Beim Rücklagenposten: der Betrag stammt aus einer manuellen Jahreserfassung. */
  readonly herkunft?: 'jahresbetrag'
  /** Eingefrorener Nettobetrag in Bankrichtung; nur bei manueller Jahreserfassung. */
  readonly nettoZugefuehrtCent?: number
  /**
   * Die Bewegungen, die den Betrag ergeben, nach Datum geordnet. Bei einer
   * historischen Umbuchungsableitung und bei Kostenarten ist ihre Summe der
   * Betrag des Postens. Ein manuell erfasster Jahresbetrag hat stattdessen eine
   * eigene Herkunft und keine zusätzlichen Umbuchungszeilen.
   *
   * Nur, was in den Betrag eingegangen ist: eine nicht umlagerelevante Buchung
   * hat zu ihm nichts beigetragen und stünde hier als Zahl, die nicht aufgeht.
   * Sichtbar wird sie in der Vermögensübersicht.
   */
  readonly bewegungen: readonly Nachweisbewegung[]
  /**
   * Je Einheit ihr Gewicht im Umlageschlüssel dieses Postens, in der
   * Reihenfolge der Einheiten. Bei Personenzahl ist es die Summe der
   * eingefrorenen Personentage; die zugrunde liegenden Zeiträume stehen
   * daneben. Feste Eurobeträge und Verbrauchsmengen stehen nicht hier: Erstere
   * sind kein Gewicht, letztere reisen mit Maßeinheit und Gesamtverbrauch am
   * Posten und an jedem Einzelanteil.
   */
  readonly gewichte: readonly Einheitsgewicht[]
  /** Die Berechnung der Personentage, eingefroren mit einer Verteilung nach Personen. */
  readonly personenzeiten?: readonly PersonenzahlGewicht[]
}

/**
 * Ein Posten der Gesamtaufstellung samt dem Weg zu dem, woraus er entstanden
 * ist.
 *
 * `nachweis` ist `null` bei einer Fassung, die abgeschlossen wurde, bevor die
 * Nachweise mitgeschrieben wurden. Sie bleibt lesbar, und ihre Zahlen sind
 * unberührt — nur der Weg zu ihren Buchungen fehlt. Ihn aus dem heutigen
 * Bestand nachzureichen hieße, eine alte Fassung mit fremden Zahlen zu
 * erklären.
 */
export type Abrechnungsposten = Gesamtposten & {
  readonly nachweis: Postennachweis | null
}

/**
 * Was eine Einheit die Periode gekostet hat, was für sie gezahlt wurde und was
 * daraus folgt.
 */
export type Einzelabrechnung = {
  readonly einheit: Einheit
  /** Je Kostenart ein Anteil, in der Reihenfolge der Gesamtaufstellung. */
  readonly anteile: readonly Einzelanteil[]
  /** Die Summe der Anteile — vorzeichenbehaftet, Kosten sind negativ. */
  readonly kostenCent: number
  /**
   * Was der Eigentümer dieser Einheit für sie gezahlt hat.
   *
   * Ein Vorschuss hängt am Eigentümer und nicht an der Einheit — wem mehrere
   * gehören, überweist einen Betrag. Er wird deshalb auf seine Einheiten
   * aufgeteilt, im Verhältnis der Kosten, die auf sie entfallen sind.
   */
  readonly vorschuesseCent: number
  /**
   * Was von den tatsächlich geleisteten Vorschüssen nach Verrechnung mit den
   * Kosten übrigbleibt. Es ist ein Zahlungssaldo und keine beschlossene
   * Abrechnungsspitze.
   */
  readonly zahlungssaldoCent: number
}

/** Was die Gemeinschaft am Ende der Periode auf ihren Konten hat. */
export type Vermoegensuebersicht = {
  /**
   * Der Tag, auf den die Stände gerechnet sind — der letzte Tag der Periode.
   * Eine Abrechnung für 2026 zeigt, was am 31.12.2026 da war, und nicht, was
   * heute da ist.
   */
  readonly stichtag: string
  readonly bankkonten: readonly Bankkonto[]
  /**
   * Der Stand der Erhaltungsrücklage: die Summe der Konten, die diesem Zweck
   * dienen. Gesondert ausgewiesen, weil er zweckgebunden ist — und trotzdem
   * Teil von `summeCent`, weil er Vermögen der Gemeinschaft ist. Beides
   * zugleich zu sagen ist der Zweck dieses Feldes; als eigene Summe daneben
   * läse sich die Rücklage als etwas, das der Gemeinschaft nicht gehört.
   *
   * `null`, solange keine Rücklage geführt wird — dann gibt es sie nicht, und
   * eine Null stünde für einen leeren Topf, den es gar nicht gibt.
   */
  readonly erhaltungsruecklageCent: number | null
  /** Das Vermögen der Gemeinschaft insgesamt — die Erhaltungsrücklage eingeschlossen. */
  readonly summeCent: number | null
}

/**
 * Was eine Fassung überholt hat: das begründete Öffnen der Periode.
 *
 * Der Kommentar ist Pflicht. Er ist der einzige Grund, aus dem diese Angabe
 * überhaupt geführt wird — dass eine Periode einmal offen war, sagt für sich
 * genommen niemandem, warum.
 */
export type Oeffnung = {
  /** Wann geöffnet wurde, als Zeitpunkt nach ISO 8601. */
  readonly am: string
  readonly kommentar: string
}

/** Eine Fassung in der Historie ihrer Periode. */
export type Fassungseintrag = {
  readonly nummer: number
  /** Wann abgeschlossen wurde, als Zeitpunkt nach ISO 8601. */
  readonly abgeschlossenAm: string
  /**
   * Wodurch diese Fassung überholt wurde, oder `null`, solange sie gilt. Höchstens
   * eine Fassung je Periode steht auf `null` — es ist immer die jüngste.
   */
  readonly geoeffnet: Oeffnung | null
}

export type Jahresabrechnung = {
  /** Die abgerechnete Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /**
   * Je Kostenart ein Posten — auch die, auf die nichts gebucht ist —, jeder mit
   * dem Nachweis, aus dem sein Betrag folgt.
   */
  readonly gesamtaufstellung: readonly Abrechnungsposten[]
  /** Was in der Periode angefallen ist: die Summe der Gesamtaufstellung. */
  readonly kostenCent: number
  /**
   * Was davon auf die Einheiten verteilt wurde. Weicht es von `kostenCent` ab,
   * blieb mindestens ein Posten unverteilt — und genau diese Abweichung ist die
   * Nachricht, nicht ein Rechenfehler.
   */
  readonly verteiltCent: number
  /** Shared domain reasons that keep this draft from being closed or issued. */
  readonly vollstaendigkeit: Vollstaendigkeit
  /** Je Einheit eine Abrechnung, in der Reihenfolge der Einheiten. */
  readonly einzelabrechnungen: readonly Einzelabrechnung[]
  /** Was in der Periode insgesamt an Vorschüssen eingegangen ist. */
  readonly vorschuesseCent: number
  /**
   * Vorschüsse, denen keine Einheit gegenübersteht — gezahlt von jemandem, dem
   * keine gehört. Sie stehen hier, statt aus der Abrechnung zu verschwinden:
   * eingegangenes Geld, das niemandem zuzuordnen ist, ist ein Fehler in den
   * Stammdaten und soll auffallen.
   */
  readonly nichtZugeordneteVorschuesseCent: number
  /** `null`, solange keine Periode angelegt ist — dann gibt es keinen Stichtag. */
  readonly vermoegen: Vermoegensuebersicht | null
  /**
   * Die unabhängig erfassten Anfangs- und Endbestände samt Herkunft.
   * `null` kennzeichnet eine historische Fassung, die vor ihrer Einführung
   * abgeschlossen wurde; sie wird nicht aus heutigen Eingaben ergänzt.
   */
  readonly jahreskontostaende: readonly Jahreskontostand[] | null
  /**
   * Die Fassung, aus der diese Zahlen stammen, oder `null`, wenn sie soeben
   * gerechnet wurden. Wer sie liest, weiß damit, ob er einen festgeschriebenen
   * Stand vor sich hat oder einen vorläufigen — und welchen der Empfänger eines
   * Dokuments in der Hand hält.
   */
  readonly fassung: number | null
  /**
   * Ob die Periode abgeschlossen ist. Nicht dasselbe wie ein gesetztes
   * `fassung`: eine wieder geöffnete Periode hat Fassungen, ist aber offen, und
   * eine ältere Fassung lässt sich auch dann abrufen.
   */
  readonly abgeschlossen: boolean
  /** Die Fassungen der Periode, jüngste zuerst, samt Kommentar zu jedem Öffnen. */
  readonly fassungen: readonly Fassungseintrag[]
}

/**
 * Was eine Fassung einfriert: die Zahlen der Jahresabrechnung.
 *
 * Nicht mit eingefroren wird, was keine Zahl der Abrechnung ist — die Liste der
 * angelegten Perioden wächst mit jedem neuen Jahr, und welche Fassung gerade
 * gelesen wird, ist eine Aussage über den Abruf und nicht über die Periode. Das
 * Layout bleibt ohnehin außen vor (ADR-0005).
 */
export type Abrechnungszahlen = Omit<
  Jahresabrechnung,
  'jahre' | 'fassung' | 'abgeschlossen' | 'fassungen' | 'vollstaendigkeit'
>
