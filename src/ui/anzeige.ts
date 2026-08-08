/**
 * Wie Zahlen und Tage am Bildschirm erscheinen.
 *
 * Einmal formuliert und nicht je Seite: zwei Fassungen desselben Formats wären
 * zwei Gelegenheiten, dass derselbe Betrag auf zwei Seiten verschieden aussieht.
 */

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })

/** Ein Betrag in Cent als Euro-Angabe. */
export function alsEuro(cent: number): string {
  return euro.format(cent / 100)
}

/** `2026-03-14` wird zu `14.03.2026` — ohne Umweg über eine Zeitzone. */
export function alsTag(datum: string): string {
  const [jahr, monat, tag] = datum.split('-')
  return `${tag}.${monat}.${jahr}`
}
