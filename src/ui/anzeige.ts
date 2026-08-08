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

/**
 * Der heutige Tag als `JJJJ-MM-TT` — die Vorbelegung jedes Datumsfeldes.
 *
 * In der Zeitzone des Rechners und nicht der des Nullmeridians: wer am Abend
 * des 1. März erfasst, meint den 1. März und nicht den 28. Februar.
 */
export function heute(): string {
  const jetzt = new Date()
  const zweistellig = (zahl: number): string => String(zahl).padStart(2, '0')
  return `${jetzt.getFullYear()}-${zweistellig(jetzt.getMonth() + 1)}-${zweistellig(jetzt.getDate())}`
}
