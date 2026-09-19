import type { DatabaseSync } from 'node:sqlite'

import * as bankkonten from './bankkonten.ts'
import { pruefeGeldbewegungstag } from './wirtschaftsperioden.ts'
import {
  Eingabefehler,
  pruefeForm,
  pruefeJaNeinFallsAngegeben,
  verwiesen,
  vorbelegungUmlagerelevanz,
  type Bankkonto,
  type Buchung,
  type BuchungEingabe,
  type Buchungsfilter,
  type Buchungsuebersicht,
  type Bankkontozweck,
  type Kostenart,
} from './begriffe.ts'
import { pruefeOffenAm } from './fassungen.ts'
import { liste as kostenartenliste } from './kostenarten.ts'
import { liste as umbuchungsliste } from './umbuchungen.ts'

export function erfassen(datenbank: DatabaseSync, eingabe: BuchungEingabe): number {
  // Der Zweck des Kontos belegt vor, was die verwaltende Person nicht selbst
  // sagt. Gespeichert wird das Ergebnis, nicht die Ableitung.
  const vorbelegt = vorbelegungUmlagerelevanz(pruefeBuchung(datenbank, eingabe))
  pruefeOffenAm(datenbank, eingabe.datum, 'Buchung')

  const ergebnis = datenbank
    .prepare(
      `INSERT INTO buchung (datum, betrag_cent, bankkonto_id, kostenart_id, buchungstext, umlagerelevant)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      eingabe.datum,
      eingabe.betragCent,
      eingabe.bankkontoId,
      eingabe.kostenartId,
      eingabe.text,
      (eingabe.umlagerelevant ?? vorbelegt) ? 1 : 0,
    )

  return Number(ergebnis.lastInsertRowid)
}

export function aendern(datenbank: DatabaseSync, id: number, eingabe: BuchungEingabe): void {
  pruefeKennung(id)
  pruefeBuchung(datenbank, eingabe)

  // Beide Tage: der, an dem die Buchung steht, und der, an den sie soll. Sonst
  // ließe sie sich aus einer abgeschlossenen Periode heraus- oder in sie
  // hineindatieren.
  pruefeOffenAm(datenbank, bisherigesDatum(datenbank, id), 'Buchung')
  pruefeOffenAm(datenbank, eingabe.datum, 'Buchung')

  // Bleibt die Angabe aus, bleibt der gespeicherte Wert stehen. Der Kontozweck
  // belegt nur beim Erfassen vor — eine Korrektur am Text dürfte eine
  // überschriebene Umlagerelevanz sonst stillschweigend zurücknehmen.
  datenbank
    .prepare(
      `UPDATE buchung
       SET datum = ?, betrag_cent = ?, bankkonto_id = ?, kostenart_id = ?, buchungstext = ?,
           umlagerelevant = COALESCE(?, umlagerelevant)
       WHERE id = ?`,
    )
    .run(
      eingabe.datum,
      eingabe.betragCent,
      eingabe.bankkontoId,
      eingabe.kostenartId,
      eingabe.text,
      gesetzt(eingabe),
      id,
    )
}

/**
 * Der Tag, an dem die Buchung bisher steht — und damit ihre Wirtschaftsperiode.
 * Eine unbekannte Kennung fällt hier auf und nicht erst daran, dass ein
 * Schreibvorgang keine Zeile getroffen hat.
 */
function bisherigesDatum(datenbank: DatabaseSync, id: number): string {
  const zeile = datenbank.prepare('SELECT datum FROM buchung WHERE id = ?').get(id)
  if (zeile === undefined) throw new Eingabefehler(`Unbekannte Buchung: ${id}`)

  return String(zeile['datum'])
}

/** Die Angabe der verwaltenden Person als Spaltenwert, oder `null`, wo sie fehlt. */
function gesetzt(eingabe: BuchungEingabe): number | null {
  if (eingabe.umlagerelevant === undefined) return null
  return eingabe.umlagerelevant ? 1 : 0
}

/**
 * Löscht eine Buchung. Ein Tippfehler soll kein Ereignis sein — solange die
 * Wirtschaftsperiode offen ist, ist eine Buchung gewöhnliche Eingabe.
 */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)
  pruefeOffenAm(datenbank, bisherigesDatum(datenbank, id), 'Buchung')

  datenbank.prepare('DELETE FROM buchung WHERE id = ?').run(id)
}

/**
 * Die Buchungen des Filters samt allem, was zu ihrer Beurteilung gehört: die
 * Bankkonten mit ihrem Stand, die Kostenarten, die Umbuchungen desselben
 * Ausschnitts und die Summe der Buchungen.
 *
 * Alles in einer Auskunft, weil die Frage, um derentwillen gefiltert wird —
 * „fehlt vor der Abrechnung etwas?" — sich nur aus allem zusammen beantwortet.
 * Die Umbuchungen gehören dazu: ohne sie ginge ein Kontostand nicht auf, und
 * wer nach der Lücke suchte, fände sie bei den Buchungen nicht.
 */
export function uebersicht(
  datenbank: DatabaseSync,
  filter: Buchungsfilter = {},
): Buchungsuebersicht {
  pruefeFilter(filter)

  const bankkontenliste = bankkonten.liste(datenbank)
  const kostenarten = kostenartenliste(datenbank)

  const nachBankkonto = nachKennung(bankkontenliste)
  const nachKostenart = nachKennung(kostenarten)
  const buchungen = lies(datenbank, filter).map((zeile) =>
    zuBuchung(zeile, nachBankkonto, nachKostenart),
  )

  return {
    buchungen,
    bankkonten: bankkontenliste,
    kostenarten,
    umbuchungen: umbuchungsliste(datenbank, filter, bankkontenliste),
    summeCent: buchungen.reduce((bisher, buchung) => bisher + buchung.betragCent, 0),
  }
}

function nachKennung<T extends { readonly id: number }>(
  eintraege: readonly T[],
): ReadonlyMap<number, T> {
  return new Map(eintraege.map((eintrag) => [eintrag.id, eintrag]))
}

type Zeile = Record<string, unknown>

function lies(datenbank: DatabaseSync, filter: Buchungsfilter): readonly Zeile[] {
  const bedingungen: string[] = []
  const werte: (string | number)[] = []

  // Das Datum steht als JJJJ-MM-TT im Feld und ordnet deshalb als Text wie als
  // Tag; ein Zeitraum ist ein Vergleich zweier Zeichenketten, Grenzen inklusive.
  if (filter.von !== undefined) {
    bedingungen.push('datum >= ?')
    werte.push(filter.von)
  }
  if (filter.bis !== undefined) {
    bedingungen.push('datum <= ?')
    werte.push(filter.bis)
  }
  if (filter.kostenartId !== undefined) {
    bedingungen.push('kostenart_id = ?')
    werte.push(filter.kostenartId)
  }
  if (filter.bankkontoId !== undefined) {
    bedingungen.push('bankkonto_id = ?')
    werte.push(filter.bankkontoId)
  }

  const wo = bedingungen.length === 0 ? '' : `WHERE ${bedingungen.join(' AND ')}`

  return datenbank
    .prepare(
      `SELECT id, datum, betrag_cent, bankkonto_id, kostenart_id, buchungstext, umlagerelevant
       FROM buchung ${wo} ORDER BY datum, id`,
    )
    .all(...werte)
}

function zuBuchung(
  zeile: Zeile,
  bankkonten: ReadonlyMap<number, Bankkonto>,
  kostenarten: ReadonlyMap<number, Kostenart>,
): Buchung {
  return {
    id: Number(zeile['id']),
    datum: String(zeile['datum']),
    betragCent: Number(zeile['betrag_cent']),
    bankkonto: verwiesen(bankkonten, Number(zeile['bankkonto_id']), 'Bankkonto'),
    kostenart: verwiesen(kostenarten, Number(zeile['kostenart_id']), 'Kostenart'),
    text: String(zeile['buchungstext']),
    umlagerelevant: zeile['umlagerelevant'] === 1,
  }
}

function pruefeKennung(id: number): void {
  pruefeForm('Buchung', [['id', id, 'ganzzahlAbNull']])
}

/**
 * Prüft die Eingabe und gibt den Zweck des gewählten Bankkontos zurück — die
 * eine Angabe, die das Erfassen daraus noch braucht. So wird das Konto einmal
 * gelesen und nicht zweimal.
 */
function pruefeBuchung(datenbank: DatabaseSync, eingabe: BuchungEingabe): Bankkontozweck {
  pruefeForm('Buchung', [
    ['datum', eingabe?.datum, 'datum'],
    // Ganzzahlig, aber nicht ab Null: ein Abfluss ist negativ.
    ['betragCent', eingabe?.betragCent, 'ganzzahl'],
    ['bankkontoId', eingabe?.bankkontoId, 'ganzzahlAbNull'],
    ['kostenartId', eingabe?.kostenartId, 'ganzzahlAbNull'],
    ['text', eingabe?.text, 'name'],
  ])
  if (eingabe.betragCent === 0) {
    throw new Eingabefehler('Buchung: der Betrag darf nicht 0,00 € betragen.')
  }
  pruefeGeldbewegungstag('Buchung', eingabe.datum)
  pruefeJaNeinFallsAngegeben('Buchung', 'umlagerelevant', eingabe.umlagerelevant)

  const kostenart = datenbank.prepare('SELECT id FROM kostenart WHERE id = ?').get(eingabe.kostenartId)
  if (kostenart === undefined) {
    throw new Eingabefehler(`Unbekannte Kostenart: ${eingabe.kostenartId}`)
  }

  return bankkonten.zweck(datenbank, eingabe.bankkontoId)
}

function pruefeFilter(filter: Buchungsfilter): void {
  const angegeben: Array<readonly [string, unknown, 'datum' | 'ganzzahlAbNull']> = []
  if (filter?.von !== undefined) angegeben.push(['von', filter.von, 'datum'])
  if (filter?.bis !== undefined) angegeben.push(['bis', filter.bis, 'datum'])
  if (filter?.kostenartId !== undefined) {
    angegeben.push(['kostenartId', filter.kostenartId, 'ganzzahlAbNull'])
  }
  if (filter?.bankkontoId !== undefined) {
    angegeben.push(['bankkontoId', filter.bankkontoId, 'ganzzahlAbNull'])
  }

  pruefeForm('Buchungsfilter', angegeben)
}
