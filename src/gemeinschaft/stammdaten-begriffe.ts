/**
 * Die Begriffe rund um die Stammdaten der Gemeinschaft selbst — Anschrift,
 * Bankverbindung und was auf ihren Dokumenten steht. Teil der Aufteilung von
 * `begriffe.ts` nach Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

export type Anschrift = {
  readonly strasse: string
  readonly plz: string
  readonly ort: string
}

export type Bankverbindung = {
  readonly kreditinstitut: string
  readonly iban: string
  readonly bic: string
}

/**
 * Was auf einem erzeugten Dokument steht, ohne aus der Abrechnung zu folgen:
 * die Zeile über dem Blatt, die Zeile darunter und der Text des Anschreibens.
 *
 * Stammdaten und nicht Teil des Abrechnungsergebnisses. Sie werden beim Druck
 * aktuell gelesen — ein Nachdruck kann deshalb anders aussehen als das
 * Original in den Händen der Eigentümer, während die Zahlen dieselben bleiben.
 *
 * Alle drei sind freier Text und dürfen leer sein: was auf dem eigenen Briefbogen
 * stehen soll, entscheidet die verwaltende Person und nicht das Programm.
 */
export type Dokumentangaben = {
  /** Über dem Dokument, neben der Gemeinschaft — etwa wer es verwaltet. */
  readonly kopfzeile: string
  /** Unter dem Dokument, auf jeder Seite — etwa eine Rückfrageadresse. */
  readonly fusszeile: string
  /**
   * Der Text des Anschreibens, mit dem die Einzelabrechnung beim Eigentümer
   * ankommt. Je Dokumentart ein eigener Text: die Betriebskostenabrechnung
   * spricht einen Mieter an und sagt etwas anderes.
   */
  readonly anschreibenJahresabrechnung: string
  /**
   * Der Text des Anschreibens zum Wirtschaftsplan. Er kündigt an, was im
   * kommenden Jahr zu zahlen ist, und sagt damit etwas anderes als die
   * Abrechnung über ein vergangenes.
   */
  readonly anschreibenWirtschaftsplan: string
  /**
   * Der Text des Anschreibens zur Betriebskostenabrechnung. Er ist der einzige,
   * der einen **Mieter** anspricht: das Dokument geht nicht an einen
   * Eigentümer, und was diesem über das Vermögen seiner Gemeinschaft zu sagen
   * ist, geht jenen nichts an.
   */
  readonly anschreibenBetriebskostenabrechnung: string
}

export type GemeinschaftStammdaten = {
  readonly name: string
  readonly anschrift: Anschrift
  readonly bankverbindung: Bankverbindung
  readonly dokument: Dokumentangaben
  /**
   * Der Wert, zu dem sich die Miteigentumsanteile aller Einheiten ergänzen
   * sollen — üblicherweise 1000. Er ist ein Vergleichsmaßstab, keine Regel: die
   * Anwendung weist eine Abweichung aus, verhindert sie aber nicht.
   */
  readonly miteigentumsanteileGesamt: number
}
