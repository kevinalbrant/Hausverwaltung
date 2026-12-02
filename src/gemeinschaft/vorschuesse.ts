import type { DatabaseSync } from 'node:sqlite'

import { liste as bankkontenliste, zweck } from './bankkonten.ts'
import {
  Eingabefehler,
  pruefeForm,
  type Eigentuemer,
  type Vorschuss,
  type VorschussEingabe,
  type VorschussStapelEingabe,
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
      `INSERT INTO vorschuss (
         zuordnungsjahr, zuordnungsmonat, datum, betrag_cent, eigentuemer_id, bankkonto_id
       ) VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      eingabe.zuordnungsjahr,
      eingabe.zuordnungsmonat ?? null,
      eingabe.datum,
      eingabe.betragCent,
      eingabe.eigentuemerId,
      eingabe.bankkontoId,
    )

  return Number(ergebnis.lastInsertRowid)
}

/**
 * Erfasst ausgewählte tatsächliche Monatszahlungen am Stück.
 *
 * Der einzelne öffentliche Erfassungsweg bleibt maßgeblich: jedes Element wird
 * darüber mit `datum: null` angelegt. Der Schlüssel macht einen wiederholten
 * Auftrag idempotent, ohne mehrere tatsächliche Zahlungen im selben Monat zu
 * verbieten.
 */
export function stapelErfassen(
  datenbank: DatabaseSync,
  eingabe: VorschussStapelEingabe,
): readonly number[] {
  const stapel = pruefeStapel(eingabe)
  const zahlungen = stapel.zahlungen.map((zahlung) => ({
    zuordnungsjahr: stapel.zuordnungsjahr,
    zuordnungsmonat: zahlung.zuordnungsmonat,
    datum: null,
    betragCent: zahlung.betragCent,
    eigentuemerId: stapel.eigentuemerId,
    bankkontoId: stapel.bankkontoId,
  }))
  const stapelJson = JSON.stringify({
    bestaetigt: stapel.bestaetigt,
    zuordnungsjahr: stapel.zuordnungsjahr,
    eigentuemerId: stapel.eigentuemerId,
    bankkontoId: stapel.bankkontoId,
    zahlungen: stapel.zahlungen,
  })

  datenbank.exec('BEGIN IMMEDIATE')
  try {
    const wiederholung = datenbank
      .prepare(
        `SELECT eingabe_json, vorschuss_ids_json
         FROM vorschuss_stapel_anfrage WHERE idempotenzschluessel = ?`,
      )
      .get(stapel.idempotenzschluessel)
    if (wiederholung !== undefined) {
      if (wiederholung['eingabe_json'] !== stapelJson) {
        throw new Eingabefehler(
          'Der Idempotenzschlüssel wurde bereits für einen anderen Monatsstapel verwendet.',
        )
      }
      const ids = JSON.parse(String(wiederholung['vorschuss_ids_json'])) as readonly number[]
      datenbank.exec('COMMIT')
      return ids
    }

    for (const zahlung of zahlungen) pruefeVorschuss(datenbank, zahlung)
    pruefeOffen(datenbank, stapel.zuordnungsjahr, 'Vorschuss')

    const ohneMonatszuordnung = datenbank
      .prepare(
        `SELECT id FROM vorschuss
         WHERE zuordnungsjahr = ? AND eigentuemer_id = ? AND zuordnungsmonat IS NULL`,
      )
      .all(stapel.zuordnungsjahr, stapel.eigentuemerId)
    if (ohneMonatszuordnung.length > 0) {
      throw new Eingabefehler(
        'Vorhandene Zahlungen sind noch keinem Monat zugeordnet. Ordnen Sie sie vor der Sammelerfassung zuerst einem Monat zu.',
      )
    }

    const platzhalter = zahlungen.map(() => '?').join(', ')
    const vorhandeneMonate = datenbank
      .prepare(
        `SELECT DISTINCT zuordnungsmonat
         FROM vorschuss
         WHERE zuordnungsjahr = ? AND eigentuemer_id = ?
           AND zuordnungsmonat IN (${platzhalter})`,
      )
      .all(
        stapel.zuordnungsjahr,
        stapel.eigentuemerId,
        ...zahlungen.map((zahlung) => zahlung.zuordnungsmonat),
      )
    if (vorhandeneMonate.length > 0) {
      const monate = vorhandeneMonate
        .map((zeile) => Number(zeile['zuordnungsmonat']))
        .sort((a, b) => a - b)
        .join(', ')
      throw new Eingabefehler(
        `Für ${stapel.zuordnungsjahr} sind beim Eigentümer bereits Zahlungen für Monat${vorhandeneMonate.length === 1 ? '' : 'e'} ${monate} erfasst. Der Monatsstapel wurde nicht übernommen.`,
      )
    }

    const ids = zahlungen.map((zahlung) => erfassen(datenbank, zahlung))
    datenbank
      .prepare(
        `INSERT INTO vorschuss_stapel_anfrage (
           idempotenzschluessel, eingabe_json, vorschuss_ids_json
         ) VALUES (?, ?, ?)`,
      )
      .run(stapel.idempotenzschluessel, stapelJson, JSON.stringify(ids))
    datenbank.exec('COMMIT')
    return ids
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    throw fehler
  }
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
       SET zuordnungsjahr = ?, zuordnungsmonat = ?, datum = ?, betrag_cent = ?,
           eigentuemer_id = ?, bankkonto_id = ?
       WHERE id = ?`,
    )
    .run(
      eingabe.zuordnungsjahr,
      eingabe.zuordnungsmonat ?? null,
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
      `SELECT id, zuordnungsjahr, zuordnungsmonat, datum, betrag_cent, eigentuemer_id, bankkonto_id
       FROM vorschuss WHERE zuordnungsjahr = ? ORDER BY datum, id`,
    )
    .all(jahr)
    .map((zeile) => ({
      id: Number(zeile['id']),
      zuordnungsjahr: Number(zeile['zuordnungsjahr']),
      zuordnungsmonat:
        zeile['zuordnungsmonat'] === null ? null : Number(zeile['zuordnungsmonat']),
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
  if (eingabe.zuordnungsmonat !== undefined && eingabe.zuordnungsmonat !== null) {
    pruefeForm('Vorschuss', [['zuordnungsmonat', eingabe.zuordnungsmonat, 'ganzzahlAbNull']])
    pruefeZuordnungsmonat('Vorschuss', eingabe.zuordnungsmonat)
  }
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

function pruefeStapel(eingabe: VorschussStapelEingabe): VorschussStapelEingabe {
  if (typeof eingabe !== 'object' || eingabe === null) {
    throw new Eingabefehler('Vorschussstapel: unbrauchbare Angaben.')
  }
  pruefeForm('Vorschussstapel', [
    ['bestaetigt', eingabe?.bestaetigt, 'jaNein'],
    ['idempotenzschluessel', eingabe?.idempotenzschluessel, 'text'],
    ['zuordnungsjahr', eingabe?.zuordnungsjahr, 'ganzzahlAbNull'],
    ['eigentuemerId', eingabe?.eigentuemerId, 'ganzzahlAbNull'],
    ['bankkontoId', eingabe?.bankkontoId, 'ganzzahlAbNull'],
  ])
  if (!eingabe.bestaetigt) {
    throw new Eingabefehler('Vorschussstapel: tatsächliche Zahlungseingänge müssen ausdrücklich bestätigt werden.')
  }
  if (eingabe.idempotenzschluessel.trim() === '' || eingabe.idempotenzschluessel.length > 200) {
    throw new Eingabefehler('Vorschussstapel: der Idempotenzschlüssel ist unbrauchbar.')
  }

  if (!Array.isArray(eingabe.zahlungen) || eingabe.zahlungen.length < 1 || eingabe.zahlungen.length > 12) {
    throw new Eingabefehler('Vorschussstapel: mindestens eine und höchstens zwölf Monate auswählen.')
  }

  const geseheneMonate = new Set<number>()
  let summeCent = 0
  const zahlungen = eingabe.zahlungen.map((zahlung) => {
    pruefeForm('Vorschussstapel', [
      ['zuordnungsmonat', zahlung?.zuordnungsmonat, 'ganzzahlAbNull'],
      ['betragCent', zahlung?.betragCent, 'ganzzahlAbNull'],
    ])
    pruefeZuordnungsmonat('Vorschussstapel', zahlung.zuordnungsmonat)
    if (zahlung.betragCent === 0) {
      throw new Eingabefehler('Vorschussstapel: ausgewählte tatsächliche Zahlungen brauchen einen Betrag größer als null.')
    }
    if (geseheneMonate.has(zahlung.zuordnungsmonat)) {
      throw new Eingabefehler(`Vorschussstapel: Monat ${zahlung.zuordnungsmonat} ist mehrfach ausgewählt.`)
    }
    geseheneMonate.add(zahlung.zuordnungsmonat)
    summeCent += zahlung.betragCent
    if (!Number.isSafeInteger(summeCent)) {
      throw new Eingabefehler('Vorschussstapel: die Jahressumme ist zu groß.')
    }
    return zahlung
  })

  return {
    ...eingabe,
    idempotenzschluessel: eingabe.idempotenzschluessel.trim(),
    zahlungen: zahlungen.sort((einer, anderer) => einer.zuordnungsmonat - anderer.zuordnungsmonat),
  }
}

function pruefeZuordnungsmonat(was: string, monat: number): void {
  if (monat < 1 || monat > 12) {
    throw new Eingabefehler(`${was}: der Zuordnungsmonat muss zwischen 1 und 12 liegen.`)
  }
}
