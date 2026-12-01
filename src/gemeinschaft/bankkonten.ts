import type { DatabaseSync } from 'node:sqlite'

import { loescheOhneVerweis } from '../datenbank/datenbank.ts'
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
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  const ergebnis = datenbank
    .prepare('INSERT INTO bankkonto (bezeichnung, zweck) VALUES (?, ?)')
    .run(eingabe.bezeichnung, eingabe.zweck)

  return Number(ergebnis.lastInsertRowid)
}

export function aendern(datenbank: DatabaseSync, id: number, eingabe: BankkontoEingabe): void {
  pruefeKennung(id)
  pruefeBankkonto(eingabe)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  // Der Zweck ändert sich hier für künftige Buchungen. Erfasste Buchungen
  // tragen ihre Umlagerelevanz selbst und bleiben unberührt — die Vorbelegung
  // ist eine Hilfe beim Erfassen, keine dauerhafte Ableitung.
  const ergebnis = datenbank
    .prepare('UPDATE bankkonto SET bezeichnung = ?, zweck = ? WHERE id = ?')
    .run(eingabe.bezeichnung, eingabe.zweck, id)

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekanntes Bankkonto: ${id}`)
}

/**
 * Alle Bankkonten mit ihrem Stand — der Stand als Summe der Bewegungen und
 * nicht als fortgeschriebene Zahl, die von ihnen abweichen könnte.
 *
 * Bewegungen sind die Buchungen des Kontos mit bekanntem Zahlungstag, die Umbuchungen, die es berühren,
 * und die Vorschüsse, die darauf eingingen — drei Vorgangsarten und nicht eine
 * Buchungstabelle (ADR-0011). Eine Verschiebung auf ein anderes eigenes Konto
 * ist keine Buchung, aber das Geld liegt danach woanders; ein Vorschuss ist
 * kein Aufwand, aber er kommt an. Ein Stand, der eines von beidem verschwiege,
 * stimmte mit keinem Kontoauszug überein.
 *
 * Mit `stichtag` der Stand an jenem Tag einschließlich: die Jahresabrechnung
 * einer vergangenen Periode zeigt, was am 31. Dezember da war, und nicht, was
 * heute da ist. Ohne Stichtag zählt alles — der heutige Stand.
 */
export function liste(datenbank: DatabaseSync, stichtag?: string): readonly Bankkonto[] {
  const bis = stichtag ?? null

  return datenbank
    .prepare(
      `SELECT bankkonto.id, bankkonto.bezeichnung, bankkonto.zweck,
              COALESCE((SELECT SUM(betrag_cent) FROM buchung
                        WHERE bankkonto_id = bankkonto.id AND datum IS NOT NULL
                          AND (? IS NULL OR datum <= ?)), 0)
            + COALESCE((SELECT SUM(betrag_cent) FROM umbuchung
                        WHERE nach_bankkonto_id = bankkonto.id AND (? IS NULL OR datum <= ?)), 0)
            - COALESCE((SELECT SUM(betrag_cent) FROM umbuchung
                        WHERE von_bankkonto_id = bankkonto.id AND (? IS NULL OR datum <= ?)), 0)
            + COALESCE((SELECT SUM(betrag_cent) FROM vorschuss
                        WHERE bankkonto_id = bankkonto.id AND (? IS NULL OR datum <= ?)), 0)
              AS stand_cent
       FROM bankkonto
       ORDER BY bankkonto.id`,
    )
    .all(bis, bis, bis, bis, bis, bis, bis, bis)
    .map((zeile) => ({
      id: Number(zeile['id']),
      bezeichnung: String(zeile['bezeichnung']),
      zweck: zeile['zweck'] as Bankkontozweck,
      standCent: Number(zeile['stand_cent']),
    }))
}

/**
 * Ob eine Erhaltungsrücklage geführt wird, und wenn ja, worauf sie steht: die
 * Summe der Konten dieses Zwecks, oder `null`, wenn es keines gibt.
 *
 * Die Unterscheidung gehört hierher und nicht in die Anzeige: ob eine
 * Gemeinschaft eine Rücklage führt, ist eine fachliche Auskunft, und sie soll
 * nicht an zwei Stellen verschieden beantwortet werden. Gezählt wird aus einer
 * bereits gelesenen Liste — zwei Abfragen könnten zwei Stände sehen.
 */
export function erhaltungsruecklageCent(konten: readonly Bankkonto[]): number | null {
  const eigene = konten.filter(dientDerErhaltungsruecklage)
  if (eigene.length === 0) return null
  return eigene.reduce((bisher, konto) => bisher + konto.standCent, 0)
}

/**
 * Dieselbe Frage für den, der die Konten nicht ohnehin schon gelesen hat: davon
 * hängt ab, ob die Aufstellung einer Periode den Posten der Zuführung zeigt.
 * Wer keine Rücklage führt, soll auch keine leere Zeile dafür sehen.
 */
export function fuehrtErhaltungsruecklage(datenbank: DatabaseSync): boolean {
  return (
    datenbank
      .prepare(`SELECT id FROM bankkonto WHERE zweck = 'erhaltungsruecklage' LIMIT 1`)
      .get() !== undefined
  )
}

function dientDerErhaltungsruecklage(konto: Bankkonto): boolean {
  return konto.zweck === 'erhaltungsruecklage'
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

/** Löscht ein Bankkonto, auf dem keine Buchung, Umbuchung und kein Vorschuss liegt. */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)
  loescheOhneVerweis(datenbank, 'bankkonto', id, 'Das Bankkonto')
}

function pruefeKennung(id: number): void {
  pruefeForm('Bankkonto', [['id', id, 'ganzzahlAbNull']])
}

function pruefeBankkonto(eingabe: BankkontoEingabe): void {
  pruefeForm('Bankkonto', [['bezeichnung', eingabe?.bezeichnung, 'name']])

  if (!zwecke.includes(eingabe.zweck)) {
    throw new Eingabefehler(
      `Bankkonto: unbekannter Zweck „${String(eingabe.zweck)}". Möglich sind ${zwecke.join(', ')}.`,
    )
  }
}
