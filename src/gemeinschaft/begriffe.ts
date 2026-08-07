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

export type KostenartEingabe = {
  readonly bezeichnung: string
  /**
   * Ob ein vermietender Eigentümer diese Kosten an seinen Mieter weitergeben
   * darf.
   *
   * Fehlt die Angabe, heißt das beim Anlegen „nimm die Vorbelegung des
   * Betriebskostenkatalogs" und beim Ändern „lass den gespeicherten Wert
   * stehen". Nie heißt es `false`: die einmal getroffene Entscheidung der
   * verwaltenden Person nimmt ihr niemand ungefragt ab.
   */
  readonly umlagefaehig?: boolean
}

export type Kostenart = {
  readonly id: number
  readonly bezeichnung: string
  readonly umlagefaehig: boolean
}

/**
 * Eine Kostenart, wie der Betriebskostenkatalog sie vorschlägt — mit der
 * Fundstelle, aus der ihre Umlagefähigkeit folgt, damit die Vorbelegung
 * nachschlagbar ist und nicht geglaubt werden muss.
 */
export type Katalogeintrag = {
  readonly bezeichnung: string
  readonly umlagefaehig: boolean
  readonly fundstelle: string
}

export type Kostenartenuebersicht = {
  /** In stabiler Reihenfolge — der, in der die Kostenarten angelegt wurden. */
  readonly kostenarten: readonly Kostenart[]
  /**
   * Der Betriebskostenkatalog gehört in dieselbe Auskunft wie die Kostenarten:
   * wer eine anlegen will, braucht die Auswahl, und ein zweiter Abruf wäre nur
   * ein zweiter Weg, dasselbe zu erfahren.
   */
  readonly betriebskostenkatalog: readonly Katalogeintrag[]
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
