import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'

import { oeffneDatenbank } from '../../src/datenbank/datenbank.ts'
import { migrationen, type Migration } from '../../src/datenbank/migrationen.ts'
import { uebernehmeDatenbank } from '../../src/desktop/daten.ts'
import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { vermietungAnwendung } from '../../src/vermietung/anwendung.ts'
import { beispielStammdaten, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

const letzteVersion = Math.max(...migrationen.map((migration) => migration.version))

function erweiterteMigration(sql = 'CREATE TABLE nachfolgende_migration (id INTEGER PRIMARY KEY);'): Migration {
  return {
    version: letzteVersion + 1,
    name: 'test-nachfolgende-migration',
    sql,
  }
}

function sicherungspfad(datei: string, migration: Migration, vonVersion = letzteVersion): string {
  return `${datei}.vor-migration-${vonVersion}-auf-${migration.version}.sqlite`
}

function sicherungenImVerzeichnis(datei: string): string[] {
  return readdirSync(dirname(datei)).filter((name) => name.startsWith(`${basename(datei)}.vor-migration-`))
}

function legeBestandVorMigration15An(datei: string): void {
  const datenbank = oeffneDatenbank(
    datei,
    migrationen.filter((migration) => migration.version < 15),
  )
  try {
    datenbank.exec(`
      INSERT INTO gemeinschaft (id, name, strasse, plz, ort, kreditinstitut, iban, bic)
        VALUES (1, 'WEG Lindenstraße', 'Lindenstraße 7', '30159', 'Hannover', 'Sparkasse', 'DE02500105170137075030', 'SPKHDE2HXXX');
      INSERT INTO eigentuemer (name, strasse, plz, ort)
        VALUES ('Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
      INSERT INTO einheit (bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
        VALUES ('Wohnung 1', 1000, 6840);
      INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id)
        VALUES (1, '0001-01-01', 1);
      INSERT INTO kostenart (bezeichnung, umlagefaehig) VALUES ('Versicherung', 1);
      INSERT INTO bankkonto (id, bezeichnung, zweck) VALUES
        (1, 'Girokonto', 'bewirtschaftung'),
        (2, 'Rücklagenkonto', 'erhaltungsruecklage');
      INSERT INTO wirtschaftsperiode (jahr) VALUES (2024);
      INSERT INTO umlageschluessel (jahr, kostenart_id, typ)
        VALUES (2024, 1, 'festeAnteile');
      INSERT INTO fester_anteil (jahr, kostenart_id, einheit_id, gewicht)
        VALUES (2024, 1, 1, 73);
      INSERT INTO buchung (datum, betrag_cent, bankkonto_id, kostenart_id, buchungstext, umlagerelevant)
        VALUES ('2024-03-15', -20000, 1, 1, 'Versicherungsbeitrag', 1);
      INSERT INTO vorschuss (datum, betrag_cent, eigentuemer_id)
        VALUES ('2024-01-05', 8000, 1);
      INSERT INTO umbuchung (datum, betrag_cent, von_bankkonto_id, nach_bankkonto_id, buchungstext)
        VALUES ('2024-04-04', 2500, 1, 2, 'Zuführung Rücklage');
      INSERT INTO heizkostenbetrag (jahr, mietverhaeltnis_id, einheit_id, betrag_cent)
        VALUES (2024, NULL, 1, 1234);
    `)

    const zahlen = (kostenCent: number): string =>
      JSON.stringify({
        jahr: 2024,
        gesamtaufstellung: [
          {
            kostenart: { id: 1, bezeichnung: 'Versicherung', umlagefaehig: true },
            bezeichnung: 'Versicherung',
            schluessel: 'festeAnteile',
            betragCent: kostenCent,
            verteilbar: true,
            nachweis: null,
          },
        ],
        kostenCent,
        verteiltCent: kostenCent,
        einzelabrechnungen: [],
        vorschuesseCent: 8000,
        nichtZugeordneteVorschuesseCent: 0,
        vermoegen: null,
      })

    datenbank
      .prepare('INSERT INTO fassung (jahr, nummer, abgeschlossen_am, zahlen) VALUES (?, ?, ?, ?)')
      .run(2024, 1, '2024-12-31T12:00:00.000Z', zahlen(-45000))
    datenbank
      .prepare('INSERT INTO fassung (jahr, nummer, abgeschlossen_am, zahlen) VALUES (?, ?, ?, ?)')
      .run(2024, 2, '2025-01-10T12:00:00.000Z', zahlen(-47000))
    datenbank
      .prepare('INSERT INTO oeffnung (jahr, nummer, geoeffnet_am, kommentar) VALUES (?, ?, ?, ?)')
      .run(2024, 1, '2025-01-05T12:00:00.000Z', 'Beleg ergänzt')
  } finally {
    datenbank.close()
  }
}

function pruefeUnveraendertenBestandVorMigration15(datei: string): void {
  const datenbank = new DatabaseSync(datei)
  try {
    assert.equal(
      Number(datenbank.prepare('SELECT MAX(version) AS version FROM schema_migrationen').get()?.['version']),
      14,
    )
    assert.equal(
      datenbank
        .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'teilweise_ausgefuehrt'")
        .get(),
      undefined,
    )
    assert.equal(
      datenbank.prepare('PRAGMA table_info(vorschuss)').all().some((zeile) => zeile['name'] === 'bankkonto_id'),
      false,
    )
    const buchung = datenbank.prepare('SELECT datum, betrag_cent FROM buchung').get()
    assert.equal(buchung?.['datum'], '2024-03-15')
    assert.equal(Number(buchung?.['betrag_cent']), -20000)
    assert.equal(Number(datenbank.prepare('SELECT gewicht FROM fester_anteil').get()?.['gewicht']), 73)
    assert.equal(Number(datenbank.prepare('SELECT betrag_cent FROM vorschuss').get()?.['betrag_cent']), 8000)
    assert.equal(Number(datenbank.prepare('SELECT betrag_cent FROM umbuchung').get()?.['betrag_cent']), 2500)
    assert.equal(
      Number(datenbank.prepare('SELECT betrag_cent FROM heizkostenbetrag').get()?.['betrag_cent']),
      1234,
    )
    assert.equal(Number(datenbank.prepare('SELECT COUNT(*) AS anzahl FROM fassung').get()?.['anzahl']), 2)
  } finally {
    datenbank.close()
  }
}

function pruefeAlteDatenLesbar(
  gemeinschaft: ReturnType<typeof gemeinschaftAnwendung>,
  vermietung: ReturnType<typeof vermietungAnwendung>,
): void {
  const buchungen = gemeinschaft.buchungsuebersicht({ von: '2024-01-01', bis: '2024-12-31' })
  assert.equal(buchungen.buchungen[0]?.datum, '2024-03-15')
  assert.equal(buchungen.buchungen[0]?.text, 'Versicherungsbeitrag')
  assert.equal(buchungen.umbuchungen[0]?.betragCent, 2500)

  const versicherung = gemeinschaft
    .verteilung(2024)
    .posten.find((posten) => posten.kostenart?.id === 1)
  assert.equal(versicherung?.anteile[0]?.gewicht, 73)

  const vorschuss = gemeinschaft.vorschuesse(2024).jeEigentuemer[0]?.vorschuesse[0]
  assert.equal(vorschuss?.betragCent, 8000)
  assert.equal(vorschuss?.bankkontoId, 1)

  const abrechnung = gemeinschaft.jahresabrechnung(2024)
  assert.equal(abrechnung.fassung, 2)
  assert.deepEqual(abrechnung.fassungen.map((fassung) => fassung.nummer), [2, 1])
  assert.equal(abrechnung.fassungen[1]?.geoeffnet?.kommentar, 'Beleg ergänzt')
  assert.equal(abrechnung.kostenCent, -47000)
  assert.equal(gemeinschaft.jahresabrechnung(2024, 1).kostenCent, -45000)

  const heizkosten = vermietung.heizkosten(2024).jeEinheit[0]?.zeitraeume[0]?.betragCent
  assert.equal(heizkosten, 1234)
}

test('die Sicherung enthält bestätigte WAL-Änderungen und lässt sich über die Anwendung öffnen', () => {
  const datei = frischeDatenbankdatei()
  const migration = erweiterteMigration()
  const migrationenMitNachtrag = [...migrationen, migration]

  const anwendung = gemeinschaftAnwendung(datei)
  anwendung.stammdatenPflegen(beispielStammdaten)
  anwendung.schliessen()

  const offeneWalDatenbank = new DatabaseSync(datei)
  try {
    offeneWalDatenbank.exec('PRAGMA journal_mode = WAL')
    offeneWalDatenbank.exec('PRAGMA wal_autocheckpoint = 0')
    offeneWalDatenbank
      .prepare('UPDATE gemeinschaft SET name = ? WHERE id = 1')
      .run('Änderung liegt noch im WAL')

    oeffneDatenbank(datei, migrationenMitNachtrag).close()
  } finally {
    offeneWalDatenbank.close()
  }

  const sicherung = sicherungspfad(datei, migration)
  assert.equal(sicherungenImVerzeichnis(datei).length, 1)

  const wiederhergestellt = gemeinschaftAnwendung(sicherung)
  try {
    const stammdaten = wiederhergestellt.stammdaten()
    assert.ok(stammdaten)
    assert.equal(stammdaten.name, 'Änderung liegt noch im WAL')
  } finally {
    wiederhergestellt.schliessen()
  }

  const aktualisiert = new DatabaseSync(datei)
  try {
    assert.ok(
      aktualisiert
        .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'nachfolgende_migration'")
        .get(),
    )
  } finally {
    aktualisiert.close()
  }

  oeffneDatenbank(datei, migrationenMitNachtrag).close()
  assert.equal(sicherungenImVerzeichnis(datei).length, 1)
})

test('ein fehlgeschlagener Schritt rollt alle offenen Migrationen zurück und behält die Sicherung', () => {
  const datei = frischeDatenbankdatei()
  legeBestandVorMigration15An(datei)

  const migration = erweiterteMigration(
    'CREATE TABLE teilweise_ausgefuehrt (id INTEGER PRIMARY KEY); CREATE TABLE gemeinschaft (id INTEGER);',
  )
  const migration15 = migrationen.find((schritt) => schritt.version === 15)
  assert.ok(migration15)
  const sicherung = sicherungspfad(datei, migration15, 14)

  assert.throws(
    () => oeffneDatenbank(datei, [...migrationen, migration]),
    new RegExp(`Migration ${migration.version} \\(test-nachfolgende-migration\\) fehlgeschlagen`),
  )
  assert.ok(readdirSync(dirname(datei)).includes(basename(sicherung)))
  pruefeUnveraendertenBestandVorMigration15(datei)
  pruefeUnveraendertenBestandVorMigration15(sicherung)

  assert.throws(() => oeffneDatenbank(datei, [...migrationen, migration]))
  pruefeUnveraendertenBestandVorMigration15(datei)
  assert.equal(sicherungenImVerzeichnis(datei).length, 1)
})

test('eine nicht prüfbare Sicherung verhindert die Migration mit einer verständlichen Meldung', () => {
  const datei = frischeDatenbankdatei()
  legeBestandVorMigration15An(datei)
  const migration15 = migrationen.find((migration) => migration.version === 15)
  assert.ok(migration15)
  const sicherung = sicherungspfad(datei, migration15, 14)
  mkdirSync(sicherung)

  assert.throws(
    () => oeffneDatenbank(datei),
    /Sicherung des Datenbestands.*Die Datenbank wurde nicht geändert.*Prüfe Schreibrechte, freien Speicherplatz/,
  )
  pruefeUnveraendertenBestandVorMigration15(datei)
})

test('eine gültige Sicherung eines anderen Datenbestands wird nicht wiederverwendet', () => {
  const datei = frischeDatenbankdatei()
  const fremderBestand = frischeDatenbankdatei()
  const migration = erweiterteMigration()
  const migrationenMitNachtrag = [...migrationen, migration]

  const anwendung = gemeinschaftAnwendung(fremderBestand)
  anwendung.stammdatenPflegen({ ...beispielStammdaten, name: 'Anderer Datenbestand' })
  anwendung.schliessen()
  gemeinschaftAnwendung(datei).schliessen()

  const sicherung = sicherungspfad(datei, migration)
  copyFileSync(fremderBestand, sicherung)

  assert.throws(
    () => oeffneDatenbank(datei, migrationenMitNachtrag),
    /Sicherung des Datenbestands.*Datenbank wurde nicht geändert.*vorhandene Sicherungsdatei zu diesem Datenbestand/,
  )

  const unveraendert = new DatabaseSync(datei)
  try {
    assert.equal(
      unveraendert
        .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'nachfolgende_migration'")
        .get(),
      undefined,
    )
    assert.equal(
      Number(unveraendert.prepare('SELECT MAX(version) AS version FROM schema_migrationen').get()?.['version']),
      letzteVersion,
    )
  } finally {
    unveraendert.close()
  }
})

test('neue Datei und In-Memory-Datenbank erhalten keine künstliche Bestandssicherung', () => {
  const migration = erweiterteMigration()
  oeffneDatenbank(':memory:', [...migrationen, migration]).close()

  const datei = frischeDatenbankdatei()
  oeffneDatenbank(datei, [...migrationen, migration]).close()

  assert.deepEqual(sicherungenImVerzeichnis(datei), [])
})

test('ein alter Bestand bleibt nach Migration, Wiederherstellung und Desktop-Import lesbar', async () => {
  const quelle = frischeDatenbankdatei()
  const importZiel = join(dirname(quelle), 'desktop-import.sqlite')
  const migration15 = migrationen.find((migration) => migration.version === 15)
  assert.ok(migration15)
  const sicherung = sicherungspfad(quelle, migration15, 14)

  legeBestandVorMigration15An(quelle)
  await uebernehmeDatenbank(quelle, importZiel)

  const quelleVorher = new DatabaseSync(quelle)
  try {
    assert.equal(
      Number(quelleVorher.prepare('SELECT MAX(version) AS version FROM schema_migrationen').get()?.['version']),
      14,
    )
  } finally {
    quelleVorher.close()
  }
  assert.deepEqual(sicherungenImVerzeichnis(quelle), [])

  const importierteGemeinschaft = gemeinschaftAnwendung(importZiel)
  const importierteVermietung = vermietungAnwendung(importZiel)
  try {
    pruefeAlteDatenLesbar(importierteGemeinschaft, importierteVermietung)
  } finally {
    importierteGemeinschaft.schliessen()
    importierteVermietung.schliessen()
  }

  const gemeinschaft = gemeinschaftAnwendung(quelle)
  const vermietung = vermietungAnwendung(quelle)
  try {
    pruefeAlteDatenLesbar(gemeinschaft, vermietung)
  } finally {
    gemeinschaft.schliessen()
    vermietung.schliessen()
  }
  assert.ok(readdirSync(dirname(quelle)).includes(basename(sicherung)))
  assert.equal(sicherungenImVerzeichnis(quelle).length, 1)

  const wiederhergestellteGemeinschaft = gemeinschaftAnwendung(sicherung)
  const wiederhergestellteVermietung = vermietungAnwendung(sicherung)
  try {
    pruefeAlteDatenLesbar(wiederhergestellteGemeinschaft, wiederhergestellteVermietung)
  } finally {
    wiederhergestellteGemeinschaft.schliessen()
    wiederhergestellteVermietung.schliessen()
  }
})
