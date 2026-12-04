/**
 * Die Begriffe rund um die Jahresabrechnung: Nachweis und Einzelabrechnung.
 * Teil der Aufteilung von `begriffe.ts` nach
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
  /** Die bei der aktuellen Berechnung verwendete Menge dieser Einheit. */
  readonly verbrauch?: Verbrauchsangabe | null
}

/**
 * Eine Geldbewegung, die zum Betrag eines Postens beigetragen hat — bei einer
 * Kostenart eine **Buchung**, bei der Zuführung zur Erhaltungsrücklage eine
 * **Umbuchung**. Der gemeinsame Oberbegriff steht im Namen, weil die beiden
 * eben nicht dasselbe sind: eine Umbuchung ist keine Buchung.
 *
 * Flach und nicht als `Buchung`: eine Buchung trägt ihr Bankkonto mitsamt
 * dessen heutigem Stand, und ein eingefrorener Kontostand wäre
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
 * Er wird mit der aktuellen Abrechnung gesammelt, damit die angegebenen
 * Bewegungen zu den gerade gezeigten Zahlen passen.
 */
export type Postennachweis = {
  /** Beim Rücklagenposten: der Betrag stammt aus einer manuellen Jahreserfassung. */
  readonly herkunft?: 'jahresbetrag'
  /** Erfasster Nettobetrag in Bankrichtung; nur bei manueller Jahreserfassung. */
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
   * Personentage; die zugrunde liegenden Zeiträume stehen
   * daneben. Feste Eurobeträge und Verbrauchsmengen stehen nicht hier: Erstere
   * sind kein Gewicht, letztere reisen mit Maßeinheit und Gesamtverbrauch am
   * Posten und an jedem Einzelanteil.
   */
  readonly gewichte: readonly Einheitsgewicht[]
  /** Die Berechnung der Personentage bei einer Verteilung nach Personen. */
  readonly personenzeiten?: readonly PersonenzahlGewicht[]
}

/**
 * Ein Posten der Gesamtaufstellung samt dem Weg zu dem, woraus er entstanden
 * ist.
 *
 * Der Nachweis kann bei übernommenen Bestandsdaten fehlen; spätere Eingaben
 * werden nicht rückwirkend als Herkunft früherer Zahlen ausgegeben.
 */
export type Abrechnungsposten = Gesamtposten & {
  readonly nachweis: Postennachweis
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
  /** Die unabhängig erfassten Anfangs- und Endbestände samt Herkunft. */
  readonly jahreskontostaende: readonly Jahreskontostand[] | null
}

export type Abrechnungszahlen = Omit<Jahresabrechnung, 'jahre' | 'vollstaendigkeit'>
