import type { DatabaseSync } from 'node:sqlite'

import { loescheOhneVerweis } from '../datenbank/datenbank.ts'
import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import {
  einheitenDerPeriode,
  istJahrImSystem,
  periodengrenzen,
  pruefeEinheit,
  pruefeWirtschaftsperiode,
  wirtschaftsperioden,
} from '../gemeinschaft/leseschnittstelle.ts'
import type {
  Mietverhaeltnis,
  MietverhaeltnisEingabe,
  Mietverhaeltnisuebersicht,
  Nutzungszeitraum,
  Periodenmietverhaeltnis,
  Ueberschneidung,
} from './begriffe.ts'
import { tage } from './kalender.ts'

/**
 * Die Mietverhältnisse der Einheiten — der Bestand, auf dem jede
 * Betriebskostenabrechnung aufsetzt.
 *
 * Er wird für **alle** vermieteten Einheiten geführt und nicht nur für die
 * eigene (ADR-0003). Das ist der Grund, aus dem in dieser Datenbank
 * personenbezogene Daten Dritter liegen, und damit der tragende Grund für den
 * ausschließlich lokalen Betrieb.
 *
 * Einheit und Wirtschaftsperiode gehören der Gemeinschaft und werden über deren
 * Leseschnittstelle gelesen — den einen Weg über die Grenze (ADR-0002).
 *
 * Der Abschluss einer Periode hält dieses Modul nicht auf: die
 * Betriebskostenabrechnung entsteht erst danach, und ein Mietverhältnis, das
 * sich nach dem Abschluss nicht mehr erfassen ließe, käme für sie immer zu spät.
 */

export function anlegen(datenbank: DatabaseSync, eingabe: MietverhaeltnisEingabe): number {
  pruefeMietverhaeltnis(datenbank, eingabe)
  eingabe = { ...eingabe, mieter: { ...eingabe.mieter, name: eingabe.mieter.name.trim() } }

  const ergebnis = datenbank
    .prepare(
      `INSERT INTO mietverhaeltnis (
         einheit_id, mieter_name, mieter_strasse, mieter_plz, mieter_ort,
         beginn, ende, personenzahl, personenzahl_erfasst,
         betriebskosten_vorauszahlung_monatlich_cent,
         heizkosten_vorauszahlung_monatlich_cent,
         kaltmiete_monatlich_cent
       ) VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, 0), CASE WHEN ? IS NULL THEN 0 ELSE 1 END, ?, ?, COALESCE(?, 0))`,
    )
    .run(...mietverhaeltnisSqlWerte(eingabe))

  return Number(ergebnis.lastInsertRowid)
}

/**
 * Ändert ein Mietverhältnis — auch die Einheit: ein Vertrag, der der falschen
 * Wohnung zugeordnet wurde, ist genau der Fehler, um dessentwillen die
 * Aufstellung gelesen wird.
 */
export function aendern(
  datenbank: DatabaseSync,
  id: number,
  eingabe: MietverhaeltnisEingabe,
): void {
  pruefeKennung(id)
  pruefeMietverhaeltnis(datenbank, eingabe)
  eingabe = { ...eingabe, mieter: { ...eingabe.mieter, name: eingabe.mieter.name.trim() } }

  const ergebnis = datenbank
    .prepare(
      `UPDATE mietverhaeltnis
       SET einheit_id = ?, mieter_name = ?, mieter_strasse = ?, mieter_plz = ?, mieter_ort = ?,
           beginn = ?, ende = ?, personenzahl = COALESCE(?, personenzahl),
           personenzahl_erfasst = CASE WHEN ? IS NULL THEN personenzahl_erfasst ELSE 1 END,
           betriebskosten_vorauszahlung_monatlich_cent = ?,
           heizkosten_vorauszahlung_monatlich_cent = ?,
           kaltmiete_monatlich_cent = COALESCE(?, kaltmiete_monatlich_cent)
       WHERE id = ?`,
    )
    .run(...mietverhaeltnisSqlWerte(eingabe), id)

  if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekanntes Mietverhältnis: ${id}`)
}

/**
 * Beendet ein Mietverhältnis zu einem Tag — der eine Handgriff, den die
 * Kündigung im System auslöst.
 *
 * Eigener Befehl neben dem Ändern, weil er das Übliche ist und nichts sonst
 * anfasst: wer den Auszug einträgt, soll nicht versehentlich die Vorauszahlung
 * mit überschreiben, die in dem Formular danebensteht.
 */
export function beenden(datenbank: DatabaseSync, id: number, zum: string): void {
  pruefeKennung(id)
  pruefeTag('ende', zum)

  const beginn = beginnVon(datenbank, id)
  if (zum < beginn) {
    throw new Eingabefehler(
      `Mietverhältnis: der ${zum} liegt vor dem Beginn am ${beginn}.`,
    )
  }

  datenbank.prepare('UPDATE mietverhaeltnis SET ende = ? WHERE id = ?').run(zum, id)
}

/**
 * Die Mietverhältnisse einer Periode, je Einheit — und die Überschneidungen des
 * gesamten Bestands.
 *
 * Beides in einer Auskunft: die Aufstellung wird gelesen, um zu sehen, was für
 * die Abrechnung erfasst ist, und eine Überschneidung ist genau der Grund, aus
 * dem diese Abrechnung nicht stimmen würde.
 */
export function uebersicht(datenbank: DatabaseSync, jahr?: number): Mietverhaeltnisuebersicht {
  const jahre = wirtschaftsperioden(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null
  if (gezeigt !== null) pruefeWirtschaftsperiode(datenbank, gezeigt)

  const bestand = alle(datenbank)
  const ueberschneidungen = ueberschneidungenIm(bestand)

  if (gezeigt === null) return { jahr: null, jahre, jeEinheit: [], ueberschneidungen }

  const [anfang, ende] = periodengrenzen(gezeigt)
  const inDerPeriode = bestand.filter(
    (eintrag) => eintrag.beginn <= ende && (eintrag.ende === null || eintrag.ende >= anfang),
  )

  return {
    jahr: gezeigt,
    jahre,
    jeEinheit: einheitenDerPeriode(datenbank, gezeigt).map((einheit) => ({
      einheit,
      mietverhaeltnisse: inDerPeriode
        .filter((eintrag) => eintrag.einheitId === einheit.id)
        .map((eintrag) => inPeriode(eintrag, anfang, ende)),
    })),
    ueberschneidungen,
  }
}

/**
 * Das Mietverhältnis samt seinem Nutzungszeitraum: der Teil der Periode, in dem
 * es bestand. Ein Vertrag, der über den Jahreswechsel hinausreicht, wird an der
 * Periodengrenze abgeschnitten — abgerechnet wird ein Jahr und nicht ein
 * Mietverhältnis.
 */
function inPeriode(
  mietverhaeltnis: Mietverhaeltnis,
  anfang: string,
  ende: string,
): Periodenmietverhaeltnis {
  const von = mietverhaeltnis.beginn > anfang ? mietverhaeltnis.beginn : anfang
  const bis =
    mietverhaeltnis.ende !== null && mietverhaeltnis.ende < ende ? mietverhaeltnis.ende : ende

  return { ...mietverhaeltnis, nutzungszeitraum: nutzungszeitraum(von, bis) }
}

function nutzungszeitraum(von: string, bis: string): Nutzungszeitraum {
  return { von, bis, tage: tage(von, bis) }
}

/**
 * Die Paare, die sich überschneiden — je Einheit und über alle Perioden hinweg.
 *
 * Der Vergleich läuft über jedes Paar derselben Einheit und nicht nur über
 * benachbarte: ein irrtümlich über Jahre erfasstes Mietverhältnis überdeckt
 * mehrere andere, und jedes einzelne davon ist eine eigene Meldung.
 */
function ueberschneidungenIm(mietverhaeltnisse: readonly Mietverhaeltnis[]): readonly Ueberschneidung[] {
  const gefunden: Ueberschneidung[] = []

  for (const [stelle, frueher] of mietverhaeltnisse.entries()) {
    for (const spaeter of mietverhaeltnisse.slice(stelle + 1)) {
      if (spaeter.einheitId !== frueher.einheitId) continue
      // Nach Beginn geordnet: der zweite fängt später an. Sie überschneiden
      // sich, wenn er anfängt, bevor der erste vorbei ist.
      if (frueher.ende !== null && spaeter.beginn > frueher.ende) continue

      gefunden.push({
        einheitId: frueher.einheitId,
        mietverhaeltnisIds: [frueher.id, spaeter.id],
        von: spaeter.beginn,
        bis: frueheresEnde(frueher.ende, spaeter.ende),
      })
    }
  }

  return gefunden
}

/** Der letzte gemeinsame Tag — `null`, solange beide noch offen sind. */
function frueheresEnde(eines: string | null, anderes: string | null): string | null {
  if (eines === null) return anderes
  if (anderes === null) return eines
  return eines < anderes ? eines : anderes
}

/** Alle Mietverhältnisse, nach Einheit und darin nach Beginn geordnet. */
function alle(datenbank: DatabaseSync): readonly Mietverhaeltnis[] {
  return datenbank
    .prepare(
      `SELECT id, einheit_id, mieter_name, mieter_strasse, mieter_plz, mieter_ort,
              beginn, ende, personenzahl, personenzahl_erfasst,
              betriebskosten_vorauszahlung_monatlich_cent,
              heizkosten_vorauszahlung_monatlich_cent,
              kaltmiete_monatlich_cent
       FROM mietverhaeltnis
       ORDER BY einheit_id, beginn, id`,
    )
    .all()
    .map((zeile) => ({
      id: Number(zeile['id']),
      einheitId: Number(zeile['einheit_id']),
      mieter: {
        name: String(zeile['mieter_name']),
        anschrift: {
          strasse: String(zeile['mieter_strasse']),
          plz: String(zeile['mieter_plz']),
          ort: String(zeile['mieter_ort']),
        },
      },
      beginn: String(zeile['beginn']),
      ende: zeile['ende'] === null ? null : String(zeile['ende']),
      personenzahl:
        Number(zeile['personenzahl_erfasst']) === 1 ? Number(zeile['personenzahl']) : null,
      betriebskostenvorauszahlungMonatlichCent: Number(
        zeile['betriebskosten_vorauszahlung_monatlich_cent'],
      ),
      heizkostenvorauszahlungMonatlichCent: Number(
        zeile['heizkosten_vorauszahlung_monatlich_cent'],
      ),
      kaltmieteMonatlichCent: Number(zeile['kaltmiete_monatlich_cent']),
    }))
}

/** Die Spaltenwerte in der Reihenfolge, in der beide Anweisungen sie erwarten. */
function mietverhaeltnisSqlWerte(eingabe: MietverhaeltnisEingabe): readonly (string | number | null)[] {
  const personenzahl = eingabe.personenzahl ?? null
  return [
    eingabe.einheitId,
    eingabe.mieter.name,
    eingabe.mieter.anschrift.strasse,
    eingabe.mieter.anschrift.plz,
    eingabe.mieter.anschrift.ort,
    eingabe.beginn,
    eingabe.ende,
    personenzahl,
    personenzahl,
    eingabe.betriebskostenvorauszahlungMonatlichCent,
    eingabe.heizkostenvorauszahlungMonatlichCent,
    eingabe.kaltmieteMonatlichCent ?? null,
  ]
}

/** Der Tag, an dem das Mietverhältnis bisher beginnt. */
function beginnVon(datenbank: DatabaseSync, id: number): string {
  const zeile = datenbank.prepare('SELECT beginn FROM mietverhaeltnis WHERE id = ?').get(id)
  if (zeile === undefined) throw new Eingabefehler(`Unbekanntes Mietverhältnis: ${id}`)

  return String(zeile['beginn'])
}

/** Löscht ein Mietverhältnis, an dem kein Heizkostenbetrag und keine geleistete Vorauszahlung hängt. */
export function loeschen(datenbank: DatabaseSync, id: number): void {
  pruefeKennung(id)
  const hatVerbrauchsmengen = datenbank
    .prepare(
      'SELECT 1 FROM vermietungs_verbrauchsmenge WHERE mietverhaeltnis_id = ? LIMIT 1',
    )
    .get(id)
  if (hatVerbrauchsmengen !== undefined) {
    throw new Eingabefehler(
      `Das Mietverhältnis ${id} hat gespeicherte Verbrauchsmengen. Entferne sie zuerst in der Verbrauchsaufteilung.`,
    )
  }
  loescheOhneVerweis(datenbank, 'mietverhaeltnis', id, 'Das Mietverhältnis')
}

function pruefeKennung(id: number): void {
  pruefeForm('Mietverhältnis', [['id', id, 'ganzzahlAbNull']])
}

function pruefeMietverhaeltnis(datenbank: DatabaseSync, eingabe: MietverhaeltnisEingabe): void {
  pruefeForm('Mietverhältnis', [
    ['einheitId', eingabe?.einheitId, 'ganzzahlAbNull'],
    ['mieter.name', eingabe?.mieter?.name, 'name'],
    ['mieter.anschrift.strasse', eingabe?.mieter?.anschrift?.strasse, 'name'],
    ['mieter.anschrift.plz', eingabe?.mieter?.anschrift?.plz, 'plz'],
    ['mieter.anschrift.ort', eingabe?.mieter?.anschrift?.ort, 'name'],
    [
      'betriebskostenvorauszahlungMonatlichCent',
      eingabe?.betriebskostenvorauszahlungMonatlichCent,
      'ganzzahlAbNull',
    ],
    [
      'heizkostenvorauszahlungMonatlichCent',
      eingabe?.heizkostenvorauszahlungMonatlichCent,
      'ganzzahlAbNull',
    ],
  ])

  if (eingabe.personenzahl !== undefined) {
    pruefeForm('Mietverhältnis', [['personenzahl', eingabe.personenzahl, 'ganzzahlAbNull']])
  }

  if (eingabe.kaltmieteMonatlichCent !== undefined) {
    pruefeForm('Mietverhältnis', [['kaltmieteMonatlichCent', eingabe.kaltmieteMonatlichCent, 'ganzzahlAbNull']])
  }

  pruefeTag('beginn', eingabe.beginn)
  // `null` ist eine Angabe — „läuft noch" —, alles andere muss ein Tag sein.
  if (eingabe.ende !== null) pruefeTag('ende', eingabe.ende)

  if (eingabe.ende !== null && eingabe.ende < eingabe.beginn) {
    throw new Eingabefehler(
      `Mietverhältnis: das Ende am ${eingabe.ende} liegt vor dem Beginn am ${eingabe.beginn}.`,
    )
  }

  pruefeEinheit(datenbank, eingabe.einheitId, 'Mietverhältnis')
}

/**
 * Ein Tag, den es in diesem System geben kann — gemessen an denselben Grenzen
 * wie eine Wirtschaftsperiode. Beide Enden werden daran gemessen und nicht nur
 * der Beginn: ein Auszug im Jahr 9999 ist derselbe Vertipper wie ein Einzug.
 */
function pruefeTag(feld: string, tag: unknown): void {
  pruefeForm('Mietverhältnis', [[feld, tag, 'datum']])

  if (!istJahrImSystem(Number(String(tag).slice(0, 4)))) {
    throw new Eingabefehler(`Mietverhältnis: ${String(tag)} ist kein Tag, den es hier gibt.`)
  }
}
