import type { DatabaseSync } from 'node:sqlite'

import { loescheOhneVerweis } from '../datenbank/datenbank.ts'
import {
  Eingabefehler,
  pruefeForm,
  type Bankkonto,
  type BankkontoAnlageEingabe,
  type BankkontoEingabe,
  type Bankkontozweck,
} from './begriffe.ts'

const zwecke: readonly Bankkontozweck[] = ['bewirtschaftung', 'erhaltungsruecklage']

export function anlegen(datenbank: DatabaseSync, eingabe: BankkontoAnlageEingabe): number {
  pruefeBankkonto(eingabe, true)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  const ergebnis = datenbank
    .prepare(
      'INSERT INTO bankkonto (bezeichnung, zweck, anfangsbestand_cent, anfangsjahr) VALUES (?, ?, ?, ?)',
    )
    .run(
      eingabe.bezeichnung,
      eingabe.zweck,
      eingabe.anfangsbestandCent ?? null,
      eingabe.anfangsjahr ?? null,
    )

  return Number(ergebnis.lastInsertRowid)
}

export function aendern(datenbank: DatabaseSync, id: number, eingabe: BankkontoEingabe): void {
  pruefeKennung(id)
  pruefeBankkonto(eingabe)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  const bisher = datenbank
    .prepare('SELECT anfangsbestand_cent, anfangsjahr FROM bankkonto WHERE id = ?')
    .get(id)
  if (bisher === undefined) throw new Eingabefehler(`Unbekanntes Bankkonto: ${id}`)
  const anfangsbestandCent = eingabe.anfangsbestandCent ?? nullableCent(bisher['anfangsbestand_cent'])
  const anfangsjahr = eingabe.anfangsjahr ?? nullableCent(bisher['anfangsjahr'])

  // Der Zweck ändert sich hier für künftige Buchungen. Erfasste Buchungen
  // tragen ihre Umlagerelevanz selbst und bleiben unberührt — die Vorbelegung
  // ist eine Hilfe beim Erfassen, keine dauerhafte Ableitung.
  const ergebnis = datenbank
    .prepare(
      'UPDATE bankkonto SET bezeichnung = ?, zweck = ?, anfangsbestand_cent = ?, anfangsjahr = ? WHERE id = ?',
    )
    .run(eingabe.bezeichnung, eingabe.zweck, anfangsbestandCent, anfangsjahr, id)

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekanntes Bankkonto: ${id}`)
}

/**
 * Alle Bankkonten mit ihrem berechneten Stand: Anfangsbestand plus Bewegungen
 * seit dem Eröffnungsjahr.
 *
 * Bewegungen sind die datierten und undatierten Buchungen des Kontos, die
 * Umbuchungen, die es berühren, und die Vorschüsse, die darauf eingingen — drei Vorgangsarten und nicht eine
 * Buchungstabelle (ADR-0011). Eine Verschiebung auf ein anderes eigenes Konto
 * ist keine Buchung, aber das Geld liegt danach woanders; ein Vorschuss ist
 * kein Aufwand, aber er kommt an. Ein Stand, der eines von beidem verschwiege,
 * wäre um diese Geldbewegung unvollständig.
 *
 * Mit `stichtag` der Stand an jenem Tag einschließlich: die Jahresabrechnung
 * einer vergangenen Periode zeigt, was am 31. Dezember da war, und nicht, was
 * heute da ist. Ohne Stichtag zählt alles — der heutige Stand.
 */
export function liste(datenbank: DatabaseSync, stichtag?: string): readonly Bankkonto[] {
  const jahr = stichtag === undefined ? null : Number(stichtag.slice(0, 4))
  return datenbank
    .prepare(
      'SELECT id, bezeichnung, zweck, anfangsbestand_cent, anfangsjahr FROM bankkonto ORDER BY id',
    )
    .all()
    .map((zeile) => ({
      id: Number(zeile['id']),
      bezeichnung: String(zeile['bezeichnung']),
      zweck: zeile['zweck'] as Bankkontozweck,
      anfangsbestandCent: nullableCent(zeile['anfangsbestand_cent']),
      anfangsjahr: zeile['anfangsjahr'] === null ? null : Number(zeile['anfangsjahr']),
      standCent:
        zeile['anfangsbestand_cent'] === null || zeile['anfangsjahr'] === null
          ? bewegungenZwischen(datenbank, Number(zeile['id']), 1, stichtag === undefined ? 9999 : Number(stichtag.slice(0, 4)), stichtag)
          : Number(zeile['anfangsbestand_cent']) + bewegungenZwischen(
              datenbank,
              Number(zeile['id']),
              Number(zeile['anfangsjahr']),
              stichtag === undefined ? 9999 : Number(stichtag.slice(0, 4)),
              stichtag,
            ),
    }))
    .filter((konto) => jahr === null || konto.anfangsjahr === null || konto.anfangsjahr <= jahr)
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
  if (eigene.some((konto) => konto.anfangsbestandCent === null || konto.anfangsjahr === null)) return null
  return eigene.reduce((bisher, konto) => bisher + konto.standCent!, 0)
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

function pruefeBankkonto(eingabe: BankkontoEingabe, bestandPflicht = false): void {
  pruefeForm('Bankkonto', [['bezeichnung', eingabe?.bezeichnung, 'name']])

  if (
    bestandPflicht &&
    (eingabe.anfangsbestandCent === undefined || eingabe.anfangsjahr === undefined)
  ) {
    throw new Eingabefehler('Bankkonto: bitte den Anfangsbestand angeben.')
  }
  if ((eingabe.anfangsbestandCent === undefined) !== (eingabe.anfangsjahr === undefined)) {
    throw new Eingabefehler('Bankkonto: Anfangsbestand und Anfangsjahr bitte gemeinsam angeben.')
  }
  if (eingabe.anfangsbestandCent !== undefined && eingabe.anfangsjahr !== undefined) {
    pruefeForm('Bankkonto', [
      ['anfangsbestandCent', eingabe.anfangsbestandCent, 'ganzzahl'],
      ['anfangsjahr', eingabe.anfangsjahr, 'ganzzahlAbNull'],
    ])
    if (eingabe.anfangsjahr < 1000 || eingabe.anfangsjahr > 9999) {
      throw new Eingabefehler('Bankkonto: das Anfangsjahr muss vierstellig sein.')
    }
  }

  if (!zwecke.includes(eingabe.zweck)) {
    throw new Eingabefehler(
      `Bankkonto: unbekannter Zweck „${String(eingabe.zweck)}". Möglich sind ${zwecke.join(', ')}.`,
    )
  }
}

/** Alle Bewegungen zwischen dem Eröffnungsjahr und dem Stichtag, einschließlich. */
export function bewegungenZwischen(
  datenbank: DatabaseSync,
  bankkontoId: number,
  vonJahr: number,
  bisJahr: number,
  stichtag?: string,
): number {
  const zeile = datenbank
    .prepare(
      `SELECT
         COALESCE((SELECT SUM(betrag_cent) FROM buchung
                   WHERE bankkonto_id = ?
                     AND (CASE WHEN datum IS NULL THEN zuordnungsjahr ELSE CAST(substr(datum, 1, 4) AS INTEGER) END) BETWEEN ? AND ?
                     AND (datum IS NULL OR ? IS NULL OR datum <= ?)), 0)
       + COALESCE((SELECT SUM(betrag_cent) FROM umbuchung
                   WHERE nach_bankkonto_id = ? AND CAST(substr(datum, 1, 4) AS INTEGER) BETWEEN ? AND ?
                     AND (? IS NULL OR datum <= ?)), 0)
       - COALESCE((SELECT SUM(betrag_cent) FROM umbuchung
                   WHERE von_bankkonto_id = ? AND CAST(substr(datum, 1, 4) AS INTEGER) BETWEEN ? AND ?
                     AND (? IS NULL OR datum <= ?)), 0)
       + COALESCE((SELECT SUM(betrag_cent) FROM vorschuss
                   WHERE bankkonto_id = ? AND zuordnungsjahr BETWEEN ? AND ?), 0) AS betrag_cent`,
    )
    .get(
      bankkontoId, vonJahr, bisJahr, stichtag ?? null, stichtag ?? null,
      bankkontoId, vonJahr, bisJahr, stichtag ?? null, stichtag ?? null,
      bankkontoId, vonJahr, bisJahr, stichtag ?? null, stichtag ?? null,
      bankkontoId, vonJahr, bisJahr,
    )
  return Number(zeile?.['betrag_cent'] ?? 0)
}

function nullableCent(wert: unknown): number | null {
  return wert === null || wert === undefined ? null : Number(wert)
}
