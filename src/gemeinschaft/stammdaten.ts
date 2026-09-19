import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm, type GemeinschaftStammdaten } from './begriffe.ts'

/**
 * Die Grundform einer IBAN: zwei Buchstaben Ländercode, zwei Ziffern
 * Prüfsumme, gefolgt von 11 bis 30 alphanumerischen Zeichen (Gesamtlänge 15
 * bis 34). Keine Mod-97-Prüfsumme — eine formal gültige, aber falsche IBAN
 * bleibt bewusst unentdeckt.
 */
const IBAN_GRUNDFORM = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/

/**
 * Weist eine IBAN ab, deren Grundform offensichtlich nicht stimmt. Leerzeichen
 * werden nur für die Prüfung entfernt — eine wie auf dem Kontoauszug
 * gruppierte Eingabe gilt damit nicht als Fehler, gespeichert wird sie
 * unverändert.
 */
function pruefeIban(iban: string): void {
  if (!IBAN_GRUNDFORM.test(iban.replace(/\s/g, ''))) {
    throw new Eingabefehler('Stammdaten der Gemeinschaft: unbrauchbare Angabe in bankverbindung.iban')
  }
}

/** Legt die Stammdaten der einen Gemeinschaft an oder ändert sie. */
export function pflegen(datenbank: DatabaseSync, stammdaten: GemeinschaftStammdaten): void {
  pruefeForm('Stammdaten der Gemeinschaft', [
    ['name', stammdaten?.name, 'name'],
    ['anschrift.strasse', stammdaten?.anschrift?.strasse, 'text'],
    ['anschrift.plz', stammdaten?.anschrift?.plz, 'text'],
    ['anschrift.ort', stammdaten?.anschrift?.ort, 'text'],
    ['bankverbindung.kreditinstitut', stammdaten?.bankverbindung?.kreditinstitut, 'text'],
    ['bankverbindung.iban', stammdaten?.bankverbindung?.iban, 'text'],
    ['bankverbindung.bic', stammdaten?.bankverbindung?.bic, 'text'],
    ['miteigentumsanteileGesamt', stammdaten?.miteigentumsanteileGesamt, 'ganzzahlAbNull'],
    ['dokument.kopfzeile', stammdaten?.dokument?.kopfzeile, 'text'],
    ['dokument.fusszeile', stammdaten?.dokument?.fusszeile, 'text'],
    [
      'dokument.anschreibenJahresabrechnung',
      stammdaten?.dokument?.anschreibenJahresabrechnung,
      'text',
    ],
    [
      'dokument.anschreibenWirtschaftsplan',
      stammdaten?.dokument?.anschreibenWirtschaftsplan,
      'text',
    ],
    [
      'dokument.anschreibenBetriebskostenabrechnung',
      stammdaten?.dokument?.anschreibenBetriebskostenabrechnung,
      'text',
    ],
  ])
  pruefeIban(stammdaten.bankverbindung.iban)
  stammdaten = { ...stammdaten, name: stammdaten.name.trim() }

  datenbank
    .prepare(
      `INSERT INTO gemeinschaft (
         id, name, strasse, plz, ort, kreditinstitut, iban, bic, miteigentumsanteile_gesamt,
         dokument_kopfzeile, dokument_fusszeile, dokument_anschreiben_jahresabrechnung,
         dokument_anschreiben_wirtschaftsplan, dokument_anschreiben_betriebskostenabrechnung
       )
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = excluded.name,
         strasse = excluded.strasse,
         plz = excluded.plz,
         ort = excluded.ort,
         kreditinstitut = excluded.kreditinstitut,
         iban = excluded.iban,
         bic = excluded.bic,
         miteigentumsanteile_gesamt = excluded.miteigentumsanteile_gesamt,
         dokument_kopfzeile = excluded.dokument_kopfzeile,
         dokument_fusszeile = excluded.dokument_fusszeile,
         dokument_anschreiben_jahresabrechnung = excluded.dokument_anschreiben_jahresabrechnung,
         dokument_anschreiben_wirtschaftsplan = excluded.dokument_anschreiben_wirtschaftsplan,
         dokument_anschreiben_betriebskostenabrechnung =
           excluded.dokument_anschreiben_betriebskostenabrechnung`,
    )
    .run(
      stammdaten.name,
      stammdaten.anschrift.strasse,
      stammdaten.anschrift.plz,
      stammdaten.anschrift.ort,
      stammdaten.bankverbindung.kreditinstitut,
      stammdaten.bankverbindung.iban,
      stammdaten.bankverbindung.bic,
      stammdaten.miteigentumsanteileGesamt,
      stammdaten.dokument.kopfzeile,
      stammdaten.dokument.fusszeile,
      stammdaten.dokument.anschreibenJahresabrechnung,
      stammdaten.dokument.anschreibenWirtschaftsplan,
      stammdaten.dokument.anschreibenBetriebskostenabrechnung,
    )
}

/** Die Stammdaten der Gemeinschaft, oder `null`, solange nichts erfasst ist. */
export function lesen(datenbank: DatabaseSync): GemeinschaftStammdaten | null {
  const zeile = datenbank
    .prepare(
      `SELECT name, strasse, plz, ort, kreditinstitut, iban, bic, miteigentumsanteile_gesamt,
              dokument_kopfzeile, dokument_fusszeile, dokument_anschreiben_jahresabrechnung,
              dokument_anschreiben_wirtschaftsplan,
              dokument_anschreiben_betriebskostenabrechnung
       FROM gemeinschaft WHERE id = 1`,
    )
    .get()
  if (zeile === undefined) return null

  return {
    name: String(zeile['name']),
    anschrift: {
      strasse: String(zeile['strasse']),
      plz: String(zeile['plz']),
      ort: String(zeile['ort']),
    },
    bankverbindung: {
      kreditinstitut: String(zeile['kreditinstitut']),
      iban: String(zeile['iban']),
      bic: String(zeile['bic']),
    },
    miteigentumsanteileGesamt: Number(zeile['miteigentumsanteile_gesamt']),
    dokument: {
      kopfzeile: String(zeile['dokument_kopfzeile']),
      fusszeile: String(zeile['dokument_fusszeile']),
      anschreibenJahresabrechnung: String(zeile['dokument_anschreiben_jahresabrechnung']),
      anschreibenWirtschaftsplan: String(zeile['dokument_anschreiben_wirtschaftsplan']),
      anschreibenBetriebskostenabrechnung: String(
        zeile['dokument_anschreiben_betriebskostenabrechnung'],
      ),
    },
  }
}

/**
 * Der hinterlegte Gesamtwert der Miteigentumsanteile, oder `null`, solange
 * keine Stammdaten erfasst sind — dann gibt es nichts, wogegen sich die Summe
 * der Einheiten prüfen ließe.
 */
export function miteigentumsanteileGesamt(datenbank: DatabaseSync): number | null {
  const zeile = datenbank
    .prepare('SELECT miteigentumsanteile_gesamt FROM gemeinschaft WHERE id = 1')
    .get()
  return zeile === undefined ? null : Number(zeile['miteigentumsanteile_gesamt'])
}
