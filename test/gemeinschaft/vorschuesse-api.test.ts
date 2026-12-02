import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { erzeugeServer } from '../../src/server/http.ts'
import { beispielBankkonto, beispielEigentuemer, frischeKontexte } from '../hilfen/anwendung.ts'

class TestAntwort extends EventEmitter {
  status = 0
  text = ''

  writeHead(status: number): this {
    this.status = status
    return this
  }

  end(text: string): void {
    this.text = text
    this.emit('finish')
  }
}

test('die API übernimmt einen bestätigten Monatsstapel und wiederholt ihn ohne Duplikate', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  const eigentuemerId = gemeinschaft.eigentuemerAnlegen(beispielEigentuemer)
  const bankkontoId = gemeinschaft.bankkontoAnlegen(beispielBankkonto)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const server = erzeugeServer(gemeinschaft, vermietung, 'src/ui', {
    pdfDrucken: async () => Buffer.alloc(0),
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

  const eingabe = {
    bestaetigt: true,
    idempotenzschluessel: 'api-stapel-2026-vera',
    zuordnungsjahr: 2026,
    eigentuemerId,
    bankkontoId,
    zahlungen: Array.from({ length: 12 }, (_, index) => ({
      zuordnungsmonat: index + 1,
      betragCent: 25000,
    })),
  }
  const ersteAntwort = await rufeApi('POST', '/api/vorschuesse/stapel?jahr=2026', eingabe)
  const erste = JSON.parse(ersteAntwort.text) as {
    ids: readonly number[]
    uebersicht: { summeCent: number }
  }

  assert.equal(ersteAntwort.status, 200)
  assert.equal(erste.ids.length, 12)
  assert.equal(erste.uebersicht.summeCent, 300000)

  const wiederholung = await rufeApi('POST', '/api/vorschuesse/stapel?jahr=2026', eingabe)
  const zweite = JSON.parse(wiederholung.text) as {
    ids: readonly number[]
    uebersicht: { summeCent: number }
  }
  assert.equal(wiederholung.status, 200)
  assert.deepEqual(zweite.ids, erste.ids)
  assert.equal(zweite.uebersicht.summeCent, 300000)

  const auskunft = await rufeApi('GET', '/api/vorschuesse?jahr=2026')
  const stand = JSON.parse(auskunft.text) as {
    uebersicht: {
      summeCent: number
      jeEigentuemer: readonly { vorschuesse: readonly { datum: string | null }[] }[]
    }
  }
  assert.equal(auskunft.status, 200)
  assert.equal(stand.uebersicht.summeCent, 300000)
  assert.deepEqual(
    stand.uebersicht.jeEigentuemer[0]?.vorschuesse.map((vorschuss) => vorschuss.datum),
    Array(12).fill(null),
  )
})
