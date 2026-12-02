import type { DatabaseSync } from 'node:sqlite'

import { liste as bankkontenliste, zweck } from './bankkonten.ts'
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
import { pruefeOffen } from './fassungen.ts'
import {
  liste as periodenliste,
  pruefeGeldbewegungstag,
  pruefeAngelegt,
} from './wirtschaftsperioden.ts'

/**
 * Erfasst, was ein Eigentümer tatsächlich gezahlt hat.
 *
 * Eine Sollstellung entsteht daraus nicht. Das Zuordnungsjahr sagt, für welche
 * Periode die Zahlung bestimmt ist; ein bekannter tatsächlicher Eingangstag
 * bleibt getrennt davon erhalten.
 *
 * Der Vorschuss trägt das Bankkonto, auf dem die Zahlung einging, und zählt auf
 * dessen Stand (ADR-0011) — eine Buchung erzeugt er dabei nicht.
 */
export function erfassen(datenbank: DatabaseSync, eingabe: VorschussEingabe): number {
  pruefeVorschuss(datenbank, eingabe)
  pruefeOffen(datenbank, eingabe.zuordnungsjahr, 'Vorschuss')

  const ergebnis = datenbank
    .prepare(
      `INSERT INTO vorschuss (zuordnungsjahr, datum, betrag_cent, eigentuemer_id, bankkonto_id)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      eingabe.zuordnungsjahr,
      eingabe.datum,
      eingabe.betragCent,
      eingabe.eigentuemerId,
      eingabe.bankkontoId,
    )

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

  // Beide Zuordnungsjahre: eine abgeschlossene Quell- oder Zielperiode darf
  // sich nicht durch eine Verschiebung der Zahlung still verändern.
  pruefeOffen(datenbank, bisherigesZuordnungsjahr(datenbank, id), 'Vorschuss')
  pruefeOffen(datenbank, eingabe.zuordnungsjahr, 'Vorschuss')

  datenbank
    .prepare(
      `UPDATE vorschuss
       SET zuordnungsjahr = ?, datum = ?, betrag_cent = ?, eigentuemer_id = ?, bankkonto_id = ?
       WHERE id = ?`,
    )
    .run(
      eingabe.zuordnungsjahr,
      eingabe.datum,
      eingabe.betragCent,
      eingabe.eigentuemerId,
      eingabe.bankkontoId,
      id,
    )
}

/** Löscht einen Vorschuss. Ein Tippfehler soll kein Ereignis sein. */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)
  pruefeOffen(datenbank, bisherigesZuordnungsjahr(datenbank, id), 'Vorschuss')

  datenbank.prepare('DELETE FROM vorschuss WHERE id = ?').run(id)
}

/** Das Jahr, dem der Vorschuss bisher zugeordnet ist. */
function bisherigesZuordnungsjahr(datenbank: DatabaseSync, id: number): number {
  const zeile = datenbank.prepare('SELECT zuordnungsjahr FROM vorschuss WHERE id = ?').get(id)
  if (zeile === undefined) throw new Eingabefehler(`Unbekannter Vorschuss: ${id}`)

  return Number(zeile['zuordnungsjahr'])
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
  const konten = bankkontenliste(datenbank)

  if (gezeigt === null) {
    return {
      jahr: null,
      jahre,
      jeEigentuemer: eigentuemer.map((eintrag) => zuZeile(eintrag, [])),
      bankkonten: konten,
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
    bankkonten: konten,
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

/** Die Zahlungen, die der Periode zugeordnet sind. */
function lies(datenbank: DatabaseSync, jahr: number): readonly Vorschuss[] {
  return datenbank
    .prepare(
      `SELECT id, zuordnungsjahr, datum, betrag_cent, eigentuemer_id, bankkonto_id
       FROM vorschuss WHERE zuordnungsjahr = ? ORDER BY datum, id`,
    )
    .all(jahr)
    .map((zeile) => ({
      id: Number(zeile['id']),
      zuordnungsjahr: Number(zeile['zuordnungsjahr']),
      datum: zeile['datum'] === null ? null : String(zeile['datum']),
      betragCent: Number(zeile['betrag_cent']),
      eigentuemerId: Number(zeile['eigentuemer_id']),
      bankkontoId: Number(zeile['bankkonto_id']),
    }))
}

function pruefeKennung(id: number): void {
  pruefeForm('Vorschuss', [['id', id, 'ganzzahlAbNull']])
}

function pruefeVorschuss(datenbank: DatabaseSync, eingabe: VorschussEingabe): void {
  pruefeForm('Vorschuss', [
    ['zuordnungsjahr', eingabe?.zuordnungsjahr, 'ganzzahlAbNull'],
    // Mit Vorzeichen: ein negativer Betrag ist die Erstattung eines Guthabens
    // an den Eigentümer und derselbe Vorgang in der Gegenrichtung.
    ['betragCent', eingabe?.betragCent, 'ganzzahl'],
    ['eigentuemerId', eingabe?.eigentuemerId, 'ganzzahlAbNull'],
    ['bankkontoId', eingabe?.bankkontoId, 'ganzzahlAbNull'],
  ])
  pruefeAngelegt(datenbank, eingabe.zuordnungsjahr)

  if (eingabe.datum !== null) {
    pruefeForm('Vorschuss', [['datum', eingabe.datum, 'datum']])
    pruefeGeldbewegungstag('Vorschuss', eingabe.datum)
  }

  const eigentuemer = datenbank
    .prepare('SELECT id FROM eigentuemer WHERE id = ?')
    .get(eingabe.eigentuemerId)
  if (eigentuemer === undefined) {
    throw new Eingabefehler(`Unbekannter Eigentümer: ${eingabe.eigentuemerId}`)
  }

  // Ein unbekanntes Konto soll als solches benannt werden und nicht als
  // Fremdschlüsselverstoß, den niemand lesen kann — wie bei der Umbuchung.
  zweck(datenbank, eingabe.bankkontoId)
}
