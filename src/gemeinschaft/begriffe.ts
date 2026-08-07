/**
 * Die Begriffe des Kontexts Gemeinschaft als Typen — die Sprache, in der Seam A
 * spricht. Sie stehen hier und nicht in `anwendung.ts`, damit die Module des
 * Kontexts sie benutzen können, ohne von der Schnittstelle abzuhängen, die sie
 * selbst bilden.
 *
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

/**
 * Eine Eingabe erfüllt nicht die Form, die die Anwendung erwartet. Die Prüfung
 * gehört hierher und nicht in die HTTP-Schicht, die nichts entscheidet.
 */
export class Eingabefehler extends Error {}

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

export type GemeinschaftStammdaten = {
  readonly name: string
  readonly anschrift: Anschrift
  readonly bankverbindung: Bankverbindung
  /**
   * Der Wert, zu dem sich die Miteigentumsanteile aller Einheiten ergänzen
   * sollen — üblicherweise 1000. Er ist ein Vergleichsmaßstab, keine Regel: die
   * Anwendung weist eine Abweichung aus, verhindert sie aber nicht.
   */
  readonly miteigentumsanteileGesamt: number
}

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
  readonly eigentuemerId: number
}

export type Einheit = Omit<EinheitEingabe, 'eigentuemerId'> & {
  readonly id: number
  readonly eigentuemer: Eigentuemer
}

export type Einheitenuebersicht = {
  /** In stabiler Reihenfolge — der, in der die Einheiten angelegt wurden. */
  readonly einheiten: readonly Einheit[]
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

type Feldart = 'text' | 'ganzzahlAbNull'

/**
 * Prüft nur die Form, nicht den Inhalt: welche Angaben fachlich zwingend sind,
 * entscheidet die verwaltende Person beim Ausfüllen — ein leeres Textfeld ist
 * erlaubt, ein fehlendes Feld ist ein Fehler des Aufrufers.
 */
export function pruefeForm(
  was: string,
  felder: ReadonlyArray<readonly [string, unknown, Feldart]>,
): void {
  const maengel = felder
    .filter(([, wert, art]) => !istForm(wert, art))
    .map(([feld]) => feld)

  if (maengel.length > 0) {
    throw new Eingabefehler(`${was}: unbrauchbare Angaben in ${maengel.join(', ')}`)
  }
}

function istForm(wert: unknown, art: Feldart): boolean {
  if (art === 'text') return typeof wert === 'string'
  return typeof wert === 'number' && Number.isInteger(wert) && wert >= 0
}
