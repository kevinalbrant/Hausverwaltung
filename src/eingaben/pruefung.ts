/**
 * Die Formprüfung der Eingaben — und der Fehler, mit dem eine unbrauchbare
 * Angabe abgewiesen wird.
 *
 * Sie steht außerhalb beider Kontexte, weil beide sie brauchen und keiner sie
 * besitzt: dass ein Datum `JJJJ-MM-TT` heißt und ein Geldbetrag eine Ganzzahl
 * ist, ist keine Aussage über die Gemeinschaft und keine über die Vermietung.
 * Vor allem aber ist es **ein** `Eingabefehler`: die HTTP-Schicht erkennt an
 * ihm, dass eine Anfrage falsch war und nicht der Bestand beschädigt — mit zwei
 * Klassen desselben Namens erkennte sie jeweils nur die eine Hälfte.
 */

/**
 * Eine Eingabe erfüllt nicht die Form, die die Anwendung erwartet. Die Prüfung
 * gehört hierher und nicht in die HTTP-Schicht, die nichts entscheidet.
 */
export class Eingabefehler extends Error {}

export type Feldart = 'name' | 'text' | 'ganzzahl' | 'ganzzahlAbNull' | 'datum' | 'jaNein'

/**
 * Prüft die Form. Bei Text unterscheidet sie zwei Arten (siehe die Kontextkarten):
 * ein `name` benennt einen Gegenstand und muss nach dem Beschneiden Zeichen
 * enthalten, ein `text` ist freier Fließtext oder ein Anschriftsbestandteil und
 * darf leer sein. Ein fehlendes Feld ist in beiden Fällen ein Fehler des Aufrufers.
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

/**
 * Prüft eine Angabe, die auch fehlen darf: Fehlen ist eine Aussage — „nimm die
 * Vorbelegung" oder „lass den gespeicherten Wert stehen" —, aber alles andere
 * als ja oder nein ist es nicht. Ohne diese Prüfung würde ein `"nein"` aus
 * einer fremden Quelle stillschweigend zu einem Ja.
 */
export function pruefeJaNeinFallsAngegeben(
  was: string,
  feld: string,
  wert: boolean | undefined,
): void {
  if (wert === undefined) return
  pruefeForm(was, [[feld, wert, 'jaNein']])
}

function istForm(wert: unknown, art: Feldart): boolean {
  if (art === 'name') return typeof wert === 'string' && wert.trim() !== ''
  if (art === 'text') return typeof wert === 'string'
  if (art === 'jaNein') return typeof wert === 'boolean'
  if (art === 'datum') return istDatum(wert)
  if (art === 'ganzzahl') return typeof wert === 'number' && Number.isInteger(wert)
  return typeof wert === 'number' && Number.isInteger(wert) && wert >= 0
}

/**
 * Ein Tag in der Form `JJJJ-MM-TT`, den es auch gibt. Der Umweg über den
 * zurückgerechneten Text weist den 30. Februar ab, den `Date` sonst
 * stillschweigend zum 2. März machte.
 */
function istDatum(wert: unknown): boolean {
  if (typeof wert !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(wert)) return false
  const tag = new Date(`${wert}T00:00:00Z`)
  return !Number.isNaN(tag.getTime()) && tag.toISOString().startsWith(wert)
}
