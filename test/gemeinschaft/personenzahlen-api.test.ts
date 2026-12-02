import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { erzeugeServer } from '../../src/server/http.ts'
import { beispielBankkonto, frischeKontexte, legeAchtEinheitenAn } from '../hilfen/anwendung.ts'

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

test('die API speichert einen Stichtag und gibt die sichtbare Personentageverteilung zurück', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const bankkontoId = gemeinschaft.bankkontoAnlegen(beispielBankkonto)
  const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  gemeinschaft.umlageschluesselFestlegen(2026, kostenartId, { typ: 'personenzahl' })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -80000,
    bankkontoId,
    kostenartId,
  })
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

  for (const einheitId of einheiten) {
    const gespeichert = await rufeApi('POST', '/api/personenzahlen?jahr=2026', {
      einheitId,
      gueltigAb: '2026-01-01',
      anzahl: 1,
    })
    assert.equal(gespeichert.status, 200)
  }

  const antwort = await rufeApi('GET', '/api/verteilung?jahr=2026')
  const inhalt = JSON.parse(antwort.text) as {
    uebersicht: {
      personenzeiten: readonly { einheitId: number; personentage: number | null }[]
      posten: readonly {
        kostenart: { id: number } | null
        anteile: readonly { betragCent: number }[]
      }[]
      vollstaendigkeit: { vollstaendig: boolean }
    }
  }

  assert.equal(antwort.status, 200)
  assert.deepEqual(
    inhalt.uebersicht.personenzeiten.map((eintrag) => eintrag.personentage),
    Array(8).fill(365),
  )
  assert.deepEqual(
    inhalt.uebersicht.posten.find((posten) => posten.kostenart?.id === kostenartId)?.anteile.map(
      (anteil) => anteil.betragCent,
    ),
    Array(8).fill(-10000),
  )
  assert.equal(inhalt.uebersicht.vollstaendigkeit.vollstaendig, true)
})
