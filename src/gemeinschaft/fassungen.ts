import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Abrechnungszahlen,
  type Fassungseintrag,
} from './begriffe.ts'
import { pruefeAngelegt } from './wirtschaftsperioden.ts'

/**
 * Die Fassungen einer Wirtschaftsperiode: ihr Abschluss, ihr begründetes Öffnen
 * und der Stand, den jede von ihnen festhält.
 *
 * Dieses Modul ist der Ort, an dem eine Periode unveränderlich wird. Es rechnet
 * dabei nichts: was eine Fassung festhält, bekommt es fertig gerechnet von der
 * Jahresabrechnung. Umgekehrt fragt jedes Modul, das etwas ändern lässt, hier
 * nach, ob es das noch darf — deshalb steht `pruefeOffen` hier und nicht bei
 * jedem Einzelnen.
 */

/**
 * Die Fassung, die gerade gilt: die jüngste, die nicht wieder geöffnet wurde.
 * `null` heißt, dass die Periode offen ist.
 *
 * Abgeleitet und nicht als Merkmal geführt — ein zweites Mal gespeichert könnte
 * der Zustand von den Fassungen abweichen, aus denen er folgt. Mehr als eine
 * Zeile kann hier nicht herauskommen: geöffnet wird immer die geltende, und
 * danach ist die nächste Fassung die jüngste.
 */
export function geltendeFassung(datenbank: DatabaseSync, jahr: number): number | null {
  const zeile = datenbank
    .prepare(
      `SELECT fassung.nummer
       FROM fassung
       LEFT JOIN oeffnung ON oeffnung.jahr = fassung.jahr AND oeffnung.nummer = fassung.nummer
       WHERE fassung.jahr = ? AND oeffnung.nummer IS NULL`,
    )
    .get(jahr)

  return zeile === undefined ? null : Number(zeile['nummer'])
}

/**
 * Weist ab, was eine abgeschlossene Periode verändern würde.
 *
 * Die Prüfung steht hier und nicht in jedem erfassenden Modul, damit alle
 * dieselbe Antwort geben und dieselbe Auskunft erteilen: welche Fassung im Weg
 * steht und wie man sie aus dem Weg räumt. Ohne den zweiten Teil läse sich die
 * Meldung als Sackgasse, und die Korrektur ist ausdrücklich vorgesehen.
 *
 * `was` benennt den Vorgang aus Sicht dessen, der ihn versucht hat — nur der
 * Aufrufer weiß, was er gerade tut.
 */
export function pruefeOffen(datenbank: DatabaseSync, jahr: number, was: string): void {
  const nummer = geltendeFassung(datenbank, jahr)
  if (nummer === null) return

  throw new Eingabefehler(
    `${was}: die Wirtschaftsperiode ${jahr} ist mit Fassung ${nummer} abgeschlossen. ` +
      'Öffnen Sie sie mit einem Kommentar, wenn Sie daran etwas ändern wollen.',
  )
}

/**
 * Dasselbe für eine Umbuchung, deren Periode an ihrem Datum hängt.
 * Kostenbuchungen und Vorschüsse prüfen stattdessen ihr ausdrückliches
 * Zuordnungsjahr.
 *
 * Beim Ändern ist das zweimal zu fragen: für den Tag, an dem die Umbuchung
 * steht, und für den, an den sie soll. Sonst ließe sich eine Umbuchung aus
 * einer abgeschlossenen Periode heraus- oder in sie hineindatieren, und die
 * Fassung hätte einen Stand festgehalten, den ihre Periode nicht mehr hat.
 */
export function pruefeOffenAm(datenbank: DatabaseSync, datum: string, was: string): void {
  pruefeOffen(datenbank, Number(datum.slice(0, 4)), was)
}

/**
 * Dasselbe für einen Vorgang, der ab einem Stichtag gilt und danach nicht mehr
 * aufhört — die Zuordnung einer Einheit zu ihrem Eigentümer.
 *
 * Er betrifft nicht nur die Periode seines Stichtags, sondern jede folgende:
 * wer 2026 verkauft, ist auch 2027 nicht mehr Adressat. Zu prüfen ist deshalb
 * jede abgeschlossene Periode ab diesem Jahr, nicht bloß die eine.
 *
 * Die Anzeige eines abgerechneten Jahres soll sich nachträglich nicht mehr
 * verschieben; wer einen Wechsel zu spät erfährt, öffnet die betroffene Periode
 * mit einem Kommentar — dafür gibt es sie.
 */
export function pruefeOffenAb(datenbank: DatabaseSync, datum: string, was: string): void {
  const abJahr = Number(datum.slice(0, 4))

  for (const jahr of datenbank
    .prepare('SELECT jahr FROM wirtschaftsperiode WHERE jahr >= ? ORDER BY jahr')
    .all(abJahr)
    .map((zeile) => Number(zeile['jahr']))) {
    pruefeOffen(datenbank, jahr, was)
  }
}

/**
 * Schreibt den übergebenen Stand als nächste Fassung fort und gibt deren Nummer
 * zurück. Fortlaufend je Periode und beginnend bei 1 — die Nummer ist das, was
 * ein Dokument im Umlauf zuordenbar macht.
 *
 * Ob abgeschlossen werden darf, ist vor dem Rechnen zu prüfen; hier wird nur
 * noch gespeichert.
 */
export function speichern(
  datenbank: DatabaseSync,
  jahr: number,
  zahlen: Abrechnungszahlen,
): number {
  const nummer = (letzteNummer(datenbank, jahr) ?? 0) + 1

  datenbank
    .prepare('INSERT INTO fassung (jahr, nummer, abgeschlossen_am, zahlen) VALUES (?, ?, ?, ?)')
    .run(jahr, nummer, new Date().toISOString(), JSON.stringify(zahlen))

  return nummer
}

/**
 * Öffnet die geltende Fassung wieder — mit einem Kommentar, der sagt, warum.
 *
 * Der Kommentar ist Pflicht und nicht bloß vorgesehen: die Fassungshistorie
 * beantwortet die Frage „warum gibt es hiervon zwei Stände?", und ein leerer
 * Eintrag beantwortete sie nicht. Er ist deshalb die einzige Stelle in diesem
 * Kontext, an der ein leerer Text abgewiesen wird.
 *
 * Die alte Fassung bleibt stehen. Überschrieben wird nichts — das ist der ganze
 * Sinn der Nummerierung (ADR-0005).
 */
export function oeffnen(datenbank: DatabaseSync, jahr: number, kommentar: string): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeForm('Öffnen', [['kommentar', kommentar, 'text']])

  if (kommentar.trim() === '') {
    throw new Eingabefehler(
      'Öffnen: bitte einen Kommentar angeben. Er ist das, woran später erkennbar ist, ' +
        'warum es von dieser Periode zwei Stände gibt.',
    )
  }

  const geltend = geltendeFassung(datenbank, jahr)
  if (geltend === null) {
    throw new Eingabefehler(`Die Wirtschaftsperiode ${jahr} ist nicht abgeschlossen.`)
  }

  datenbank
    .prepare('INSERT INTO oeffnung (jahr, nummer, geoeffnet_am, kommentar) VALUES (?, ?, ?, ?)')
    .run(jahr, geltend, new Date().toISOString(), kommentar)
}

/**
 * Die Fassungen der Periode, jüngste zuerst. Jede mit dem Kommentar, mit dem sie
 * geöffnet wurde — beides gehört zusammen: die Nummer sagt, welcher Stand, der
 * Kommentar, warum es einen weiteren gibt.
 */
export function historie(datenbank: DatabaseSync, jahr: number): readonly Fassungseintrag[] {
  return datenbank
    .prepare(
      `SELECT fassung.nummer, fassung.abgeschlossen_am, oeffnung.geoeffnet_am, oeffnung.kommentar
       FROM fassung
       LEFT JOIN oeffnung ON oeffnung.jahr = fassung.jahr AND oeffnung.nummer = fassung.nummer
       WHERE fassung.jahr = ? ORDER BY fassung.nummer DESC`,
    )
    .all(jahr)
    .map((zeile) => ({
      nummer: Number(zeile['nummer']),
      abgeschlossenAm: String(zeile['abgeschlossen_am']),
      geoeffnet:
        zeile['geoeffnet_am'] === null || zeile['geoeffnet_am'] === undefined
          ? null
          : { am: String(zeile['geoeffnet_am']), kommentar: String(zeile['kommentar']) },
    }))
}

/**
 * Die Zahlen, die eine Fassung festgehalten hat, oder `null`, wenn es sie nicht
 * gibt.
 *
 * Sie kommen so heraus, wie sie hineingegangen sind, und werden dabei nicht mit
 * dem heutigen Bestand verrechnet: darin liegt die Zusicherung der Fassung.
 * Geänderte Stammdaten, ein neuer Umlageschlüssel, ein umbenanntes Bankkonto —
 * nichts davon erreicht diese Zahlen.
 */
export function zahlen(
  datenbank: DatabaseSync,
  jahr: number,
  nummer: number,
): Abrechnungszahlen | null {
  const zeile = datenbank
    .prepare('SELECT zahlen FROM fassung WHERE jahr = ? AND nummer = ?')
    .get(jahr, nummer)

  if (zeile === undefined) return null
  return vollstaendig(JSON.parse(String(zeile['zahlen'])) as Abrechnungszahlen)
}

/**
 * Ergänzt, was eine ältere Fassung noch nicht mitgeschrieben hat.
 *
 * Der gespeicherte Stand ist JSON und wächst mit dem Modell; eine Fassung von
 * damals kennt die Felder von heute nicht. Sie deshalb nicht mehr lesen zu
 * können, wäre das Gegenteil dessen, wozu es sie gibt.
 *
 * Ergänzt wird dabei nur die Auskunft, dass die Angabe fehlt — nie ein Wert.
 * Ein aus dem heutigen Bestand nachgereichter Nachweis erklärte eine alte
 * Fassung mit fremden Zahlen (ADR-0009).
 */
function vollstaendig(zahlen: Abrechnungszahlen): Abrechnungszahlen {
  const einzelabrechnungen = zahlen.einzelabrechnungen.map((eintrag) => {
    // Frühere Fassungen nannten denselben aus tatsächlich geleisteten
    // Vorschüssen errechneten Betrag „Abrechnungsspitze“. Die gespeicherte
    // Zahl bleibt gleich; nur die fachlich zutreffende Bezeichnung ändert sich.
    const historischeZeile = eintrag as typeof eintrag & {
      readonly abrechnungsspitzeCent?: number
      readonly zahlungssaldoCent?: number
    }
    const { abrechnungsspitzeCent, ...rest } = historischeZeile
    return {
      ...rest,
      zahlungssaldoCent:
        historischeZeile.zahlungssaldoCent ?? abrechnungsspitzeCent ?? 0,
    }
  })

  return {
    ...zahlen,
    einzelabrechnungen,
    // Ältere Fassungen haben keine unabhängig erfassten Kontoauszugswerte.
    // Sie bleiben ausdrücklich historisch nicht vorhanden statt Werte aus dem
    // heutigen Bestand zu übernehmen.
    jahreskontostaende: zahlen.jahreskontostaende ?? null,
    gesamtaufstellung: zahlen.gesamtaufstellung.map((posten) => ({
      ...posten,
      nachweis: posten.nachweis ?? null,
    })),
  }
}

/** Die höchste bisher vergebene Nummer, oder `null`, wenn noch keine vergeben ist. */
function letzteNummer(datenbank: DatabaseSync, jahr: number): number | null {
  const zeile = datenbank.prepare('SELECT MAX(nummer) AS nummer FROM fassung WHERE jahr = ?').get(jahr)
  const nummer = zeile?.['nummer']

  return nummer === null || nummer === undefined ? null : Number(nummer)
}
