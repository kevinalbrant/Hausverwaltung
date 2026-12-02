/**
 * Wie Zahlen, Tage und Fachbegriffe erscheinen — am Bildschirm wie auf dem
 * erzeugten Dokument.
 *
 * Einmal formuliert und nicht je Ausgabeweg: zwei Fassungen desselben Formats
 * wären zwei Gelegenheiten, dass derselbe Betrag am Bildschirm anders aussieht
 * als in dem Brief, den der Eigentümer in der Hand hält.
 *
 * Deshalb steht das hier und nicht in der Oberfläche — das Dokument entsteht
 * auf dem Server und dürfte aus `src/ui` nichts lesen.
 */

import type { Schluesseltyp } from '../gemeinschaft/begriffe.ts'
import type { JahreskontostandHerkunft } from '../gemeinschaft/jahreskontostaende-begriffe.ts'

/** Die Umlageschlüssel in den Worten, in denen die verwaltende Person sie kennt. */
export const schluesselwort: Record<Schluesseltyp, string> = {
  miteigentumsanteil: 'Miteigentumsanteil',
  wohnflaeche: 'Wohnfläche',
  einheitenzahl: 'Einheitenzahl',
  personenzahl: 'Personenzahl',
  verbrauch: 'Direktverbrauch',
  festeEurobetraege: 'Feste Eurobeträge',
  festeAnteile: 'Feste Anteile (proportional)',
}

/** Die neue Verteilung hat keinen stillen Schlüssel; der Entwurf bleibt lesbar. */
export function alsSchluesselwort(schluessel: Schluesseltyp | null): string {
  return schluessel === null ? 'Noch auswählen' : schluesselwort[schluessel]
}

/** Die Beschriftung eines Umlageschlüssels, wie ihn die gelesene Fassung tatsächlich verwendete. */
export function alsSchluesselwortFuerFassung(
  schluessel: Schluesseltyp | null,
  enthaeltPersonenzeiten: boolean,
): string {
  if (schluessel === 'personenzahl') {
    return enthaeltPersonenzeiten
      ? 'Personentage (Personenzahl)'
      : 'Personenzahl (Jahreswert)'
  }
  return alsSchluesselwort(schluessel)
}

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })

const quadratmeter = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Eine Wohnfläche aus Quadratdezimetern: 7245 wird zu `72,45 m²`. */
export function alsQuadratmeter(quadratdezimeter: number): string {
  return `${quadratmeter.format(quadratdezimeter / 100)} m²`
}

/**
 * Das Gewicht einer Einheit in der Einheit, in der ihr Schlüssel es meint.
 *
 * Die nackte Zahl genügte nicht: die Wohnfläche steht als Quadratdezimeter im
 * System, und „5000" neben einer Wohnung läse sich als Fläche, die es nicht
 * gibt. Personentage bekommen nur dort ihre Einheit, wo die Fassung ihre
 * Zeiträume mitgeschrieben hat; alte Fassungen behalten die Bedeutung ihres
 * damaligen Jahresgewichts.
 */
export function alsGewicht(
  schluessel: Schluesseltyp,
  gewicht: number,
  istPersonentag = false,
): string {
  if (schluessel === 'wohnflaeche') return alsQuadratmeter(gewicht)
  if (schluessel === 'personenzahl' && istPersonentag) return `${gewicht} Personentage`
  return String(gewicht)
}

/** Die tatsächlich erfasste Verbrauchsmenge — ohne sie als Zählerstand auszugeben. */
export function alsVerbrauchsmenge(menge: string | null, masseinheit: string): string {
  return `${menge ?? 'nicht erfasst'} ${masseinheit}`
}

/** Einheit und Herkunft einer Verteilung nach direkt erfassten Mengen. */
export function alsVerbrauchsmasstab(verbrauch: {
  readonly menge?: string | null
  readonly gesamtmenge: string | null
  readonly masseinheit: string
}): string {
  const gesamt = verbrauch.gesamtmenge ?? 'nicht vollständig erfasst'
  return verbrauch.menge === undefined
    ? `Gesamtverbrauch: ${gesamt} ${verbrauch.masseinheit}`
    : `Direktverbrauch der Einheit: ${alsVerbrauchsmenge(verbrauch.menge, verbrauch.masseinheit)}; Gesamtverbrauch: ${gesamt} ${verbrauch.masseinheit}`
}

/** Ein Betrag in Cent als Euro-Angabe. */
export function alsEuro(cent: number): string {
  return euro.format(cent / 100)
}

/** Die Quelle eines Anfangsbestands, mit dem benannten Vorjahr der Übernahme. */
export function jahreskontostandHerkunftwort(
  herkunft: JahreskontostandHerkunft,
  vorjahr: number,
): string {
  return herkunft === 'vorjahresendstand'
    ? `Übernommen aus dem Vorjahresendstand ${vorjahr}`
    : 'laut Kontoauszug'
}

/** Die ausgewiesene Abweichung samt Vorzeichen und ihrer fachlichen Bedeutung. */
export function jahreskontostandAbweichung(betragCent: number): string {
  return `Abweichung zum Vorjahresendstand: ${betragCent > 0 ? '+' : ''}${alsEuro(betragCent)}`
}

/**
 * Der heutige Tag als `JJJJ-MM-TT`.
 *
 * In der Zeitzone des Rechners und nicht der des Nullmeridians: die Anwendung
 * läuft auf dem Schreibtisch der verwaltenden Person (ADR-0004), und wer dort um
 * halb eins in der Nacht nachsieht, meint heute und nicht gestern.
 */
export function heute(): string {
  const jetzt = new Date()
  const zweistellig = (zahl: number): string => String(zahl).padStart(2, '0')
  return `${jetzt.getFullYear()}-${zweistellig(jetzt.getMonth() + 1)}-${zweistellig(jetzt.getDate())}`
}

const monate = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
]

/** `2026-09-18` wird zu `18. September 2026` — ausgeschrieben, damit es sich nicht mit den Tagen der Tabellen verwechselt. */
export function alsDrucktag(datum: string): string {
  const [jahr, monat, tag] = datum.split('-')
  return `${Number(tag)}. ${monate[Number(monat) - 1]} ${jahr}`
}

/** `2026-03-14` wird zu `14.03.2026` — ohne Umweg über eine Zeitzone. */
export function alsTag(datum: string): string {
  const [jahr, monat, tag] = datum.split('-')
  return `${tag}.${monat}.${jahr}`
}

/**
 * Der Maßstab, nach dem ein Mieteranteil aus dem Einheitsbetrag folgt: `181 von
 * 365 Tagen`.
 *
 * Beide Zahlen und nicht der Bruch: „49,59 %" ließe sich nicht nachrechnen,
 * ohne die Tage zu kennen, und gerundet stimmte er ohnehin nicht mit dem Cent
 * überein, der danebensteht.
 */
export function alsZeitanteil(tage: number, vonTagen: number): string {
  return `${tage} von ${vonTagen} Tagen`
}

/**
 * Die Abrechnungsspitze mit dem Wort, das sie meint. Das Vorzeichen allein
 * genügt nicht: „Nachzahlung" oder „Guthaben" ist die Auskunft, um
 * derentwillen die Zeile gelesen wird.
 */
export function alsAbrechnungsspitze(betragCent: number): string {
  if (betragCent === 0) return alsEuro(0)
  return betragCent < 0 ? `${alsEuro(-betragCent)} Nachzahlung` : `${alsEuro(betragCent)} Guthaben`
}

/**
 * Der Rückstand als Differenz zwischen geplantem Vorschuss und Zahlungseingang,
 * mit dem Wort, das sie meint. Wie bei der Abrechnungsspitze genügt das
 * Vorzeichen nicht: „Rückstand" ist die Auskunft, um derentwillen die Zeile
 * gelesen wird.
 */
export function alsRueckstand(betragCent: number): string {
  if (betragCent === 0) return alsEuro(0)
  return betragCent < 0 ? `${alsEuro(-betragCent)} Rückstand` : `${alsEuro(betragCent)} im Voraus`
}

/**
 * Was an einem Posten steht, dessen Schlüssel kein Gewicht hergibt.
 *
 * Einmal formuliert und nicht je Aufstellung: der Satz steht an vier Stellen —
 * Verteilung und Wirtschaftsplan, jeweils am Bildschirm und auf dem Blatt —,
 * und vier Fassungen davon wären vier Gelegenheiten, dass dieselbe Lage
 * verschieden benannt wird.
 */
export const unverteiltWeilOhneGewicht =
  'Kein Gewicht erfasst — dieser Betrag bleibt unverteilt.'

/** Die offene Verteilung in den Worten des gewählten Schlüssels. */
export function unverteiltNachSchluessel(schluessel: Schluesseltyp | null): string {
  if (schluessel === 'verbrauch') {
    return 'Verbrauchsmengen fehlen oder die Gesamtmenge ist null — dieser Betrag bleibt unverteilt.'
  }
  if (schluessel === 'personenzahl') {
    return 'Personentage fehlen oder ihre Summe ist null — dieser Betrag bleibt unverteilt.'
  }
  return unverteiltWeilOhneGewicht
}

/** Was eine Fußzeile zusammenzählt. */
export function summe(betraege: readonly number[]): number {
  return betraege.reduce((bisher, betrag) => bisher + betrag, 0)
}
