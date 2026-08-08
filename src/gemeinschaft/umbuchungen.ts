import type { DatabaseSync } from 'node:sqlite'

import * as bankkonten from './bankkonten.ts'
import {
  Eingabefehler,
  pruefeForm,
  verwiesen,
  type Bankkonto,
  type Buchungsfilter,
  type Umbuchung,
  type UmbuchungEingabe,
} from './begriffe.ts'
import { pruefeOffenAm } from './fassungen.ts'
import { grenzen } from './wirtschaftsperioden.ts'

export function erfassen(datenbank: DatabaseSync, eingabe: UmbuchungEingabe): number {
  pruefeUmbuchung(datenbank, eingabe)
  pruefeOffenAm(datenbank, eingabe.datum, 'Umbuchung')

  const ergebnis = datenbank
    .prepare(
      `INSERT INTO umbuchung (datum, betrag_cent, von_bankkonto_id, nach_bankkonto_id, buchungstext)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      eingabe.datum,
      eingabe.betragCent,
      eingabe.vonBankkontoId,
      eingabe.nachBankkontoId,
      eingabe.text,
    )

  return Number(ergebnis.lastInsertRowid)
}

export function aendern(datenbank: DatabaseSync, id: number, eingabe: UmbuchungEingabe): void {
  pruefeKennung(id)
  pruefeUmbuchung(datenbank, eingabe)

  // Beide Tage, wie bei einer Buchung: der bisherige und der künftige.
  pruefeOffenAm(datenbank, bisherigesDatum(datenbank, id), 'Umbuchung')
  pruefeOffenAm(datenbank, eingabe.datum, 'Umbuchung')

  datenbank
    .prepare(
      `UPDATE umbuchung
       SET datum = ?, betrag_cent = ?, von_bankkonto_id = ?, nach_bankkonto_id = ?, buchungstext = ?
       WHERE id = ?`,
    )
    .run(
      eingabe.datum,
      eingabe.betragCent,
      eingabe.vonBankkontoId,
      eingabe.nachBankkontoId,
      eingabe.text,
      id,
    )
}

/** Der Tag, an dem die Umbuchung bisher steht — und damit ihre Periode. */
function bisherigesDatum(datenbank: DatabaseSync, id: number): string {
  const zeile = datenbank.prepare('SELECT datum FROM umbuchung WHERE id = ?').get(id)
  if (zeile === undefined) throw new Eingabefehler(`Unbekannte Umbuchung: ${id}`)

  return String(zeile['datum'])
}

/**
 * Löscht eine Umbuchung. Wie bei einer Buchung: solange die Wirtschaftsperiode
 * offen ist, ist sie gewöhnliche Eingabe und ihr Wegfall kein Ereignis.
 */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)
  pruefeOffenAm(datenbank, bisherigesDatum(datenbank, id), 'Umbuchung')

  datenbank.prepare('DELETE FROM umbuchung WHERE id = ?').run(id)
}

/**
 * Die Umbuchungen des Filters, in derselben Ordnung wie die Buchungen.
 *
 * Der Zeitraum und das Bankkonto grenzen ein — ein Konto gehört zu einer
 * Umbuchung von beiden Seiten, denn wer die Bewegungen eines Kontos durchsieht,
 * meint den Abfluss so wie den Zufluss. Eine Kostenart im Filter lässt dagegen
 * nichts übrig: eine Umbuchung hat keine, und wer nach einer filtert, meint sie
 * nicht.
 */
export function liste(
  datenbank: DatabaseSync,
  filter: Buchungsfilter,
  konten: readonly Bankkonto[],
): readonly Umbuchung[] {
  if (filter.kostenartId !== undefined) return []

  const bedingungen: string[] = []
  const werte: (string | number)[] = []

  if (filter.von !== undefined) {
    bedingungen.push('datum >= ?')
    werte.push(filter.von)
  }
  if (filter.bis !== undefined) {
    bedingungen.push('datum <= ?')
    werte.push(filter.bis)
  }
  if (filter.bankkontoId !== undefined) {
    bedingungen.push('(von_bankkonto_id = ? OR nach_bankkonto_id = ?)')
    werte.push(filter.bankkontoId, filter.bankkontoId)
  }

  const wo = bedingungen.length === 0 ? '' : `WHERE ${bedingungen.join(' AND ')}`
  const nachKennung = new Map(konten.map((konto) => [konto.id, konto]))

  return datenbank
    .prepare(
      `SELECT id, datum, betrag_cent, von_bankkonto_id, nach_bankkonto_id, buchungstext
       FROM umbuchung ${wo} ORDER BY datum, id`,
    )
    .all(...werte)
    .map((zeile) => ({
      id: Number(zeile['id']),
      datum: String(zeile['datum']),
      betragCent: Number(zeile['betrag_cent']),
      von: verwiesen(nachKennung, Number(zeile['von_bankkonto_id']), 'Bankkonto'),
      nach: verwiesen(nachKennung, Number(zeile['nach_bankkonto_id']), 'Bankkonto'),
      text: String(zeile['buchungstext']),
    }))
}

/**
 * Was die Periode netto in die Erhaltungsrücklage gebracht hat, in Cent und
 * ohne Vorzeichen der Buchhaltung: positiv heißt zugeführt.
 *
 * Gezählt wird, was auf ein Rücklagenkonto zugeflossen ist, abzüglich dessen,
 * was von einem abgeflossen ist. Eine Umbuchung zwischen zwei Rücklagenkonten
 * hebt sich dabei von selbst auf, und eine im selben Jahr zurückgeholte
 * Zuführung mindert die des Jahres, statt als zweiter Posten dazustehen. Über
 * die Jahresgrenze hinweg tut sie das nicht: eine 2027 zurückgeholte Zuführung
 * mindert 2027 und nicht 2026 — die Abrechnung ist eine Ist-Rechnung nach
 * Zufluss und Abfluss (ADR-0001), und das gilt hier wie überall.
 *
 * Der Zweck der Konten wird dabei **jetzt** gelesen und nicht bei der Erfassung
 * festgehalten — anders als die Umlagerelevanz einer Buchung. Der Unterschied
 * hat einen Grund: jene ist überschreibbar, und ein gespeicherter Wert schützt
 * dort die bewusste Abweichung der verwaltenden Person davor, von einem
 * späteren Zweckwechsel stillschweigend zurückgenommen zu werden. Hier gibt es
 * keine Abweichung zu schützen. Wer den Zweck eines Kontos ändert, berichtigt
 * ein Stammdatum, und dann ist die berichtigte Zuführung die richtige. Dass
 * eine bereits herausgegebene Abrechnung davon unberührt bleibt, leistet nicht
 * dieses Modul, sondern die Fassung (Ticket 09).
 */
export function zufuehrungCent(datenbank: DatabaseSync, jahr: number): number {
  const zeile = datenbank
    .prepare(
      `SELECT COALESCE(SUM(
                CASE WHEN nach.zweck = 'erhaltungsruecklage' THEN umbuchung.betrag_cent ELSE 0 END
              - CASE WHEN von.zweck = 'erhaltungsruecklage' THEN umbuchung.betrag_cent ELSE 0 END
              ), 0) AS netto_cent
       FROM umbuchung
       JOIN bankkonto AS von ON von.id = umbuchung.von_bankkonto_id
       JOIN bankkonto AS nach ON nach.id = umbuchung.nach_bankkonto_id
       WHERE umbuchung.datum >= ? AND umbuchung.datum <= ?`,
    )
    .get(...grenzen(jahr))

  return Number(zeile?.['netto_cent'] ?? 0)
}

function pruefeKennung(id: number): void {
  pruefeForm('Umbuchung', [['id', id, 'ganzzahlAbNull']])
}

function pruefeUmbuchung(datenbank: DatabaseSync, eingabe: UmbuchungEingabe): void {
  pruefeForm('Umbuchung', [
    ['datum', eingabe?.datum, 'datum'],
    ['betragCent', eingabe?.betragCent, 'ganzzahlAbNull'],
    ['vonBankkontoId', eingabe?.vonBankkontoId, 'ganzzahlAbNull'],
    ['nachBankkontoId', eingabe?.nachBankkontoId, 'ganzzahlAbNull'],
    ['text', eingabe?.text, 'text'],
  ])

  if (eingabe.betragCent === 0) {
    throw new Eingabefehler('Umbuchung: eine Umbuchung über null bewegt nichts.')
  }
  if (eingabe.vonBankkontoId === eingabe.nachBankkontoId) {
    throw new Eingabefehler('Umbuchung: Herkunft und Ziel sind dasselbe Bankkonto.')
  }

  // Ein unbekanntes Konto soll als solches benannt werden und nicht als
  // Fremdschlüsselverstoß, den niemand lesen kann.
  bankkonten.zweck(datenbank, eingabe.vonBankkontoId)
  bankkonten.zweck(datenbank, eingabe.nachBankkontoId)
}
