/**
 * Das Rechnen mit Tagen, das dieser Kontext braucht.
 *
 * Es steht in einem eigenen Modul, weil zwei Module es benutzen und keines es
 * besitzt: die Mietverhältnisse zählen die Tage ihres Nutzungszeitraums, die
 * Heizkosten die Tage, die zwischen zwei Mietverhältnissen frei bleiben.
 *
 * Gerechnet wird durchweg in UTC und nicht in der Zeitzone des Rechners: dort
 * verschiebt die Sommerzeit zweimal im Jahr einen Tag um eine Stunde, und eine
 * Division ergäbe dann 30,96 Tage statt 31.
 */

const einTagInMillisekunden = 24 * 60 * 60 * 1000

/** Die Zahl der Tage von einem Tag bis zum anderen, beide mitgezählt. */
export function tage(von: string, bis: string): number {
  const abstand = Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${von}T00:00:00Z`)
  return Math.round(abstand / einTagInMillisekunden) + 1
}

/** Der Tag danach als `JJJJ-MM-TT`. */
export function tagDanach(tag: string): string {
  return verschoben(tag, 1)
}

/** Der Tag davor als `JJJJ-MM-TT`. */
export function tagDavor(tag: string): string {
  return verschoben(tag, -1)
}

function verschoben(tag: string, umTage: number): string {
  const verschobenerTag = new Date(Date.parse(`${tag}T00:00:00Z`) + umTage * einTagInMillisekunden)
  return verschobenerTag.toISOString().slice(0, 10)
}
