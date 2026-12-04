import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { oeffneDatenbank } from '../../src/datenbank/datenbank.ts'
import { erzeugeServer } from '../../src/server/http.ts'
import { gemeinschaftAnwendung, type GemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
  frischeKontexte,
} from '../hilfen/anwendung.ts'

class TestAntwort extends EventEmitter {
  status = 0
  kopf: Record<string, string | number> = {}
  text = ''

  writeHead(status: number, kopf: Record<string, string | number>): this {
    this.status = status
    this.kopf = kopf
    return this
  }

  end(text: string): void {
    this.text = text
    this.emit('finish')
  }
}

function kontoAnlegen(anwendung: GemeinschaftAnwendung, anfangsbestandCent = 0) {
  return anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto',
    zweck: 'bewirtschaftung',
    anfangsbestandCent,
    anfangsjahr: 2025,
  })
}

test('Jahresendbestand ist Anfangsbestand plus Buchungen, Umbuchungen und Vorschüsse', () => {
  const anwendung = frischeAnwendung()
  const giro = kontoAnlegen(anwendung, 100000)
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklage',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 2025,
  })
  const kostenartId = anwendung.kostenartAnlegen({ bezeichnung: 'Sonstiges' })
  const eigentuemerId = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  anwendung.buchungErfassen({ jahr: 2025, datum: '2025-05-01', betragCent: 20000, bankkontoId: giro, kostenartId, text: 'Einnahme' })
  anwendung.buchungErfassen({ jahr: 2025, betragCent: -10000, bankkontoId: giro, kostenartId, text: 'Undatiert' })
  anwendung.buchungErfassen({ jahr: 2025, datum: '2026-02-01', betragCent: -5000, bankkontoId: giro, kostenartId, text: 'Spätere Zahlung' })
  anwendung.umbuchungErfassen({ datum: '2025-08-01', betragCent: 2000, vonBankkontoId: giro, nachBankkontoId: ruecklage, text: 'Umbuchung' })
  anwendung.vorschussErfassen({ zuordnungsjahr: 2025, datum: '2026-01-02', betragCent: 3000, eigentuemerId, bankkontoId: giro })

  const [giro2025, ruecklage2025] = anwendung.jahreskontostaende(2025)
  assert.equal(giro2025?.bewegungenCent, 11000)
  assert.equal(giro2025?.berechneterEndbestandCent, 111000)
  assert.equal(giro2025?.endbestandCent, 111000)
  assert.equal(ruecklage2025?.bewegungenCent, 2000)
  assert.equal(ruecklage2025?.berechneterEndbestandCent, 2000)
  assert.equal(anwendung.jahreskontostaende(2026)[0]?.anfangsbestandCent, 111000)
  assert.equal(anwendung.jahreskontostaende(2026)[0]?.bewegungenCent, -5000)
  assert.equal(anwendung.jahreskontostaende(2026)[0]?.endbestandCent, 106000)
  assert.equal(anwendung.buchungsuebersicht({ jahr: 2025, von: '2025-01-01', bis: '2025-12-31' }).summeCent, 20000)
})

test('ein neuer Anfangsbestand ist Pflicht; null Euro bleibt ein gültiger Wert', () => {
  const anwendung = frischeAnwendung()
  assert.throws(
    () => anwendung.bankkontoAnlegen({ bezeichnung: 'Ohne Bestand', zweck: 'bewirtschaftung' } as never),
    /Anfangsbestand angeben/,
  )
  const mitNull = anwendung.bankkontoAnlegen({
    bezeichnung: 'Neues Konto',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2025,
  })
  anwendung.wirtschaftsperiodeAnlegen(2025)

  const staende = anwendung.jahreskontostaende(2025)
  assert.equal(staende.find((stand) => stand.bankkonto.id === mitNull)?.endbestandCent, 0)
})

test('Anfangsbestand und Folgejahre bleiben nach Neustart berechenbar', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  const bankkontoId = kontoAnlegen(anwendung, 90000)
  const kostenartId = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungErfassen({ jahr: 2025, betragCent: 10000, bankkontoId, kostenartId, text: 'Einnahme' })
  anwendung.buchungErfassen({ jahr: 2026, betragCent: -25000, bankkontoId, kostenartId, text: 'Ausgabe' })
  anwendung.schliessen()

  const wiedereroeffnet = gemeinschaftAnwendung(datei)
  try {
    assert.equal(wiedereroeffnet.jahreskontostaende(2025)[0]?.endbestandCent, 100000)
    assert.equal(wiedereroeffnet.jahreskontostaende(2026)[0]?.anfangsbestandCent, 100000)
    assert.equal(wiedereroeffnet.jahreskontostaende(2026)[0]?.endbestandCent, 75000)
  } finally {
    wiedereroeffnet.schliessen()
  }
})

test('ein bestehendes Konto ohne Anfangsbasis bleibt ohne erfundenen Betrag änderbar', () => {
  const datei = frischeDatenbankdatei()
  const ersteAnwendung = gemeinschaftAnwendung(datei)
  const bankkontoId = kontoAnlegen(ersteAnwendung)
  ersteAnwendung.schliessen()

  const datenbank = oeffneDatenbank(datei)
  datenbank
    .prepare('UPDATE bankkonto SET anfangsbestand_cent = NULL, anfangsjahr = NULL WHERE id = ?')
    .run(bankkontoId)
  datenbank.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    anwendung.bankkontoAendern(bankkontoId, {
      bezeichnung: 'Girokonto umbenannt',
      zweck: 'bewirtschaftung',
    })
    const konto = anwendung.buchungsuebersicht().bankkonten[0]
    assert.equal(konto?.bezeichnung, 'Girokonto umbenannt')
    assert.equal(konto?.anfangsbestandCent, null)
    assert.equal(konto?.anfangsjahr, null)
  } finally {
    anwendung.schliessen()
  }
})

test('die API liefert berechnete Jahresbestände und akzeptiert keine manuelle Jahresüberschreibung', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  const bankkontoId = kontoAnlegen(gemeinschaft, 0)
  gemeinschaft.wirtschaftsperiodeAnlegen(2025)
  const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  const server = erzeugeServer(gemeinschaft, vermietung, 'src/ui', { pdfDrucken: async () => Buffer.alloc(0) })

  async function rufeApi(methode: string, pfad: string, koerper?: unknown): Promise<TestAntwort> {
    const request = Readable.from(koerper === undefined ? [] : [Buffer.from(JSON.stringify(koerper))])
    Object.assign(request, { method: methode, url: pfad })
    const antwort = new TestAntwort()
    const beendet = once(antwort, 'finish')
    server.emit('request', request as IncomingMessage, antwort as unknown as ServerResponse)
    await beendet
    return antwort
  }

  const neuesKontoOhneAnfang = await rufeApi('POST', '/api/bankkonten', {
    bezeichnung: 'Konto ohne Anfang',
    zweck: 'bewirtschaftung',
  })
  assert.equal(neuesKontoOhneAnfang.status, 400)

  const erfasst = await rufeApi('POST', '/api/buchungen', {
    jahr: 2025,
    betragCent: -1234,
    bankkontoId,
    kostenartId,
  })
  assert.equal(erfasst.status, 200)

  const antwort = await rufeApi('GET', '/api/jahreskontostaende?jahr=2025')
  assert.equal(antwort.status, 200)
  assert.equal(JSON.parse(antwort.text).staende[0].endbestandCent, -1234)

  const manuell = await rufeApi('PUT', '/api/jahreskontostaende?jahr=2025', [])
  assert.equal(manuell.status, 404)
})
