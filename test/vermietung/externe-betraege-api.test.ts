import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { erzeugeServer } from '../../src/server/http.ts'
import {
  beispielBankkonto,
  beispielStammdaten,
  frischeKontexte,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

class TestAntwort extends EventEmitter {
  status = 0
  text = ''

  writeHead(status: number): this {
    this.status = status
    return this
  }

  end(text: string | Buffer): void {
    this.text = typeof text === 'string' ? text : text.toString('utf8')
    this.emit('finish')
  }
}

test('die Vermietungs-API speichert externe Beträge je Nutzung und liest ihre Quelle wieder', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const bankkontoId = gemeinschaft.bankkontoAnlegen(beispielBankkonto)
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  const vorlage = {
    einheitId,
    mieter: {
      name: 'Katrin Uhlig',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-01-01',
    ende: '2026-06-30',
    betriebskostenvorauszahlungMonatlichCent: 9000,
    heizkostenvorauszahlungMonatlichCent: 6500,
  } as const
  const erste = vermietung.mietverhaeltnisAnlegen(vorlage)
  const zweite = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01', ende: null })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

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

  const gespeichert = await rufeApi('PUT', '/api/externe-betraege?jahr=2026', {
    kostenartId: heizung,
    einheitId,
    quelle: 'Messdienst 2026',
    betraege: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, betragCent: 4000 },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, betragCent: 6000 },
    ],
  })
  assert.equal(gespeichert.status, 200)
  const gelesen = await rufeApi('GET', '/api/externe-betraege?jahr=2026')
  const externe = JSON.parse(gelesen.text) as {
    uebersicht: {
      positionen: readonly {
        kostenartId: number
        quelle: string | null
        status: string
        nutzungen: readonly { ziel: { mietverhaeltnisId?: number }; betragCent: number | null }[]
      }[]
    }
  }
  const position = externe.uebersicht.positionen.find((zeile) => zeile.kostenartId === heizung)
  assert.equal(gelesen.status, 200)
  assert.equal(position?.quelle, 'Messdienst 2026')
  assert.equal(position?.status, 'vollstaendig')
  assert.deepEqual(
    position?.nutzungen.map((nutzung) => [nutzung.ziel.mietverhaeltnisId, nutzung.betragCent]),
    [
      [erste, 4000],
      [zweite, 6000],
    ],
  )

  const abrechnung = await rufeApi('GET', '/api/betriebskosten?jahr=2026')
  const stand = JSON.parse(abrechnung.text) as {
    uebersicht: {
      abrechnungen: readonly {
        mietverhaeltnis: { id: number }
        positionen: readonly { bezeichnung: string; betragCent: number | null }[]
      }[]
    }
  }
  const erstePosition = stand.uebersicht.abrechnungen
    .find((zeile) => zeile.mietverhaeltnis.id === erste)
    ?.positionen.find((zeile) => zeile.bezeichnung === 'Heizung')
  assert.equal(abrechnung.status, 200)
  assert.equal(erstePosition?.betragCent, -4000)
})

test('die Vermietungs-API ordnet Altbeträge nur mit gewählter Kostenart und Quelle zu', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const bankkontoId = gemeinschaft.bankkontoAnlegen(beispielBankkonto)
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  const vorlage = {
    einheitId,
    mieter: {
      name: 'Katrin Uhlig',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-01-01',
    ende: '2026-06-30',
    betriebskostenvorauszahlungMonatlichCent: 9000,
    heizkostenvorauszahlungMonatlichCent: 6500,
  } as const
  const erste = vermietung.mietverhaeltnisAnlegen(vorlage)
  const zweite = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01', ende: null })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste },
    betragCent: 4000,
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite },
    betragCent: 6000,
  })

  const server = erzeugeServer(gemeinschaft, vermietung, 'src/ui', { pdfDrucken: async () => Buffer.alloc(0) })
  const request = Readable.from([
    Buffer.from(JSON.stringify({ kostenartId: heizung, einheitId, quelle: 'Alte Abrechnung 2026' })),
  ])
  Object.assign(request, {
    method: 'POST',
    url: '/api/externe-betraege/uebernehmen-heizkosten?jahr=2026',
  })
  const antwort = new TestAntwort()
  const beendet = once(antwort, 'finish')
  server.emit('request', request as IncomingMessage, antwort as unknown as ServerResponse)
  await beendet

  const inhalt = JSON.parse(antwort.text) as {
    uebersicht: {
      positionen: readonly {
        kostenartId: number
        quelle: string | null
        status: string
        alteHeizkostenUebernommen: boolean
      }[]
    }
  }
  const position = inhalt.uebersicht.positionen.find((zeile) => zeile.kostenartId === heizung)
  assert.equal(antwort.status, 200)
  assert.equal(position?.quelle, 'Alte Abrechnung 2026')
  assert.equal(position?.status, 'vollstaendig')
  assert.equal(position?.alteHeizkostenUebernommen, true)
  assert.equal(vermietung.heizkosten(2026).summeCent, 10000)
})
