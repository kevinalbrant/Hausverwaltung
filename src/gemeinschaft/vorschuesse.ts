import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Eigentuemer,
  type Vorschuss,
  type VorschussEingabe,
  type Vorschussuebersicht,
  type Vorschusszeile,
} from './begriffe.ts'
import { eigentuemerliste } from './einheiten.ts'
import {
  grenzen,
  istAngelegt,
  liste as periodenliste,
  pruefeAngelegt,
} from './wirtschaftsperioden.ts'

/**
 * Erfasst, was ein Eigentümer tatsächlich gezahlt hat.
 *
 * Eine Sollstellung entsteht daraus nicht: die Jahresabrechnung ist eine
 * Ist-Rechnung nach Zufluss und Abfluss (ADR-0001). Auch die Periode wird nicht
 * mitgeschrieben — sie folgt aus dem Zahlungsdatum und würde als zweite Angabe
 * nur von ihm abweichen können.
 */
export function erfassen(datenbank: DatabaseSync, eingabe: VorschussEingabe): number {
  pruefeVorschuss(datenbank, eingabe)

  const ergebnis = datenbank
    .prepare('INSERT INTO vorschuss (datum, betrag_cent, eigentuemer_id) VALUES (?, ?, ?)')
    .run(eingabe.datum, eingabe.betragCent, eingabe.eigentuemerId)

  return Number(ergebnis.lastInsertRowid)
}

/**
 * Ändert einen Vorschuss — auch den Eigentümer: eine Zahlung, die dem Falschen
 * zugeordnet wurde, ist genau der Fehler, um dessentwillen diese Aufstellung
 * gelesen wird.
 */
export function aendern(datenbank: DatabaseSync, id: number, eingabe: VorschussEingabe): void {
  pruefeKennung(id)
  pruefeVorschuss(datenbank, eingabe)

  const ergebnis = datenbank
    .prepare('UPDATE vorschuss SET datum = ?, betrag_cent = ?, eigentuemer_id = ? WHERE id = ?')
    .run(eingabe.datum, eingabe.betragCent, eingabe.eigentuemerId, id)

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannter Vorschuss: ${id}`)
}

/** Löscht einen Vorschuss. Ein Tippfehler soll kein Ereignis sein. */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)

  const ergebnis = datenbank.prepare('DELETE FROM vorschuss WHERE id = ?').run(id)
  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannter Vorschuss: ${id}`)
}

/**
 * Die Vorschüsse einer Periode: je Eigentümer die einzelnen Zahlungen und was
 * er insgesamt geleistet hat, dazu die Summe der Periode.
 *
 * Alles in einer Auskunft, weil die Frage, um derentwillen sie gelesen wird —
 * „ist alles eingegangen?" —, sich nur aus allem zusammen beantwortet: die
 * Einzelzahlung erklärt die Summe, und der Eigentümer ohne Zahlung ist der
 * einzige Eintrag, auf den es dabei wirklich ankommt.
 *
 * Ohne Jahresangabe die jüngste Periode; ohne jede Periode eine leere Auskunft,
 * die die Oberfläche anzeigen kann, statt eine Fehlermeldung zu brauchen.
 */
export function uebersicht(datenbank: DatabaseSync, jahr?: number): Vorschussuebersicht {
  const jahre = periodenliste(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null
  const eigentuemer = eigentuemerliste(datenbank)

  if (gezeigt === null) {
    return {
      jahr: null,
      jahre,
      jeEigentuemer: eigentuemer.map((eintrag) => zuZeile(eintrag, [])),
      summeCent: 0,
    }
  }
  pruefeAngelegt(datenbank, gezeigt)

  const gezahlt = nachEigentuemer(lies(datenbank, gezeigt))
  const jeEigentuemer = eigentuemer.map((eintrag) =>
    zuZeile(eintrag, gezahlt.get(eintrag.id) ?? []),
  )

  return {
    jahr: gezeigt,
    jahre,
    jeEigentuemer,
    summeCent: jeEigentuemer.reduce((bisher, zeile) => bisher + zeile.summeCent, 0),
  }
}

function zuZeile(eigentuemer: Eigentuemer, vorschuesse: readonly Vorschuss[]): Vorschusszeile {
  return {
    eigentuemer,
    vorschuesse,
    summeCent: vorschuesse.reduce((bisher, vorschuss) => bisher + vorschuss.betragCent, 0),
  }
}

function nachEigentuemer(
  vorschuesse: readonly Vorschuss[],
): ReadonlyMap<number, readonly Vorschuss[]> {
  const gebuendelt = new Map<number, Vorschuss[]>()
  for (const vorschuss of vorschuesse) {
    const bisher = gebuendelt.get(vorschuss.eigentuemerId)
    if (bisher === undefined) gebuendelt.set(vorschuss.eigentuemerId, [vorschuss])
    else bisher.push(vorschuss)
  }
  return gebuendelt
}

/** Die Zahlungen, deren Datum in die Periode fällt — deren Grenzen einschließlich. */
function lies(datenbank: DatabaseSync, jahr: number): readonly Vorschuss[] {
  return datenbank
    .prepare(
      `SELECT id, datum, betrag_cent, eigentuemer_id
       FROM vorschuss WHERE datum >= ? AND datum <= ? ORDER BY datum, id`,
    )
    .all(...grenzen(jahr))
    .map((zeile) => ({
      id: Number(zeile['id']),
      datum: String(zeile['datum']),
      betragCent: Number(zeile['betrag_cent']),
      eigentuemerId: Number(zeile['eigentuemer_id']),
    }))
}

function pruefeKennung(id: number): void {
  pruefeForm('Vorschuss', [['id', id, 'ganzzahlAbNull']])
}

function pruefeVorschuss(datenbank: DatabaseSync, eingabe: VorschussEingabe): void {
  pruefeForm('Vorschuss', [
    ['datum', eingabe?.datum, 'datum'],
    ['betragCent', eingabe?.betragCent, 'ganzzahlAbNull'],
    ['eigentuemerId', eingabe?.eigentuemerId, 'ganzzahlAbNull'],
  ])

  // Jede Auskunft über Vorschüsse ist die einer Periode. Ein Zahlungsdatum
  // außerhalb jeder angelegten Periode ergäbe deshalb einen Vorschuss, den
  // danach keine Aufstellung mehr zeigt und niemand mehr ändern oder löschen
  // könnte — ein stiller Verlust und genau das, wogegen dieses Programm gebaut
  // ist.
  const jahr = Number(eingabe.datum.slice(0, 4))
  if (!istAngelegt(datenbank, jahr)) {
    throw new Eingabefehler(
      `Vorschuss: der ${eingabe.datum} fällt in keine angelegte Wirtschaftsperiode. Legen Sie ${jahr} zuerst an.`,
    )
  }

  const eigentuemer = datenbank
    .prepare('SELECT id FROM eigentuemer WHERE id = ?')
    .get(eingabe.eigentuemerId)
  if (eigentuemer === undefined) {
    throw new Eingabefehler(`Unbekannter Eigentümer: ${eingabe.eigentuemerId}`)
  }
}
