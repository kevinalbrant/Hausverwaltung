import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  pruefeJaNeinFallsAngegeben,
  type Kostenart,
  type KostenartEingabe,
  type Kostenartenuebersicht,
} from './begriffe.ts'
import { betriebskostenkatalog, vorbelegung } from './betriebskostenkatalog.ts'

export function anlegen(datenbank: DatabaseSync, eingabe: KostenartEingabe): number {
  pruefeKostenart(eingabe)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  const ergebnis = mitEindeutigemNamen(eingabe.bezeichnung, () =>
    datenbank
      .prepare('INSERT INTO kostenart (bezeichnung, umlagefaehig) VALUES (?, ?)')
      .run(eingabe.bezeichnung, gesetzt(eingabe) ?? (vorbelegung(eingabe.bezeichnung) ? 1 : 0)),
  )

  return Number(ergebnis.lastInsertRowid)
}

export function aendern(datenbank: DatabaseSync, id: number, eingabe: KostenartEingabe): void {
  pruefeKennung(id)
  pruefeKostenart(eingabe)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  // Bleibt die Angabe aus, bleibt der gespeicherte Wert stehen. Der Katalog
  // belegt nur beim Anlegen vor — ein Umbenennen dürfte eine überschriebene
  // Umlagefähigkeit sonst stillschweigend auf die gesetzliche Regel
  // zurücksetzen.
  const ergebnis = mitEindeutigemNamen(eingabe.bezeichnung, () =>
    datenbank
      .prepare(
        `UPDATE kostenart
         SET bezeichnung = ?, umlagefaehig = COALESCE(?, umlagefaehig)
         WHERE id = ?`,
      )
      .run(eingabe.bezeichnung, gesetzt(eingabe), id),
  )

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannte Kostenart: ${id}`)
}

/** Die Angabe der verwaltenden Person als Spaltenwert, oder `null`, wo sie fehlt. */
function gesetzt(eingabe: KostenartEingabe): number | null {
  if (eingabe.umlagefaehig === undefined) return null
  return eingabe.umlagefaehig ? 1 : 0
}

/**
 * Übersetzt den Namensanstoß der Datenbank in einen `Eingabefehler`. Zwei
 * Kostenarten desselben Namens wären in jeder Aufstellung nicht auseinander zu
 * halten — die Ausgaben verteilten sich stillschweigend auf beide.
 */
function mitEindeutigemNamen<T>(bezeichnung: string, schreiben: () => T): T {
  try {
    return schreiben()
  } catch (fehler) {
    if (!istNamensdopplung(fehler)) throw fehler
    throw new Eingabefehler(`Es gibt bereits eine Kostenart „${bezeichnung}".`)
  }
}

function istNamensdopplung(fehler: unknown): boolean {
  return fehler instanceof Error && fehler.message.includes('kostenart.bezeichnung')
}

/**
 * Löscht eine Kostenart, auf die nichts verweist.
 *
 * Wer schon gebucht hat, kann die Einordnung dieser Buchung nicht mehr
 * fortnehmen — dann bliebe eine Ausgabe ohne Kostenart und die Abrechnung
 * verlöre eine Position, ohne dass eine Summe das anzeigt. Wen sie stört, der
 * benennt sie um.
 *
 * Die Prüfung fällt der Datenbank zu, deren Fremdschlüssel jeden Verweis
 * kennen — auch die, die erst spätere Migrationen mitbringen. Eine hier
 * gepflegte Liste der verweisenden Tabellen würde genau dann veralten, wenn
 * niemand daran denkt.
 */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)

  let ergebnis
  try {
    ergebnis = datenbank.prepare('DELETE FROM kostenart WHERE id = ?').run(id)
  } catch (fehler) {
    if (!istFremdschluesselverstoss(fehler)) throw fehler
    throw new Eingabefehler(
      `Die Kostenart ${id} ist nicht löschbar, weil bereits Buchungen auf sie verweisen.`,
    )
  }

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannte Kostenart: ${id}`)
}

function istFremdschluesselverstoss(fehler: unknown): boolean {
  return fehler instanceof Error && fehler.message.includes('FOREIGN KEY constraint failed')
}

/**
 * Die Kostenarten samt dem Katalog, aus dem sich neue anlegen lassen — alles in
 * einer Auskunft, weil beides zusammen gebraucht wird und nichts davon ohne das
 * andere eine Entscheidung trägt.
 */
export function uebersicht(datenbank: DatabaseSync): Kostenartenuebersicht {
  return { kostenarten: liste(datenbank), betriebskostenkatalog }
}

/** Die Kostenarten in stabiler Reihenfolge — auch die Buchungen brauchen sie. */
export function liste(datenbank: DatabaseSync): readonly Kostenart[] {
  return datenbank
    .prepare('SELECT id, bezeichnung, umlagefaehig FROM kostenart ORDER BY id')
    .all()
    .map((zeile) => ({
      id: Number(zeile['id']),
      bezeichnung: String(zeile['bezeichnung']),
      umlagefaehig: zeile['umlagefaehig'] === 1,
    }))
}

function pruefeKennung(id: number): void {
  pruefeForm('Kostenart', [['id', id, 'ganzzahlAbNull']])
}

function pruefeKostenart(eingabe: KostenartEingabe): void {
  pruefeForm('Kostenart', [['bezeichnung', eingabe?.bezeichnung, 'name']])
  pruefeJaNeinFallsAngegeben('Kostenart', 'umlagefaehig', eingabe?.umlagefaehig)
}
