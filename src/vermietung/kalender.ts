/**
 * Das Rechnen mit Tagen, das dieser Kontext braucht.
 *
 * Es steht in einem eigenen Modul, weil mehrere Module es benutzen und keines
 * es besitzt: die Mietverhältnisse zählen die Tage ihres Nutzungszeitraums, die
 * Heizkosten die Tage, die zwischen zwei Mietverhältnissen frei bleiben, und
 * die Betriebskostenabrechnung die Monate, in denen vorausgezahlt wurde.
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

/**
 * Die Kalendermonate, die der Zeitraum berührt — jeder ganz, mit seinem ersten
 * und seinem letzten Tag.
 *
 * Ganze Monate und nicht die Schnittmenge mit dem Zeitraum: gebraucht wird das
 * Verhältnis, in dem ein Zeitraum an einem Monat teilhat, und dafür ist der
 * Monat der Nenner. Wo der Zeitraum ihn nur streift, schneidet der Aufrufer
 * selbst zu.
 */
export function monate(
  von: string,
  bis: string,
): readonly { readonly von: string; readonly bis: string }[] {
  const gefunden: { von: string; bis: string }[] = []

  for (let anfang = monatsanfang(von); anfang <= bis; anfang = naechsterMonatsanfang(anfang)) {
    gefunden.push({ von: anfang, bis: tagDavor(naechsterMonatsanfang(anfang)) })
  }

  return gefunden
}

/** Der Erste des Monats, in dem der Tag liegt. */
function monatsanfang(tag: string): string {
  return `${tag.slice(0, 7)}-01`
}

/**
 * Der Erste des folgenden Monats — gerechnet auf den Zahlen des Datums und
 * nicht über einen Zeitpunkt: welcher Tag der letzte eines Monats ist, folgt
 * daraus, statt eine Tabelle mit dem Schaltjahr darin zu brauchen.
 */
function naechsterMonatsanfang(monatsanfang: string): string {
  const jahr = Number(monatsanfang.slice(0, 4))
  const monat = Number(monatsanfang.slice(5, 7))

  return monat === 12
    ? `${jahr + 1}-01-01`
    : `${jahr}-${String(monat + 1).padStart(2, '0')}-01`
}

function verschoben(tag: string, umTage: number): string {
  const verschobenerTag = new Date(Date.parse(`${tag}T00:00:00Z`) + umTage * einTagInMillisekunden)
  return verschobenerTag.toISOString().slice(0, 10)
}
