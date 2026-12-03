/**
 * Was die Oberfläche über die gemeinsame Darstellung hinaus braucht.
 *
 * Wie ein Betrag, ein Tag und ein Umlageschlüssel aussehen, steht in
 * `src/darstellung/format.ts` und gilt für Bildschirm und Dokument
 * gleichermaßen; hier steht nur, was allein am Bildschirm einen Sinn hat.
 */

import type { Eigentuemer, Posten } from '../gemeinschaft/anwendung.ts'

export {
  alsAbrechnungsspitze,
  alsEuro,
  alsGewicht,
  alsQuadratmeter,
  alsRueckstand,
  alsTag,
  alsVerbrauchsmasstab,
  alsVerbrauchsmenge,
  alsSchluesselwort,
  alsSchluesselwortFuerFassung,
  alsZeitanteil,
  jahreskontostandAbweichung,
  jahreskontostandHerkunftwort,
  schluesselwort,
  summe,
  unverteiltNachSchluessel,
  unverteiltWeilOhneGewicht,
} from '../darstellung/format.ts'

const zeitpunkt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' })

/**
 * Ob ein Betrag Aufmerksamkeit verlangt (Rückstand, Nachzahlung, ein
 * überzogenes Konto) — die CSS-Klasse verstärkt nur, was das Wort daneben
 * (alsRueckstand, alsAbrechnungsspitze) schon sagt, sie trägt die Aussage
 * nicht allein.
 */
export function betragsklasse(betragCent: number): string {
  return betragCent < 0 ? 'betrag-achtung' : ''
}

export function alsZeile({ anschrift }: Eigentuemer): string {
  return [anschrift.strasse, `${anschrift.plz} ${anschrift.ort}`.trim()]
    .filter((teil) => teil.trim() !== '')
    .join(', ')
}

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
