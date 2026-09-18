import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Eigentuemer,
  type EigentuemerEingabe,
  type EigentuemerwechselEingabe,
  type Eigentumszuordnung,
  type Einheit,
  type EinheitEingabe,
  type Einheitenuebersicht,
} from './begriffe.ts'
import { loescheOhneVerweis } from '../datenbank/datenbank.ts'
import { heute } from '../darstellung/format.ts'
import { pruefeOffenAb } from './fassungen.ts'
import { miteigentumsanteileGesamt } from './stammdaten.ts'
import { grenzen, istKalenderjahr, schreibeInEinemZug } from './wirtschaftsperioden.ts'

/**
 * Die Einheiten des Hauses, ihre Eigentümer und die datierte Zuordnung zwischen
 * beiden.
 *
 * Wem eine Einheit gehört, ist keine Angabe an ihr, sondern eine Folge von
 * Abschnitten: verkauft ein Eigentümer, tritt ab dem Stichtag der nächste an
 * seine Stelle, ohne dass der vorige verschwindet. Nur so bleibt eine Auskunft
 * über ein vergangenes Jahr eine Auskunft über dieses Jahr.
 */

/**
 * Der Stichtag der ersten Zuordnung einer Einheit — „seit jeher".
 *
 * Wann sie ihrem ersten Eigentümer zugefallen ist, weiß die Verwaltung nicht;
 * der Bestand beginnt mit dem Tag, an dem er erfasst wurde. Ein Datum vor jedem
 * denkbaren Stichtag sagt das, ohne einen Tag zu erfinden — und sichert zu, dass
 * jede Abfrage einen Eigentümer findet, auch die nach einem Jahr vor der
 * Erfassung. Nach außen heißt dieser Tag `null`.
 */
const seitJeher = '0001-01-01'

export function eigentuemerAnlegen(datenbank: DatabaseSync, eingabe: EigentuemerEingabe): number {
  pruefeEigentuemer(eingabe)
  eingabe = { ...eingabe, name: eingabe.name.trim() }

  const ergebnis = datenbank
    .prepare('INSERT INTO eigentuemer (name, strasse, plz, ort) VALUES (?, ?, ?, ?)')
    .run(eingabe.name, eingabe.anschrift.strasse, eingabe.anschrift.plz, eingabe.anschrift.ort)

  return Number(ergebnis.lastInsertRowid)
}

/** Löscht einen Eigentümer, dem keine Einheit gehört und von dem kein Vorschuss erfasst ist. */
export function eigentuemerLoeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung('Eigentümer', id)
  loescheOhneVerweis(datenbank, 'eigentuemer', id, 'Der Eigentümer')
}

/**
 * Löscht eine Einheit, auf die nichts verweist. Ihre Eigentumszuordnungen sterben
 * mit ihr und zählen nicht als Verweis (ADR-0014).
 */
export function einheitLoeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung('Einheit', id)
  loescheOhneVerweis(
    datenbank,
    'einheit',
    id,
    'Die Einheit',
    'DELETE FROM eigentumszuordnung WHERE einheit_id = ?',
  )
}

export function eigentuemerAendern(
  datenbank: DatabaseSync,
  id: number,
  eingabe: EigentuemerEingabe,
): void {
  pruefeKennung('Eigentümer', id)
  pruefeEigentuemer(eingabe)
  eingabe = { ...eingabe, name: eingabe.name.trim() }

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

/**
 * Legt eine Einheit an. Der angegebene Eigentümer wird ihr erster: die Zuordnung
 * beginnt vor jedem denkbaren Stichtag, damit auch eine Abrechnung über ein
 * zurückliegendes Jahr einen Adressaten hat.
 */
export function einheitAnlegen(datenbank: DatabaseSync, eingabe: EinheitEingabe): number {
  pruefeEinheit(datenbank, eingabe)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  let id = 0
  schreibeInEinemZug(datenbank, `Unbekannter Eigentümer: ${eingabe.eigentuemerId}`, () => {
    const ergebnis = datenbank
      .prepare(
        `INSERT INTO einheit (bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
         VALUES (?, ?, ?)`,
      )
      .run(eingabe.bezeichnung, eingabe.miteigentumsanteil, eingabe.wohnflaecheQuadratdezimeter)

    id = Number(ergebnis.lastInsertRowid)
    datenbank
      .prepare(
        'INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id) VALUES (?, ?, ?)',
      )
      .run(id, seitJeher, eingabe.eigentuemerId)
  })

  return id
}

/**
 * Ändert die Stammdaten einer Einheit — und mit ihrem Eigentümer den **ersten**
 * der Folge, nicht den heutigen.
 *
 * Das ist die Korrektur eines Tippfehlers und kein Verkauf: dafür gibt es
 * `eigentuemerwechselErfassen`. Wer hier den heutigen Eigentümer einträgt,
 * schriebe ihn in jede Abrechnung zurück, die es von dieser Einheit gibt.
 */
export function einheitAendern(datenbank: DatabaseSync, id: number, eingabe: EinheitEingabe): void {
  pruefeKennung('Einheit', id)
  pruefeEinheit(datenbank, eingabe)
  eingabe = { ...eingabe, bezeichnung: eingabe.bezeichnung.trim() }

  schreibeInEinemZug(datenbank, `Unbekannter Eigentümer: ${eingabe.eigentuemerId}`, () => {
    const ergebnis = datenbank
      .prepare(
        `UPDATE einheit
         SET bezeichnung = ?, miteigentumsanteil = ?, wohnflaeche_quadratdezimeter = ?
         WHERE id = ?`,
      )
      .run(eingabe.bezeichnung, eingabe.miteigentumsanteil, eingabe.wohnflaecheQuadratdezimeter, id)

    if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannte Einheit: ${id}`)

    datenbank
      .prepare('UPDATE eigentumszuordnung SET eigentuemer_id = ? WHERE einheit_id = ? AND ab_datum = ?')
      .run(eingabe.eigentuemerId, id, seitJeher)
  })
}

/**
 * Erfasst einen Eigentümerwechsel: ab dem Stichtag gehört die Einheit dem
 * genannten Eigentümer.
 *
 * Ein zweiter Wechsel zum selben Stichtag ersetzt den ersten — er sagt dasselbe
 * noch einmal und meint eine Korrektur, nicht einen zweiten Verkauf am selben
 * Tag.
 *
 * Keine abgeschlossene Periode ab dem Stichtag darf im Weg stehen: der Wechsel
 * gilt nicht nur in seinem Jahr, sondern in jedem folgenden, und die Anzeige
 * eines abgerechneten Jahres soll sich nachträglich nicht verschieben. Wer einen
 * Wechsel zu spät erfährt, öffnet die betroffene Periode mit einem Kommentar —
 * der erneute Abschluss erzeugt dann eine neue Fassung, während die alte ihren
 * damaligen Adressaten behält (ADR-0005).
 */
export function eigentuemerwechselErfassen(
  datenbank: DatabaseSync,
  eingabe: EigentuemerwechselEingabe,
): void {
  pruefeForm('Eigentümerwechsel', [
    ['einheitId', eingabe?.einheitId, 'ganzzahlAbNull'],
    ['eigentuemerId', eingabe?.eigentuemerId, 'ganzzahlAbNull'],
    ['ab', eingabe?.ab, 'datum'],
  ])
  pruefeStichtag(eingabe.ab)
  pruefeOffenAb(datenbank, eingabe.ab, 'Eigentümerwechsel')

  schreibeInEinemZug(
    datenbank,
    `Eigentümerwechsel: Einheit ${eingabe.einheitId} oder Eigentümer ${eingabe.eigentuemerId} gibt es nicht.`,
    () => {
      datenbank
        .prepare(
          `INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id) VALUES (?, ?, ?)
           ON CONFLICT (einheit_id, ab_datum) DO UPDATE SET eigentuemer_id = excluded.eigentuemer_id`,
        )
        .run(eingabe.einheitId, eingabe.ab, eingabe.eigentuemerId)
    },
  )
}

/**
 * Nimmt einen erfassten Wechsel zurück — ab dem Stichtag gilt danach wieder,
 * was davor galt.
 *
 * Die erste Zuordnung einer Einheit lässt sich so nicht entfernen: ohne sie
 * gehörte die Einheit niemandem, und jede Abrechnung über sie verlöre ihren
 * Adressaten. Sie wird über `einheitAendern` berichtigt.
 *
 * Abgeschlossene Perioden ab dem Stichtag stehen im Weg, wie beim Erfassen: das
 * Zurücknehmen verschiebt dieselbe Anzeige in die andere Richtung.
 */
export function eigentuemerwechselLoeschen(
  datenbank: DatabaseSync,
  einheitId: number,
  ab: string,
): void {
  pruefeForm('Eigentümerwechsel', [
    ['einheitId', einheitId, 'ganzzahlAbNull'],
    ['ab', ab, 'datum'],
  ])
  pruefeOffenAb(datenbank, ab, 'Eigentümerwechsel zurücknehmen')

  const ergebnis = datenbank
    .prepare('DELETE FROM eigentumszuordnung WHERE einheit_id = ? AND ab_datum = ? AND ab_datum <> ?')
    .run(einheitId, ab, seitJeher)

  if (ergebnis.changes === 0) {
    throw new Eingabefehler(
      `Zur Einheit ${einheitId} ist zum ${ab} kein Eigentümerwechsel erfasst.`,
    )
  }
}

/**
 * Die Einheiten samt Eigentümern und der Vergleich ihrer Miteigentumsanteile
 * mit dem hinterlegten Gesamtwert — alles in einer Auskunft, weil die Summe
 * ohne die Liste nichts erklärt und die Liste ohne die Summe den Tippfehler
 * verbirgt, um dessentwillen sie gelesen wird.
 *
 * `stichtag` sagt, für welchen Tag die Eigentümer gelten sollen; ohne ihn gilt
 * heute. Die Eigentümerfolge kommt vollständig mit: wer einen Wechsel erfassen
 * will, braucht sie, und ein zweiter Abruf sähe womöglich einen anderen Stand.
 */
export function uebersicht(datenbank: DatabaseSync, stichtag?: string): Einheitenuebersicht {
  const tag = stichtag ?? heute()
  pruefeForm('Einheitenübersicht', [['stichtag', tag, 'datum']])

  const einheiten = einheitenAm(datenbank, tag)
  const summe = einheiten.reduce((bisher, einheit) => bisher + einheit.miteigentumsanteil, 0)
  const gesamt = miteigentumsanteileGesamt(datenbank)

  return {
    stichtag: tag,
    einheiten,
    zuordnungen: zuordnungen(datenbank),
    eigentuemer: eigentuemerliste(datenbank),
    miteigentumsanteileSumme: summe,
    miteigentumsanteileGesamt: gesamt,
    miteigentumsanteileWeichenAb: gesamt !== null && gesamt !== summe,
  }
}

/**
 * Die Einheiten mit dem Eigentümer, der am letzten Tag der Periode für sie
 * zuständig war — dem, an den ihre Abrechnung geht.
 *
 * Das Periodenende und nicht der Erfassungstag: wer im Juni verkauft, bekommt
 * die Abrechnung des Jahres nicht mehr. Ohne Periode gilt heute; dann gibt es
 * noch nichts abzurechnen, und die Anzeige will den aktuellen Stand sehen.
 */
export function einheitenDerPeriode(
  datenbank: DatabaseSync,
  jahr: number | null,
): readonly Einheit[] {
  return einheitenAm(datenbank, jahr === null ? heute() : grenzen(jahr)[1])
}

/**
 * Die Einheiten mit dem Eigentümer, der an diesem Tag für sie zuständig war:
 * die jüngste Zuordnung, die an ihm schon galt.
 */
function einheitenAm(datenbank: DatabaseSync, tag: string): readonly Einheit[] {
  return datenbank
    .prepare(
      `SELECT einheit.id, einheit.bezeichnung, einheit.miteigentumsanteil,
              einheit.wohnflaeche_quadratdezimeter,
              eigentuemer.id AS eigentuemer_id, eigentuemer.name, eigentuemer.strasse,
              eigentuemer.plz, eigentuemer.ort
       FROM einheit
       JOIN eigentumszuordnung ON eigentumszuordnung.einheit_id = einheit.id
         AND eigentumszuordnung.ab_datum = (
           SELECT MAX(ab_datum) FROM eigentumszuordnung
           WHERE einheit_id = einheit.id AND ab_datum <= ?
         )
       JOIN eigentuemer ON eigentuemer.id = eigentumszuordnung.eigentuemer_id
       ORDER BY einheit.id`,
    )
    .all(tag)
    .map(zuEinheit)
}

/** Die vollständige Eigentümerfolge aller Einheiten, je Einheit nach Stichtag. */
function zuordnungen(datenbank: DatabaseSync): readonly Eigentumszuordnung[] {
  return datenbank
    .prepare(
      `SELECT eigentumszuordnung.einheit_id, eigentumszuordnung.ab_datum,
              eigentuemer.id, eigentuemer.name, eigentuemer.strasse, eigentuemer.plz, eigentuemer.ort
       FROM eigentumszuordnung
       JOIN eigentuemer ON eigentuemer.id = eigentumszuordnung.eigentuemer_id
       ORDER BY eigentumszuordnung.einheit_id, eigentumszuordnung.ab_datum`,
    )
    .all()
    .map((zeile) => ({
      einheitId: Number(zeile['einheit_id']),
      ab: String(zeile['ab_datum']) === seitJeher ? null : String(zeile['ab_datum']),
      eigentuemer: zuEigentuemer(zeile),
    }))
}

function pruefeKennung(was: string, id: number): void {
  pruefeForm(was, [['id', id, 'ganzzahlAbNull']])
}

/**
 * Ein Stichtag, den es als Tag eines Verkaufs geben kann — gemessen an
 * denselben Grenzen wie ein Kalenderjahr. Sie halten damit zugleich den Tag der
 * ersten Zuordnung außer Reichweite, der kein erfasster Wechsel ist.
 */
function pruefeStichtag(ab: string): void {
  if (!istKalenderjahr(Number(ab.slice(0, 4)))) {
    throw new Eingabefehler(`Eigentümerwechsel: ${ab} ist kein Stichtag.`)
  }
}

function pruefeEigentuemer(eingabe: EigentuemerEingabe): void {
  pruefeForm('Eigentümer', [
    ['name', eingabe?.name, 'name'],
    ['anschrift.strasse', eingabe?.anschrift?.strasse, 'text'],
    ['anschrift.plz', eingabe?.anschrift?.plz, 'text'],
    ['anschrift.ort', eingabe?.anschrift?.ort, 'text'],
  ])
}

function pruefeEinheit(datenbank: DatabaseSync, eingabe: EinheitEingabe): void {
  pruefeForm('Einheit', [
    ['bezeichnung', eingabe?.bezeichnung, 'name'],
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
