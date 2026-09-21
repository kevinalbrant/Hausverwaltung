/**
 * Die Begriffe rund um Einheiten, ihre Eigentümer und die Eigentümerfolge.
 * Teil der Aufteilung von `begriffe.ts` nach Themen; Erläuterung der Begriffe:
 * `CONTEXT.md`.
 */

import type { Anschrift } from './stammdaten-begriffe.ts'

export type EigentuemerEingabe = {
  readonly name: string
  readonly anschrift: Anschrift
}

export type Eigentuemer = EigentuemerEingabe & {
  readonly id: number
}

export type EinheitEingabe = {
  readonly bezeichnung: string
  /** Ganzzahliger Anteil am gemeinschaftlichen Eigentum, gemessen am Gesamtwert. */
  readonly miteigentumsanteil: number
  /**
   * Die Wohnfläche in Quadratdezimetern, also in Hundertsteln eines
   * Quadratmeters: 72,45 m² sind 7245. Ganzzahlig aus demselben Grund, aus dem
   * Geldbeträge in Cent geführt werden — sie ist Gewicht einer Verteilung, und
   * Gleitkommazahlen ließen deren Summe nicht aufgehen.
   */
  readonly wohnflaecheQuadratdezimeter: number
  /**
   * Der erste Eigentümer der Einheit — der, dem sie gehörte, bevor irgendein
   * Wechsel erfasst wurde.
   *
   * Beim Ändern korrigiert diese Angabe deshalb den Anfang der Eigentümerfolge
   * und ist kein Verkauf: dafür gibt es den Eigentümerwechsel mit Stichtag. Eine
   * hier eingetragene Änderung wirkte sonst rückwärts bis in die erste
   * Abrechnung der Einheit.
   */
  readonly eigentuemerId: number
}

export type Einheit = Omit<EinheitEingabe, 'eigentuemerId'> & {
  readonly id: number
  /**
   * Wem die Einheit gehört — zu dem Zeitpunkt, für den die Auskunft gilt. Wer
   * eine Abrechnung liest, liest damit den Eigentümer, an den sie geht, und
   * nicht den von heute.
   */
  readonly eigentuemer: Eigentuemer
}

/** Ein Eigentümerwechsel, wie er erfasst wird: ab diesem Tag gehört sie ihm. */
export type EigentuemerwechselEingabe = {
  readonly einheitId: number
  readonly eigentuemerId: number
  /**
   * Der Stichtag als `JJJJ-MM-TT`, einschließlich: ab diesem Tag ist der neue
   * Eigentümer Adressat von Wirtschaftsplan und Jahresabrechnung.
   */
  readonly ab: string
}

/**
 * Ein Abschnitt der Eigentümerfolge einer Einheit.
 *
 * Sie wird datiert geführt und nicht als Feld an der Einheit: eine
 * abgeschlossene Abrechnung bleibt an den gerichtet, dem die Einheit damals
 * gehörte, auch wenn sie Jahre später nachgedruckt wird.
 */
export type Eigentumszuordnung = {
  readonly einheitId: number
  /**
   * Der Stichtag, ab dem sie gilt — oder `null` für die erste Zuordnung einer
   * Einheit. Wann sie ihrem ersten Eigentümer zugefallen ist, weiß die
   * Verwaltung nicht; ein erfundener Tag behauptete es. Sie gilt deshalb
   * rückwärts unbegrenzt, und jede Abfrage findet einen Eigentümer.
   */
  readonly ab: string | null
  readonly eigentuemer: Eigentuemer
}

export type Einheitenuebersicht = {
  /**
   * Der Tag, für den die Eigentümer gelten — die Zuordnung ist datiert, und
   * ohne ihn wäre nicht gesagt, welchen Stand die Liste zeigt.
   */
  readonly stichtag: string
  /** In stabiler Reihenfolge — der, in der die Einheiten angelegt wurden. */
  readonly einheiten: readonly Einheit[]
  /**
   * Die vollständige Eigentümerfolge aller Einheiten, je Einheit nach Stichtag
   * geordnet und die erste Zuordnung zuerst. Sie steht neben den Einheiten und
   * nicht in ihnen: eine Einheit trägt den Eigentümer eines Zeitpunkts, und
   * dieser eine ist es, der in jede Abrechnung eingeht.
   */
  readonly zuordnungen: readonly Eigentumszuordnung[]
  /**
   * Alle Eigentümer, auch solche ohne Einheit. Sie gehören in dieselbe Auskunft
   * wie die Einheiten: wer die Zuordnung ändern will, braucht die Auswahl, und
   * zwei getrennte Abrufe könnten zwei Stände sehen.
   */
  readonly eigentuemer: readonly Eigentuemer[]
  readonly miteigentumsanteileSumme: number
  /** Der hinterlegte Gesamtwert, oder `null`, solange keine Stammdaten erfasst sind. */
  readonly miteigentumsanteileGesamt: number | null
  /** Sichtbarer Hinweis auf einen Tippfehler — nie ein Grund, eine Eingabe abzuweisen. */
  readonly miteigentumsanteileWeichenAb: boolean
}
