import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Bankkonto,
  type BankkontoEingabe,
  type Bankkontozweck,
} from './begriffe.ts'

const zwecke: readonly Bankkontozweck[] = ['bewirtschaftung', 'erhaltungsruecklage']

export function anlegen(datenbank: DatabaseSync, eingabe: BankkontoEingabe): number {
  pruefeBankkonto(eingabe)

  const ergebnis = datenbank
    .prepare('INSERT INTO bankkonto (bezeichnung, zweck) VALUES (?, ?)')
    .run(eingabe.bezeichnung, eingabe.zweck)

  return Number(ergebnis.lastInsertRowid)
}

export function aendern(datenbank: DatabaseSync, id: number, eingabe: BankkontoEingabe): void {
  pruefeKennung(id)
  pruefeBankkonto(eingabe)

  // Der Zweck ändert sich hier für künftige Buchungen. Erfasste Buchungen
  // tragen ihre Umlagerelevanz selbst und bleiben unberührt — die Vorbelegung
  // ist eine Hilfe beim Erfassen, keine dauerhafte Ableitung.
  const ergebnis = datenbank
    .prepare('UPDATE bankkonto SET bezeichnung = ?, zweck = ? WHERE id = ?')
    .run(eingabe.bezeichnung, eingabe.zweck, id)

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekanntes Bankkonto: ${id}`)
}

/**
 * Alle Bankkonten mit ihrem Stand — der Stand als Summe der Buchungen und
 * nicht als fortgeschriebene Zahl, die von ihnen abweichen könnte.
 *
 * Mit `stichtag` der Stand an jenem Tag einschließlich: die Jahresabrechnung
 * einer vergangenen Periode zeigt, was am 31. Dezember da war, und nicht, was
 * heute da ist. Ohne Stichtag zählen alle Buchungen — der heutige Stand.
 */
export function liste(datenbank: DatabaseSync, stichtag?: string): readonly Bankkonto[] {
  return datenbank
    .prepare(
      `SELECT bankkonto.id, bankkonto.bezeichnung, bankkonto.zweck,
              COALESCE(SUM(buchung.betrag_cent), 0) AS stand_cent
       FROM bankkonto
       LEFT JOIN buchung ON buchung.bankkonto_id = bankkonto.id
                        AND (? IS NULL OR buchung.datum <= ?)
       GROUP BY bankkonto.id
       ORDER BY bankkonto.id`,
    )
    .all(stichtag ?? null, stichtag ?? null)
    .map((zeile) => ({
      id: Number(zeile['id']),
      bezeichnung: String(zeile['bezeichnung']),
      zweck: zeile['zweck'] as Bankkontozweck,
      standCent: Number(zeile['stand_cent']),
    }))
}

/**
 * Der Zweck eines Bankkontos, aus dem sich die Umlagerelevanz einer neuen
 * Buchung vorbelegt. Ein unbekanntes Konto ist ein `Eingabefehler` und nicht
 * ein Fremdschlüsselverstoß, den niemand lesen kann.
 */
export function zweck(datenbank: DatabaseSync, id: number): Bankkontozweck {
  const zeile = datenbank.prepare('SELECT zweck FROM bankkonto WHERE id = ?').get(id)
  if (zeile === undefined) throw new Eingabefehler(`Unbekanntes Bankkonto: ${id}`)
  return zeile['zweck'] as Bankkontozweck
}

function pruefeKennung(id: number): void {
  pruefeForm('Bankkonto', [['id', id, 'ganzzahlAbNull']])
}

function pruefeBankkonto(eingabe: BankkontoEingabe): void {
  pruefeForm('Bankkonto', [['bezeichnung', eingabe?.bezeichnung, 'text']])

  if (!zwecke.includes(eingabe.zweck)) {
    throw new Eingabefehler(
      `Bankkonto: unbekannter Zweck „${String(eingabe.zweck)}". Möglich sind ${zwecke.join(', ')}.`,
    )
  }
}
