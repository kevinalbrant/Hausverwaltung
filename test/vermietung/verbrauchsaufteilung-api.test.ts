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

test('die Vermietungs-API speichert Verbrauchsmengen je Nutzung und liest sie erneut', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const bankkontoId = gemeinschaft.bankkontoAnlegen(beispielBankkonto)
  const kostenartId = gemeinschaft.kostenartAnlegen({
    bezeichnung: 'Gartenwasser',
    umlagefaehig: true,
  })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -10000,
    bankkontoId,
    kostenartId,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, kostenartId, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: einheiten.map((einheitId, stelle) => ({
        einheitId,
        menge: stelle === 0 ? '100' : '0',
      })),
    },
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
  const zweite = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-07-01',
    ende: null,
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste },
    betragCent: 0,
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite },
    betragCent: 0,
  })

  const gedruckteDokumente: string[] = []
  const server = erzeugeServer(gemeinschaft, vermietung, 'src/ui', {
    pdfDrucken: async (html) => {
      gedruckteDokumente.push(html)
      return Buffer.alloc(0)
    },
  })

  async function rufeApi(methode: string, pfad: string, koerper?: unknown): Promise<TestAntwort> {
    const request = Readable.from(
      koerper === undefined ? [] : [Buffer.from(JSON.stringify(koerper))],
    )
    Object.assign(request, { method: methode, url: pfad })
    const antwort = new TestAntwort()
    const beendet = once(antwort, 'finish')
    server.emit('request', request as IncomingMessage, antwort as unknown as ServerResponse)
    await beendet
    return antwort
  }

  const vorher = await rufeApi('GET', '/api/verbrauchsmengen?jahr=2026')
  assert.equal(vorher.status, 200)

  const gespeichert = await rufeApi('PUT', '/api/verbrauchsmengen?jahr=2026', {
    kostenartId,
    einheitId,
    mengen: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, menge: '30' },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, menge: '70' },
    ],
  })
  assert.equal(gespeichert.status, 200)

  const erneut = await rufeApi('GET', '/api/verbrauchsmengen?jahr=2026')
  const inhalt = JSON.parse(erneut.text) as {
    uebersicht: {
      jeEinheit: readonly {
        einheit: { id: number }
        positionen: readonly {
          kostenartId: number
          nutzungen: readonly { ziel: { mietverhaeltnisId?: number }; menge: string | null }[]
        }[]
      }[]
    }
  }
  const position = inhalt.uebersicht.jeEinheit
    .find((zeile) => zeile.einheit.id === einheitId)
    ?.positionen.find((eintrag) => eintrag.kostenartId === kostenartId)

  assert.equal(erneut.status, 200)
  assert.deepEqual(
    position?.nutzungen.map((nutzung) => [nutzung.ziel.mietverhaeltnisId, nutzung.menge]),
    [
      [erste, '30'],
      [zweite, '70'],
    ],
  )

  const pdfPfad = `/api/dokumente/betriebskostenabrechnung/${erste}?jahr=2026`
  assert.equal((await rufeApi('GET', pdfPfad)).status, 200)
  assert.match(gedruckteDokumente[0] ?? '', /Ausgabestand 1/)
  assert.match(gedruckteDokumente[0] ?? '', /Direktverbrauch dieser Nutzung: 30 m³/)

  await rufeApi('PUT', '/api/verbrauchsmengen?jahr=2026', {
    kostenartId,
    einheitId,
    mengen: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, menge: '25' },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, menge: '75' },
    ],
  })
  assert.equal((await rufeApi('GET', pdfPfad)).status, 200)
  assert.match(gedruckteDokumente[1] ?? '', /Ausgabestand 2/)
  assert.match(gedruckteDokumente[1] ?? '', /Direktverbrauch dieser Nutzung: 25 m³/)

  await rufeApi('PUT', '/api/verbrauchsmengen?jahr=2026', {
    kostenartId,
    einheitId,
    mengen: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, menge: '25' },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, menge: '65' },
    ],
  })
  const entwurf = await rufeApi('GET', '/api/betriebskosten?jahr=2026')
  const ausgabestaende = JSON.parse(entwurf.text) as {
    uebersicht: {
      offeneVerbrauchsabrechnungen: number
      ausgabestaende: readonly {
        nummer: number
        mieterName: string
        einheitBezeichnung: string
      }[]
    }
  }
  assert.equal(entwurf.status, 200)
  assert.equal(ausgabestaende.uebersicht.offeneVerbrauchsabrechnungen, 2)
  assert.deepEqual(
    ausgabestaende.uebersicht.ausgabestaende.map((stand) => stand.nummer),
    [2, 1],
  )
  assert.equal(ausgabestaende.uebersicht.ausgabestaende[0]?.mieterName, 'Katrin Uhlig')
  assert.equal(
    (await rufeApi('GET', pdfPfad)).status,
    400,
    'der neue Dokumentstand bleibt gesperrt, solange die Mengen abweichen',
  )

  assert.equal(
    (await rufeApi('GET', `${pdfPfad}&ausgabestand=1`)).status,
    200,
  )
  assert.match(gedruckteDokumente[2] ?? '', /Ausgabestand 1/)
  assert.match(gedruckteDokumente[2] ?? '', /Direktverbrauch dieser Nutzung: 30 m³/)
})
