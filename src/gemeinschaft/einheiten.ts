import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Eigentuemer,
  type EigentuemerEingabe,
  type Einheit,
  type EinheitEingabe,
  type Einheitenuebersicht,
} from './begriffe.ts'
import { miteigentumsanteileGesamt } from './stammdaten.ts'

export function eigentuemerAnlegen(datenbank: DatabaseSync, eingabe: EigentuemerEingabe): number {
  pruefeEigentuemer(eingabe)

  const ergebnis = datenbank
    .prepare('INSERT INTO eigentuemer (name, strasse, plz, ort) VALUES (?, ?, ?, ?)')
    .run(eingabe.name, eingabe.anschrift.strasse, eingabe.anschrift.plz, eingabe.anschrift.ort)

  return Number(ergebnis.lastInsertRowid)
}

export function eigentuemerAendern(
  datenbank: DatabaseSync,
  id: number,
  eingabe: EigentuemerEingabe,
): void {
  pruefeKennung('Eigentümer', id)
  pruefeEigentuemer(eingabe)

  const ergebnis = datenbank
    .prepare('UPDATE eigentuemer SET name = ?, strasse = ?, plz = ?, ort = ? WHERE id = ?')
    .run(eingabe.name, eingabe.anschrift.strasse, eingabe.anschrift.plz, eingabe.anschrift.ort, id)

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannter Eigentümer: ${id}`)
}

/** Alle Eigentümer in stabiler Reihenfolge — der, in der sie angelegt wurden. */
export function eigentuemerliste(datenbank: DatabaseSync): readonly Eigentuemer[] {
  return datenbank
    .prepare('SELECT id, name, strasse, plz, ort FROM eigentuemer ORDER BY id')
    .all()
    .map(zuEigentuemer)
}

export function einheitAnlegen(datenbank: DatabaseSync, eingabe: EinheitEingabe): number {
  pruefeEinheit(datenbank, eingabe)

  const ergebnis = datenbank
    .prepare(
      `INSERT INTO einheit (bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter, eigentuemer_id)
       VALUES (?, ?, ?, ?)`,
    )
    .run(
      eingabe.bezeichnung,
      eingabe.miteigentumsanteil,
      eingabe.wohnflaecheQuadratdezimeter,
      eingabe.eigentuemerId,
    )

  return Number(ergebnis.lastInsertRowid)
}

export function einheitAendern(datenbank: DatabaseSync, id: number, eingabe: EinheitEingabe): void {
  pruefeKennung('Einheit', id)
  pruefeEinheit(datenbank, eingabe)

  const ergebnis = datenbank
    .prepare(
      `UPDATE einheit
       SET bezeichnung = ?, miteigentumsanteil = ?, wohnflaeche_quadratdezimeter = ?, eigentuemer_id = ?
       WHERE id = ?`,
    )
    .run(
      eingabe.bezeichnung,
      eingabe.miteigentumsanteil,
      eingabe.wohnflaecheQuadratdezimeter,
      eingabe.eigentuemerId,
      id,
    )

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannte Einheit: ${id}`)
}

/**
 * Die Einheiten samt Eigentümern und der Vergleich ihrer Miteigentumsanteile
 * mit dem hinterlegten Gesamtwert — alles in einer Auskunft, weil die Summe
 * ohne die Liste nichts erklärt und die Liste ohne die Summe den Tippfehler
 * verbirgt, um dessentwillen sie gelesen wird.
 */
export function uebersicht(datenbank: DatabaseSync): Einheitenuebersicht {
  const einheiten = datenbank
    .prepare(
      `SELECT einheit.id, einheit.bezeichnung, einheit.miteigentumsanteil,
              einheit.wohnflaeche_quadratdezimeter,
              eigentuemer.id AS eigentuemer_id, eigentuemer.name, eigentuemer.strasse,
              eigentuemer.plz, eigentuemer.ort
       FROM einheit JOIN eigentuemer ON eigentuemer.id = einheit.eigentuemer_id
       ORDER BY einheit.id`,
    )
    .all()
    .map(zuEinheit)

  const summe = einheiten.reduce((bisher, einheit) => bisher + einheit.miteigentumsanteil, 0)
  const gesamt = miteigentumsanteileGesamt(datenbank)

  return {
    einheiten,
    eigentuemer: eigentuemerliste(datenbank),
    miteigentumsanteileSumme: summe,
    miteigentumsanteileGesamt: gesamt,
    miteigentumsanteileWeichenAb: gesamt !== null && gesamt !== summe,
  }
}

function pruefeKennung(was: string, id: number): void {
  pruefeForm(was, [['id', id, 'ganzzahlAbNull']])
}

function pruefeEigentuemer(eingabe: EigentuemerEingabe): void {
  pruefeForm('Eigentümer', [
    ['name', eingabe?.name, 'text'],
    ['anschrift.strasse', eingabe?.anschrift?.strasse, 'text'],
    ['anschrift.plz', eingabe?.anschrift?.plz, 'text'],
    ['anschrift.ort', eingabe?.anschrift?.ort, 'text'],
  ])
}

function pruefeEinheit(datenbank: DatabaseSync, eingabe: EinheitEingabe): void {
  pruefeForm('Einheit', [
    ['bezeichnung', eingabe?.bezeichnung, 'text'],
    ['miteigentumsanteil', eingabe?.miteigentumsanteil, 'ganzzahlAbNull'],
    ['wohnflaecheQuadratdezimeter', eingabe?.wohnflaecheQuadratdezimeter, 'ganzzahlAbNull'],
    ['eigentuemerId', eingabe?.eigentuemerId, 'ganzzahlAbNull'],
  ])

  const eigentuemer = datenbank
    .prepare('SELECT id FROM eigentuemer WHERE id = ?')
    .get(eingabe.eigentuemerId)
  if (eigentuemer === undefined) {
    throw new Eingabefehler(`Unbekannter Eigentümer: ${eingabe.eigentuemerId}`)
  }
}

type Zeile = Record<string, unknown>

function zuEigentuemer(zeile: Zeile): Eigentuemer {
  return {
    id: Number(zeile['id']),
    name: String(zeile['name']),
    anschrift: {
      strasse: String(zeile['strasse']),
      plz: String(zeile['plz']),
      ort: String(zeile['ort']),
    },
  }
}

function zuEinheit(zeile: Zeile): Einheit {
  return {
    id: Number(zeile['id']),
    bezeichnung: String(zeile['bezeichnung']),
    miteigentumsanteil: Number(zeile['miteigentumsanteil']),
    wohnflaecheQuadratdezimeter: Number(zeile['wohnflaeche_quadratdezimeter']),
    eigentuemer: zuEigentuemer({ ...zeile, id: zeile['eigentuemer_id'] }),
  }
}
