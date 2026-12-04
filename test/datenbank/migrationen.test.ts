import assert from 'node:assert/strict'
import test from 'node:test'

import { oeffneDatenbank } from '../../src/datenbank/datenbank.ts'
import { migrationen, type Migration } from '../../src/datenbank/migrationen.ts'
import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { beispielStammdaten, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

/**
 * Ein künftiger Schema-Schritt, wie ihn ein späteres Ticket mitbringt. Er steht
 * hier stellvertretend für alle folgenden: entscheidend ist nicht, was er tut,
 * sondern dass er auf eine bereits benutzte Datei trifft.
 */
const naechsteMigration: Migration = {
  version: Math.max(...migrationen.map((migration) => migration.version)) + 1,
  name: 'test-nachfolgende-migration',
  sql: 'CREATE TABLE spaeter_hinzugekommen (id INTEGER PRIMARY KEY);',
}

test('eine nachfolgende Migration erhält die bereits erfassten Daten', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  vorher.stammdatenPflegen(beispielStammdaten)
  vorher.schliessen()

  const datenbank = oeffneDatenbank(datei, [...migrationen, naechsteMigration])
  datenbank.close()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(nachher.stammdaten(), beispielStammdaten)
  } finally {
    nachher.schliessen()
  }
})

test('bereits angewendete Migrationen laufen kein zweites Mal', () => {
  const datei = frischeDatenbankdatei()

  const erweitert = [...migrationen, naechsteMigration]
  oeffneDatenbank(datei, erweitert).close()

  // Dieselbe Liste erneut anzuwenden würde die Tabelle ein zweites Mal anlegen
  // und scheitern, wenn die Buchführung über schema_migrationen nicht griffe.
  assert.doesNotThrow(() => oeffneDatenbank(datei, erweitert).close())
})

test('die Personentage-Migration erhält alte Jahreswerte und ergänzt eine eigene Stichtagstabelle', () => {
  const datei = frischeDatenbankdatei()
  const alterStand = oeffneDatenbank(
    datei,
    migrationen.filter((migration) => migration.version <= 23),
  )
  alterStand.exec(`
    INSERT INTO eigentuemer (id, name, strasse, plz, ort)
      VALUES (1, 'Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO einheit (id, bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
      VALUES (1, 'Wohnung 1', 1000, 6840);
    INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id)
      VALUES (1, '0001-01-01', 1);
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2026);
    INSERT INTO personenzahl (jahr, einheit_id, anzahl) VALUES (2026, 1, 2);
  `)
  alterStand.close()

  const aktualisiert = oeffneDatenbank(datei)
  try {
    assert.deepEqual(
      aktualisiert
        .prepare('SELECT jahr, einheit_id, anzahl FROM personenzahl')
        .all()
        .map((zeile) => [Number(zeile['jahr']), Number(zeile['einheit_id']), Number(zeile['anzahl'])]),
      [[2026, 1, 2]],
    )
    assert.deepEqual(aktualisiert.prepare('SELECT * FROM personenzahl_aenderung').all(), [])
    assert.deepEqual(aktualisiert.prepare('PRAGMA foreign_key_check').all(), [])
  } finally {
    aktualisiert.close()
  }
})

test('die Migration übernimmt das Jahresdatum aus dem alten Zahlungstag und lässt ihn stehen', () => {
  const datei = frischeDatenbankdatei()
  const alteVersion = oeffneDatenbank(datei, migrationen.slice(0, 20))
  alteVersion.exec(`
    INSERT INTO bankkonto (bezeichnung, zweck) VALUES ('Girokonto', 'bewirtschaftung');
    INSERT INTO kostenart (bezeichnung, umlagefaehig) VALUES ('Versicherung', 1);
    INSERT INTO buchung (datum, betrag_cent, bankkonto_id, kostenart_id, buchungstext, umlagerelevant)
      VALUES ('2024-12-31', -10000, 1, 1, 'Rechnung 2025', 1);
  `)
  alteVersion.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    const [buchung] = anwendung.buchungsuebersicht().buchungen
    assert.ok(buchung !== undefined)
    assert.equal(buchung.jahr, 2024)
    assert.equal(buchung.datum, '2024-12-31')
    assert.equal(buchung.text, 'Rechnung 2025')
  } finally {
    anwendung.schliessen()
  }
})

test('feste Eurobeträge bekommen einen eigenen Schlüssel und alte relative Gewichte bleiben erhalten', () => {
  const datei = frischeDatenbankdatei()
  const alterStand = oeffneDatenbank(
    datei,
    migrationen.filter((migration) => migration.version <= 21),
  )
  alterStand.exec(`
    INSERT INTO eigentuemer (id, name, strasse, plz, ort)
      VALUES (1, 'Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO einheit (id, bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
      VALUES (1, 'Wohnung 1', 400, 5000), (2, 'Wohnung 2', 600, 7000);
    INSERT INTO kostenart (id, bezeichnung, umlagefaehig)
      VALUES (1, 'Altbestand', 1), (2, 'Bisher nicht festgelegt', 1);
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2024);
    INSERT INTO umlageschluessel (jahr, kostenart_id, typ)
      VALUES (2024, 1, 'festeAnteile');
    INSERT INTO fester_anteil (jahr, kostenart_id, einheit_id, gewicht)
      VALUES (2024, 1, 1, 73), (2024, 1, 2, 27);
  `)
  alterStand.close()

  const datenbank = oeffneDatenbank(datei)
  try {
    assert.deepEqual(
      datenbank
        .prepare('SELECT kostenart_id, typ FROM umlageschluessel WHERE jahr = 2024 ORDER BY kostenart_id')
        .all()
        .map((zeile) => [Number(zeile['kostenart_id']), String(zeile['typ'])]),
      [
        [1, 'festeAnteile'],
        [2, 'miteigentumsanteil'],
      ],
    )
    assert.deepEqual(
      datenbank
        .prepare('SELECT einheit_id, gewicht FROM fester_anteil WHERE jahr = 2024 ORDER BY einheit_id')
        .all()
        .map((zeile) => [Number(zeile['einheit_id']), Number(zeile['gewicht'])]),
      [
        [1, 73],
        [2, 27],
      ],
    )
    assert.deepEqual(datenbank.prepare('PRAGMA foreign_key_check').all(), [])
    assert.ok(
      datenbank
        .prepare("SELECT sql FROM sqlite_schema WHERE name = 'umlageschluessel'")
        .get()?.['sql']
        ?.toString()
        .includes('festeEurobetraege'),
    )
  } finally {
    datenbank.close()
  }
})

test('die Verbrauchsmigration erweitert die Schlüsselauswahl und erhält alte Beträge', () => {
  const datei = frischeDatenbankdatei()
  const stand22 = oeffneDatenbank(datei, migrationen.slice(0, 22))
  stand22.exec(`
    INSERT INTO eigentuemer (id, name, strasse, plz, ort)
      VALUES (1, 'Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO einheit (id, bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
      VALUES (1, 'Wohnung 1', 500, 5000), (2, 'Wohnung 2', 500, 5000);
    INSERT INTO kostenart (id, bezeichnung, umlagefaehig)
      VALUES (1, 'Alte Anteile', 1), (2, 'Alte Beträge', 1);
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2026);
    INSERT INTO umlageschluessel (jahr, kostenart_id, typ)
      VALUES (2026, 1, 'festeAnteile'), (2026, 2, 'festeEurobetraege');
    INSERT INTO fester_anteil (jahr, kostenart_id, einheit_id, gewicht)
      VALUES (2026, 1, 1, 73), (2026, 1, 2, 27);
    INSERT INTO fester_eurobetrag (jahr, kostenart_id, einheit_id, betrag_cent)
      VALUES (2026, 2, 1, -12500), (2026, 2, 2, -37500);
  `)
  stand22.close()

  const datenbank = oeffneDatenbank(datei)
  try {
    assert.deepEqual(
      datenbank
        .prepare('SELECT kostenart_id, typ FROM umlageschluessel WHERE jahr = 2026 ORDER BY kostenart_id')
        .all()
        .map((zeile) => [Number(zeile['kostenart_id']), String(zeile['typ'])]),
      [[1, 'festeAnteile'], [2, 'festeEurobetraege']],
    )
    assert.deepEqual(
      datenbank
        .prepare('SELECT kostenart_id, einheit_id, wert FROM (SELECT kostenart_id, einheit_id, gewicht AS wert FROM fester_anteil UNION ALL SELECT kostenart_id, einheit_id, betrag_cent AS wert FROM fester_eurobetrag) ORDER BY kostenart_id, einheit_id')
        .all()
        .map((zeile) => [Number(zeile['kostenart_id']), Number(zeile['einheit_id']), Number(zeile['wert'])]),
      [[1, 1, 73], [1, 2, 27], [2, 1, -12500], [2, 2, -37500]],
    )
    assert.ok(
      String(datenbank.prepare("SELECT sql FROM sqlite_schema WHERE name = 'umlageschluessel'").get()?.['sql'])
        .includes("'verbrauch'"),
    )
    assert.deepEqual(datenbank.prepare('PRAGMA foreign_key_check').all(), [])
  } finally {
    datenbank.close()
  }
})

test('die Migration weist vorhandenen Vorschüssen das erste Bankkonto zu', () => {
  const datei = frischeDatenbankdatei()

  // Der Stand vor Ticket 19: ein Vorschuss ohne Bankkonto. Hier ausnahmsweise
  // über das Schema erfasst — die Anwendungsschnittstelle kennt diesen Stand
  // nicht mehr, und geprüft wird gerade der Übergang.
  const alt = oeffneDatenbank(
    datei,
    migrationen.filter((migration) => migration.version < 15),
  )
  alt.exec(`
    INSERT INTO bankkonto (bezeichnung, zweck) VALUES ('Girokonto WEG', 'bewirtschaftung');
    INSERT INTO eigentuemer (name, strasse, plz, ort)
      VALUES ('Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2026);
    INSERT INTO vorschuss (datum, betrag_cent, eigentuemer_id)
      VALUES ('2026-01-03', 24000, 1);
  `)
  alt.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    const uebersicht = anwendung.vorschuesse(2026)
    const [konto] = uebersicht.bankkonten
    assert.ok(konto !== undefined)
    assert.deepEqual(
      uebersicht.jeEigentuemer
        .flatMap((zeile) => zeile.vorschuesse)
        .map((eintrag) => eintrag.bankkontoId),
      [konto.id],
    )
    // Und der Stand zählt ihn von da an mit.
    assert.equal(konto.standCent, 24000)
  } finally {
    anwendung.schliessen()
  }
})

test('die Vorschussmigration übernimmt bisherige Jahreszuordnung und Zahlungstage', () => {
  const datei = frischeDatenbankdatei()
  const alt = oeffneDatenbank(datei, migrationen.slice(0, 24))
  alt.exec(`
    INSERT INTO eigentuemer (id, name, strasse, plz, ort)
      VALUES (1, 'Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO bankkonto (id, bezeichnung, zweck)
      VALUES (1, 'Girokonto', 'bewirtschaftung');
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2025), (2026);
    INSERT INTO vorschuss (id, datum, betrag_cent, eigentuemer_id, bankkonto_id)
      VALUES (1, '2026-01-03', 24000, 1, 1), (2, '2025-03-15', -34000, 1, 1);
  `)
  alt.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    const nach2025 = anwendung.vorschuesse(2025).jeEigentuemer[0]?.vorschuesse ?? []
    const nach2026 = anwendung.vorschuesse(2026).jeEigentuemer[0]?.vorschuesse ?? []
    assert.deepEqual(
      nach2025.map(({ datum, betragCent, zuordnungsjahr, zuordnungsmonat }) => ({
        datum,
        betragCent,
        zuordnungsjahr,
        zuordnungsmonat,
      })),
      [{ datum: '2025-03-15', betragCent: -34000, zuordnungsjahr: 2025, zuordnungsmonat: null }],
    )
    assert.deepEqual(
      nach2026.map(({ datum, betragCent, zuordnungsjahr, zuordnungsmonat }) => ({
        datum,
        betragCent,
        zuordnungsjahr,
        zuordnungsmonat,
      })),
      [{ datum: '2026-01-03', betragCent: 24000, zuordnungsjahr: 2026, zuordnungsmonat: null }],
    )
  } finally {
    anwendung.schliessen()
  }
})

test('alte gespeicherte Fassungen beeinflussen die Live-Abrechnung nicht', () => {
  const datei = frischeDatenbankdatei()
  const alterStand = oeffneDatenbank(datei, migrationen.slice(0, 19))
  const historischesVermoegen = {
    stichtag: '2024-12-31',
    bankkonten: [
      {
        id: 1,
        bezeichnung: 'Girokonto WEG',
        zweck: 'bewirtschaftung',
        standCent: 27500,
      },
    ],
    erhaltungsruecklageCent: null,
    summeCent: 27500,
  }
  const historischeZahlen = {
    jahr: 2024,
    gesamtaufstellung: [],
    kostenCent: 0,
    verteiltCent: 0,
    einzelabrechnungen: [],
    vorschuesseCent: 0,
    nichtZugeordneteVorschuesseCent: 0,
    vermoegen: historischesVermoegen,
  }

  alterStand.exec(
    "INSERT INTO wirtschaftsperiode (jahr) VALUES (2024); " +
      "INSERT INTO bankkonto (id, bezeichnung, zweck) " +
      "VALUES (1, 'Girokonto WEG', 'bewirtschaftung');",
  )
  alterStand
    .prepare('INSERT INTO fassung (jahr, nummer, abgeschlossen_am, zahlen) VALUES (?, ?, ?, ?)')
    .run(2024, 1, '2025-01-15T10:00:00.000Z', JSON.stringify(historischeZahlen))
  alterStand.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    const abrechnung = anwendung.jahresabrechnung(2024)
    assert.equal(abrechnung.kostenCent, 0)
    assert.equal(abrechnung.jahreskontostaende?.length, 1)
    assert.equal(abrechnung.jahreskontostaende?.[0]?.endbestandCent, null)
  } finally {
    anwendung.schliessen()
  }
})

test('die Kontobasis stammt vom neuesten Anfangs- oder Endbestand', () => {
  const datei = frischeDatenbankdatei()
  const alteVersion = oeffneDatenbank(datei, migrationen.filter((migration) => migration.version < 34))
  alteVersion.exec(`
    INSERT INTO bankkonto (id, bezeichnung, zweck) VALUES (1, 'Girokonto', 'bewirtschaftung');
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2024), (2025);
    INSERT INTO jahreskontostand (jahr, bankkonto_id, anfangsbestand_cent, anfangsbestand_herkunft, endbestand_cent)
      VALUES (2024, 1, 10000, 'kontoauszug', NULL), (2025, 1, NULL, NULL, 50000);
  `)
  alteVersion.close()

  const aktuell = oeffneDatenbank(datei)
  try {
    const konto = aktuell
      .prepare('SELECT anfangsbestand_cent, anfangsjahr FROM bankkonto WHERE id = 1')
      .get()
    assert.equal(Number(konto?.['anfangsbestand_cent']), 50000)
    assert.equal(Number(konto?.['anfangsjahr']), 2026)
  } finally {
    aktuell.close()
  }
})

test('die optionale Vermietung startet für Bestände mit Mietern aktiv und sonst ausgeschaltet', () => {
  const mitMietverhaeltnis = frischeDatenbankdatei()
  const leer = frischeDatenbankdatei()
  const vorOptionalerVermietung = migrationen.filter((migration) => migration.version <= 28)
  const bisherigeVersion = oeffneDatenbank(mitMietverhaeltnis, vorOptionalerVermietung)
  bisherigeVersion.exec(`
    INSERT INTO eigentuemer (id, name, strasse, plz, ort)
      VALUES (1, 'Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO einheit (id, bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
      VALUES (1, 'Wohnung 1', 1000, 6840);
    INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id)
      VALUES (1, '0001-01-01', 1);
    INSERT INTO mietverhaeltnis (
      einheit_id, mieter_name, mieter_strasse, mieter_plz, mieter_ort,
      beginn, ende, personenzahl, betriebskosten_vorauszahlung_monatlich_cent,
      heizkosten_vorauszahlung_monatlich_cent, kaltmiete_monatlich_cent
    ) VALUES (1, 'Katrin Uhlig', 'Lindenstraße 7', '30159', 'Hannover',
              '2026-01-01', NULL, 2, 9000, 6500, 78000);
  `)
  bisherigeVersion.close()
  oeffneDatenbank(leer, vorOptionalerVermietung).close()

  const bestand = oeffneDatenbank(mitMietverhaeltnis)
  const ohneMieter = oeffneDatenbank(leer)
  try {
    assert.equal(
      Number(bestand.prepare('SELECT vermietungsbereich_aktiv FROM anwendungseinstellungen').get()?.['vermietungsbereich_aktiv']),
      1,
    )
    assert.equal(
      Number(ohneMieter.prepare('SELECT vermietungsbereich_aktiv FROM anwendungseinstellungen').get()?.['vermietungsbereich_aktiv']),
      0,
    )
    assert.equal(Number(bestand.prepare('SELECT COUNT(*) AS anzahl FROM mietverhaeltnis').get()?.['anzahl']), 1)
    assert.deepEqual(bestand.prepare('PRAGMA foreign_key_check').all(), [])
  } finally {
    bestand.close()
    ohneMieter.close()
  }
})

test('die optionale Personenzahl-Migration erhält Mietverhältnisse und ihre Heizkostenbezüge', () => {
  const datei = frischeDatenbankdatei()
  const version29 = oeffneDatenbank(datei, migrationen.slice(0, -1))
  version29.exec(`
    INSERT INTO eigentuemer (id, name, strasse, plz, ort)
      VALUES (1, 'Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO einheit (id, bezeichnung, miteigentumsanteil, wohnflaeche_quadratdezimeter)
      VALUES (1, 'Wohnung 1', 1000, 6840);
    INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id)
      VALUES (1, '0001-01-01', 1);
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2026);
    INSERT INTO mietverhaeltnis (
      id, einheit_id, mieter_name, mieter_strasse, mieter_plz, mieter_ort,
      beginn, ende, personenzahl, betriebskosten_vorauszahlung_monatlich_cent,
      heizkosten_vorauszahlung_monatlich_cent, kaltmiete_monatlich_cent
    ) VALUES (1, 1, 'Katrin Uhlig', 'Lindenstraße 7', '30159', 'Hannover',
              '2026-01-01', NULL, 3, 9000, 6500, 78000);
    INSERT INTO heizkostenbetrag (jahr, mietverhaeltnis_id, einheit_id, betrag_cent)
      VALUES (2026, 1, NULL, 84000);
    INSERT INTO geleistete_vorauszahlung (jahr, mietverhaeltnis_id, art, betrag_cent)
      VALUES (2026, 1, 'betriebskosten', 108000);
  `)
  version29.close()

  const aktuell = oeffneDatenbank(datei)
  try {
    const bestaetigtePersonenzahl = aktuell
      .prepare('SELECT personenzahl, personenzahl_erfasst FROM mietverhaeltnis WHERE id = 1')
      .get()
    assert.equal(Number(bestaetigtePersonenzahl?.['personenzahl']), 3)
    assert.equal(Number(bestaetigtePersonenzahl?.['personenzahl_erfasst']), 1)
    aktuell.prepare(`
      INSERT INTO mietverhaeltnis (
        einheit_id, mieter_name, mieter_strasse, mieter_plz, mieter_ort,
        beginn, ende, personenzahl, betriebskosten_vorauszahlung_monatlich_cent,
        heizkosten_vorauszahlung_monatlich_cent, kaltmiete_monatlich_cent, personenzahl_erfasst
      ) VALUES (1, 'Neuer Mieter', 'Lindenstraße 7', '30159', 'Hannover',
                '2027-01-01', NULL, 0, 9000, 6500, 0, 0)
    `).run()
    assert.deepEqual(
      aktuell
        .prepare('SELECT jahr, mietverhaeltnis_id, betrag_cent FROM heizkostenbetrag')
        .all()
        .map((zeile) => [Number(zeile['jahr']), Number(zeile['mietverhaeltnis_id']), Number(zeile['betrag_cent'])]),
      [[2026, 1, 84000]],
    )
    assert.deepEqual(
      aktuell
        .prepare('SELECT jahr, mietverhaeltnis_id, art, betrag_cent FROM geleistete_vorauszahlung')
        .all()
        .map((zeile) => [Number(zeile['jahr']), Number(zeile['mietverhaeltnis_id']), String(zeile['art']), Number(zeile['betrag_cent'])]),
      [[2026, 1, 'betriebskosten', 108000]],
    )
    const neuePersonenzahl = aktuell
      .prepare('SELECT personenzahl, personenzahl_erfasst FROM mietverhaeltnis WHERE id = 2')
      .get()
    assert.equal(Number(neuePersonenzahl?.['personenzahl']), 0)
    assert.equal(Number(neuePersonenzahl?.['personenzahl_erfasst']), 0)
    assert.deepEqual(aktuell.prepare('PRAGMA foreign_key_check').all(), [])
  } finally {
    aktuell.close()
  }
})
