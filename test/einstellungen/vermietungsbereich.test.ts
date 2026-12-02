import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { anwendungseinstellungenAnwendung } from '../../src/einstellungen/anwendung.ts'
import { erzeugeServer } from '../../src/server/http.ts'
import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { vermietungAnwendung } from '../../src/vermietung/anwendung.ts'
import { beispielEigentuemer, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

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

test('der Vermietungsbereich lässt sich über die API dauerhaft aus- und einschalten, ohne Daten zu ändern', async (t) => {
  const datei = frischeDatenbankdatei()
  const gemeinschaft = gemeinschaftAnwendung(datei)
  const vermietung = vermietungAnwendung(datei)
  let einstellungen = anwendungseinstellungenAnwendung(datei)
  const server = erzeugeServer(gemeinschaft, vermietung, 'src/ui', {
    pdfDrucken: async () => Buffer.alloc(0),
    anwendungseinstellungen: einstellungen,
  })
  t.after(() => {
    server.close()
    einstellungen.schliessen()
    vermietung.schliessen()
    gemeinschaft.schliessen()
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

  const eigentuemerId = gemeinschaft.eigentuemerAnlegen(beispielEigentuemer)
  const einheitId = gemeinschaft.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 1000,
    wohnflaecheQuadratdezimeter: 6840,
    eigentuemerId,
  })
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const mietverhaeltnisId = vermietung.mietverhaeltnisAnlegen({
    einheitId,
    mieter: {
      name: 'Katrin Uhlig',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-01-01',
    ende: null,
    personenzahl: 2,
    betriebskostenvorauszahlungMonatlichCent: 9000,
    heizkostenvorauszahlungMonatlichCent: 6500,
  })
  const gemeinschaftVorher = gemeinschaft.einheitenuebersicht()

  const anfang = await rufeApi('GET', '/api/einstellungen/vermietung')
  assert.equal(anfang.status, 200)
  assert.deepEqual(JSON.parse(anfang.text), { aktiviert: false })

  const ungueltig = await rufeApi('PUT', '/api/einstellungen/vermietung', { aktiviert: 'ja' })
  assert.equal(ungueltig.status, 400)

  const eingeschaltet = await rufeApi('PUT', '/api/einstellungen/vermietung', { aktiviert: true })
  assert.equal(eingeschaltet.status, 200)
  assert.deepEqual(JSON.parse(eingeschaltet.text), { aktiviert: true })

  const ausgeschaltet = await rufeApi('PUT', '/api/einstellungen/vermietung', { aktiviert: false })
  assert.equal(ausgeschaltet.status, 200)
  assert.deepEqual(JSON.parse(ausgeschaltet.text), { aktiviert: false })

  einstellungen.schliessen()
  einstellungen = anwendungseinstellungenAnwendung(datei)
  assert.equal(einstellungen.vermietungsbereichAktiv(), false)
  assert.deepEqual(gemeinschaft.einheitenuebersicht(), gemeinschaftVorher)
  const mieter = vermietung
    .mietverhaeltnisse(2026)
    .jeEinheit.find((zeile) => zeile.einheit.id === einheitId)?.mietverhaeltnisse
  assert.equal(mieter?.length, 1)
  assert.equal(mieter?.[0]?.id, mietverhaeltnisId)
  assert.equal(mieter?.[0]?.kaltmieteMonatlichCent, 0)
})
