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

export type Feldart = 'name' | 'text' | 'plz' | 'ganzzahl' | 'ganzzahlAbNull' | 'datum' | 'jaNein'

/**
 * Prüft die Form. Bei Text unterscheidet sie drei Arten (siehe die Kontextkarten):
 * ein `name` benennt einen Gegenstand oder einen Adressbestandteil (Straße, Ort)
 * und muss nach dem Beschneiden Zeichen enthalten; eine `plz` ist eine
 * fünfstellige deutsche Postleitzahl; ein `text` ist freier Fließtext und darf
 * leer sein. Ein fehlendes Feld ist in allen drei Fällen ein Fehler des
 * Aufrufers.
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

/**
 * Ob ein Pflichtname taugt: ein Gegenstand ist benannt, sobald nach dem
 * Beschneiden Zeichen übrig bleiben. Server und Oberfläche rufen dieselbe
 * Funktion auf, damit ein am Feld schon abgelehnter Name nicht doch noch
 * serverseitig durchkäme — oder umgekehrt.
 */
export function istGueltigerPflichtname(wert: unknown): boolean {
  return typeof wert === 'string' && wert.trim() !== ''
}

/** Eine deutsche Postleitzahl: genau fünf Ziffern, führende Nullen eingeschlossen. */
export function istGueltigePlz(wert: unknown): boolean {
  return typeof wert === 'string' && /^\d{5}$/.test(wert.trim())
}

/**
 * Ob eine Anschrift vollständig ist: Straße und Ort sind Pflichtnamen, die PLZ
 * hat die deutsche Form. Server und Oberfläche rufen dieselbe Funktion auf, um
 * dieselbe Regel nicht an drei Stellen (Gemeinschaft, Eigentümer,
 * Mietverhältnis) getrennt nachzubauen.
 */
export function istGueltigeAnschrift(anschrift: {
  readonly strasse: string
  readonly plz: string
  readonly ort: string
}): boolean {
  return (
    istGueltigerPflichtname(anschrift.strasse) &&
    istGueltigePlz(anschrift.plz) &&
    istGueltigerPflichtname(anschrift.ort)
  )
}

/**
 * Die Grundform einer IBAN: zwei Buchstaben Ländercode, zwei Ziffern
 * Prüfsumme, gefolgt von 11 bis 30 alphanumerischen Zeichen (Gesamtlänge 15
 * bis 34). Keine Mod-97-Prüfsumme — eine formal gültige, aber falsche IBAN
 * bleibt bewusst unentdeckt.
 *
 * Leerzeichen werden nur für die Prüfung entfernt — eine wie auf dem
 * Kontoauszug gruppierte Eingabe gilt damit nicht als Fehler.
 */
const IBAN_GRUNDFORM = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/

export function istGueltigeIbanGrundform(iban: string): boolean {
  return IBAN_GRUNDFORM.test(iban.replace(/\s/g, ''))
}

function istForm(wert: unknown, art: Feldart): boolean {
  if (art === 'name') return istGueltigerPflichtname(wert)
  if (art === 'plz') return istGueltigePlz(wert)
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
