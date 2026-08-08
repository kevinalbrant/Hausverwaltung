/**
 * Wie Zahlen, Tage und Fachbegriffe am Bildschirm erscheinen — und das
 * Zusammenzählen, das jede Fußzeile braucht.
 *
 * Einmal formuliert und nicht je Seite: zwei Fassungen desselben Formats wären
 * zwei Gelegenheiten, dass derselbe Betrag auf zwei Seiten verschieden aussieht.
 */

import type { Posten, Schluesseltyp } from '../gemeinschaft/anwendung.ts'

/** Die Umlageschlüssel in den Worten, in denen die verwaltende Person sie kennt. */
export const schluesselwort: Record<Schluesseltyp, string> = {
  miteigentumsanteil: 'Miteigentumsanteil',
  wohnflaeche: 'Wohnfläche',
  einheitenzahl: 'Einheitenzahl',
  personenzahl: 'Personenzahl',
  festeAnteile: 'Feste Anteile',
}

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

const zeitpunkt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' })

/**
 * Ein Zeitpunkt nach ISO 8601 in der Schreibweise und der Zeitzone des
 * Rechners. Anders als ein Buchungsdatum ist er ein Ereignis in der Zeit und
 * kein Tag im Kalender: wann abgeschlossen wurde, ist die Auskunft, die eine
 * Fassung von der nächsten unterscheidet.
 */
export function alsZeitpunkt(iso: string): string {
  return zeitpunkt.format(new Date(iso))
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

/**
 * Der beständige Schlüssel einer Zeile oder Spalte, die einem Posten gehört.
 *
 * Die Bezeichnung taugt dafür nicht: sie ändert sich beim Umbenennen, und der
 * Posten ohne Kostenart hätte gar keine Kennung, an der er zu erkennen wäre.
 */
export function postenschluessel(posten: Posten): string {
  return posten.kostenart === null ? 'zufuehrung' : `kostenart-${posten.kostenart.id}`
}

/** Was eine Fußzeile zusammenzählt. */
export function summe(betraege: readonly number[]): number {
  return betraege.reduce((bisher, betrag) => bisher + betrag, 0)
}
