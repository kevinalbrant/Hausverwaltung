import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { erzeugeServer } from '../../src/server/http.ts'
import { frischeKontexte, legeAchtEinheitenAn } from '../hilfen/anwendung.ts'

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

test('die API erfasst den Jahresbetrag und den ausdrücklich gewählten Rücklagenschlüssel', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  gemeinschaft.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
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

  const vorAuswahl = await rufeApi('GET', '/api/verteilung?jahr=2026')
  const vorher = JSON.parse(vorAuswahl.text) as {
    uebersicht: {
      vollstaendigkeit: { vollstaendig: boolean }
      posten: readonly { kostenart: unknown; bezeichnung: string; schluessel: string | null }[]
    }
  }
  assert.equal(vorAuswahl.status, 200)
  assert.equal(vorher.uebersicht.vollstaendigkeit.vollstaendig, false)
  assert.equal(
    vorher.uebersicht.posten.find((posten) => posten.kostenart === null)?.schluessel,
    null,
  )

  const betragAntwort = await rufeApi(
    'PUT',
    '/api/jahresbetrag-erhaltungsruecklage?jahr=2026',
    { nettoZugefuehrtCent: 250000 },
  )
  const betragErgebnis = JSON.parse(betragAntwort.text) as {
    uebersicht: {
      posten: readonly { kostenart: unknown; betragCent: number; herkunft?: string }[]
      vollstaendigkeit: { vollstaendig: boolean }
    }
  }
  const betragsposten = betragErgebnis.uebersicht.posten.find((posten) => posten.kostenart === null)
  assert.equal(betragAntwort.status, 200)
  assert.equal(betragsposten?.betragCent, -250000)
  assert.equal(betragsposten?.herkunft, 'jahresbetrag')
  assert.equal(betragErgebnis.uebersicht.vollstaendigkeit.vollstaendig, false)

  const schluesselAntwort = await rufeApi(
    'PUT',
    '/api/verteilung/ruecklage?jahr=2026',
    { typ: 'einheitenzahl' },
  )
  const schluesselErgebnis = JSON.parse(schluesselAntwort.text) as {
    uebersicht: {
      posten: readonly { kostenart: unknown; schluessel: string | null; anteile: readonly { betragCent: number }[] }[]
      vollstaendigkeit: { vollstaendig: boolean }
    }
  }
  const schluesselposten = schluesselErgebnis.uebersicht.posten.find((posten) => posten.kostenart === null)
  assert.equal(schluesselAntwort.status, 200)
  assert.equal(schluesselposten?.schluessel, 'einheitenzahl')
  assert.equal(schluesselposten?.anteile.reduce((summe, anteil) => summe + anteil.betragCent, 0), -250000)
  assert.equal(schluesselErgebnis.uebersicht.vollstaendigkeit.vollstaendig, true)
})
