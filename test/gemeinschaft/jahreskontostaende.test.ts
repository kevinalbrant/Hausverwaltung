import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import test from 'node:test'

import { erzeugeServer } from '../../src/server/http.ts'
import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
  type JahreskontostandEingabe,
} from '../../src/gemeinschaft/anwendung.ts'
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

function aufbau(anwendung: GemeinschaftAnwendung) {
  const bankkontoId = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto',
    zweck: 'bewirtschaftung',
  })
  anwendung.wirtschaftsperiodeAnlegen(2025)
  return bankkontoId
}

function jahresbestande(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  fassung?: number,
) {
  const staende = anwendung.jahresabrechnung(jahr, fassung).jahreskontostaende
  assert.ok(staende !== null, 'Die Fassung sollte Jahresbestände enthalten.')
  return staende
}

function speichereJahreskontostand(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  bankkontoId: number,
  eingabe: JahreskontostandEingabe,
): void {
  anwendung.jahreskontostaendeSpeichern(jahr, [{ bankkontoId, ...eingabe }])
}

test('Jahresbestände sind unabhängig von Buchungen und Vorschüssen persistent', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  const bankkontoId = aufbau(anwendung)
  const eigentuemerId = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const kostenartId = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })

  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: 0,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 125000,
  })
  const buchung = anwendung.buchungErfassen({
    jahr: 2025,
    datum: '2025-03-01',
    betragCent: -40000,
    bankkontoId,
    kostenartId,
    text: 'Versicherung',
  })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungAendern(buchung, {
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -40000,
    bankkontoId,
    kostenartId,
    text: 'Versicherung, Jahr berichtigt',
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2025-04-01',
    betragCent: 40000,
    eigentuemerId,
    bankkontoId,
  })

  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 125000)
  assert.equal(jahresbestande(anwendung, 2026)[0]?.endbestandCent, null)
  assert.equal(anwendung.jahresabrechnung(2025).vermoegen?.bankkonten[0]?.standCent, 40000)
  anwendung.schliessen()

  const wiedereroeffnet = gemeinschaftAnwendung(datei)
  try {
    const [stand] = jahresbestande(wiedereroeffnet, 2025)
    assert.equal(stand?.anfangsbestandCent, 0)
    assert.equal(stand?.anfangsbestandHerkunft, 'kontoauszug')
    assert.equal(stand?.endbestandCent, 125000)
    assert.equal(stand?.endbestandHerkunft, 'kontoauszug')
  } finally {
    wiedereroeffnet.schliessen()
  }
})

test('Jahreskontostand zählt undatierte Buchungen im Zuordnungsjahr und datierte im Zahlungsjahr', () => {
  const anwendung = frischeAnwendung()
  const bewirtschaftung = anwendung.bankkontoAnlegen({ bezeichnung: 'Girokonto', zweck: 'bewirtschaftung' })
  const ruecklage = anwendung.bankkontoAnlegen({ bezeichnung: 'Rücklage', zweck: 'erhaltungsruecklage' })
  const kostenartId = anwendung.kostenartAnlegen({ bezeichnung: 'Sonstiges' })
  const eigentuemerId = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.wirtschaftsperiodeAnlegen(2026)
  speichereJahreskontostand(anwendung, 2025, bewirtschaftung, {
    anfangsbestandCent: 100000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: null,
  })
  speichereJahreskontostand(anwendung, 2025, ruecklage, {
    anfangsbestandCent: 0,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: null,
  })

  anwendung.buchungErfassen({ jahr: 2025, datum: '2025-05-01', betragCent: 20000, bankkontoId: bewirtschaftung, kostenartId, text: 'Einnahme' })
  anwendung.buchungErfassen({ jahr: 2025, betragCent: -10000, bankkontoId: bewirtschaftung, kostenartId, text: 'Undatiert' })
  anwendung.buchungErfassen({ jahr: 2025, datum: '2026-02-01', betragCent: -5000, bankkontoId: bewirtschaftung, kostenartId, text: 'Spätere Zahlung' })
  anwendung.umbuchungErfassen({ datum: '2025-08-01', betragCent: 2000, vonBankkontoId: bewirtschaftung, nachBankkontoId: ruecklage, text: 'Umbuchung' })
  anwendung.vorschussErfassen({ zuordnungsjahr: 2025, datum: '2026-01-02', betragCent: 3000, eigentuemerId, bankkontoId: bewirtschaftung })

  const [giro2025, ruecklage2025] = anwendung.jahreskontostaende(2025)
  assert.equal(giro2025?.bewegungenCent, 11000)
  assert.equal(giro2025?.berechneterEndbestandCent, 111000)
  assert.equal(ruecklage2025?.bewegungenCent, 2000)
  assert.equal(ruecklage2025?.berechneterEndbestandCent, 2000)
  assert.equal(anwendung.jahreskontostaende(2026)[0]?.bewegungenCent, -5000)
  assert.equal(anwendung.jahreskontostaende(2026)[0]?.berechneterEndbestandCent, null)
  assert.equal(anwendung.buchungsuebersicht({ jahr: 2025, von: '2025-01-01', bis: '2025-12-31' }).summeCent, 20000)
  assert.equal(anwendung.jahreskontostaende(2025)[0]?.berechneterEndbestandCent, 111000)
})

test('eine Vorschussjahrkorrektur verändert keine übernommenen Jahresbestände', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  const eigentuemerId = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: 400000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 500000,
  })
  speichereJahreskontostand(anwendung, 2026, bankkontoId, {
    anfangsbestandCent: 500000,
    anfangsbestandHerkunft: 'vorjahresendstand',
    endbestandCent: 525000,
  })

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2026-01-03',
    betragCent: 25000,
    eigentuemerId,
    bankkontoId,
  })
  anwendung.vorschussAendern(id, {
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 25000,
    eigentuemerId,
    bankkontoId,
  })

  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 500000)
  assert.equal(jahresbestande(anwendung, 2026)[0]?.anfangsbestandCent, 500000)
  assert.equal(jahresbestande(anwendung, 2026)[0]?.endbestandCent, 525000)
})

test('der Vorjahresendstand ist ein änderbarer Vorschlag mit sichtbarer Abweichung', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: 80000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 123456,
  })
  anwendung.wirtschaftsperiodeAnlegen(2026)

  let stand = jahresbestande(anwendung, 2026)[0]
  assert.equal(stand?.anfangsbestandCent, null)
  assert.equal(stand?.vorgeschlagenerAnfangsbestandCent, 123456)

  speichereJahreskontostand(anwendung, 2026, bankkontoId, {
    anfangsbestandCent: 123400,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: null,
  })
  stand = jahresbestande(anwendung, 2026)[0]
  assert.equal(stand?.anfangsbestandCent, 123400)
  assert.equal(stand?.anfangsbestandHerkunft, 'kontoauszug')
  assert.equal(stand?.abweichungZumVorjahrCent, -56)

  speichereJahreskontostand(anwendung, 2026, bankkontoId, {
    anfangsbestandCent: 123456,
    anfangsbestandHerkunft: 'vorjahresendstand',
    endbestandCent: null,
  })
  stand = jahresbestande(anwendung, 2026)[0]
  assert.equal(stand?.anfangsbestandCent, 123456)
  assert.equal(stand?.anfangsbestandHerkunft, 'vorjahresendstand')
  assert.equal(stand?.abweichungZumVorjahrCent, 0)
})

test('eine Fassung friert Jahresbestände und deren Herkunft ein', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: 10000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 14000,
  })

  const ersteFassung = anwendung.wirtschaftsperiodeAbschliessen(2025)
  assert.throws(
    () =>
      speichereJahreskontostand(anwendung, 2025, bankkontoId, {
        anfangsbestandCent: 11000,
        anfangsbestandHerkunft: 'kontoauszug',
        endbestandCent: 15000,
      }),
    Eingabefehler,
  )
  anwendung.wirtschaftsperiodeOeffnen(2025, 'Kontoauszug nachgereicht')
  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: 11000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 15000,
  })

  assert.equal(
    jahresbestande(anwendung, 2025, ersteFassung)[0]?.endbestandCent,
    14000,
  )
  assert.equal(
    jahresbestande(anwendung, 2025, ersteFassung)[0]?.anfangsbestandCent,
    10000,
  )
  assert.equal(
    jahresbestande(anwendung, 2025, ersteFassung)[0]?.anfangsbestandHerkunft,
    'kontoauszug',
  )
  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 15000)
  anwendung.wirtschaftsperiodeAbschliessen(2025)
  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 15000)
})

test('fehlender Bestand und ausdrücklich null bleiben unterscheidbar', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)

  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, null)
  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: null,
    anfangsbestandHerkunft: null,
    endbestandCent: 0,
  })

  const stand = jahresbestande(anwendung, 2025)[0]
  assert.equal(stand?.endbestandCent, 0)
  assert.equal(stand?.endbestandHerkunft, 'kontoauszug')
  assert.throws(
    () =>
      speichereJahreskontostand(anwendung, 2025, bankkontoId, {
        anfangsbestandCent: null,
        anfangsbestandHerkunft: 'kontoauszug',
        endbestandCent: null,
      }),
    Eingabefehler,
  )
})

test('ein vollständig geleerter Jahresbestand bleibt fehlend und gibt das Bankkonto frei', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: 10000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 12000,
  })

  speichereJahreskontostand(anwendung, 2025, bankkontoId, {
    anfangsbestandCent: null,
    anfangsbestandHerkunft: null,
    endbestandCent: null,
  })

  assert.equal(jahresbestande(anwendung, 2025)[0]?.anfangsbestandCent, null)
  assert.doesNotThrow(() => anwendung.bankkontoLoeschen(bankkontoId))
  assert.deepEqual(jahresbestande(anwendung, 2025), [])
})

test('eine ungültige Zeile speichert keine der Jahresbestände', () => {
  const anwendung = frischeAnwendung()
  const giro = aufbau(anwendung)
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
  })

  assert.throws(
    () =>
      anwendung.jahreskontostaendeSpeichern(2025, [
        {
          bankkontoId: giro,
          anfangsbestandCent: 10000,
          anfangsbestandHerkunft: 'kontoauszug',
          endbestandCent: 12000,
        },
        {
          bankkontoId: ruecklage,
          anfangsbestandCent: 1.5,
          anfangsbestandHerkunft: 'kontoauszug',
          endbestandCent: null,
        },
      ]),
    Eingabefehler,
  )

  assert.deepEqual(
    jahresbestande(anwendung, 2025).map((stand) => [
      stand.anfangsbestandCent,
      stand.endbestandCent,
    ]),
    [
      [null, null],
      [null, null],
    ],
  )
})

test('die öffentliche API liest und speichert alle Jahresbestände gemeinsam', async () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  const bankkontoId = gemeinschaft.bankkontoAnlegen({
    bezeichnung: 'Girokonto',
    zweck: 'bewirtschaftung',
  })
  const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  gemeinschaft.wirtschaftsperiodeAnlegen(2025)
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

  const vorher = await rufeApi('GET', '/api/jahresabrechnung?jahr=2025')
  const vorherInhalt = JSON.parse(vorher.text) as {
    abrechnung: { jahreskontostaende: readonly { endbestandCent: number | null }[] | null }
  }
  assert.equal(vorher.status, 200)
  assert.equal(vorherInhalt.abrechnung.jahreskontostaende?.[0]?.endbestandCent, null)

  const gespeichert = await rufeApi('PUT', '/api/jahreskontostaende?jahr=2025', [
    {
      bankkontoId,
      anfangsbestandCent: 0,
      anfangsbestandHerkunft: 'kontoauszug',
      endbestandCent: -1234,
    },
  ])
  const gespeichertInhalt = JSON.parse(gespeichert.text) as {
    abrechnung: { jahreskontostaende: readonly { endbestandCent: number | null }[] | null }
  }
  assert.equal(gespeichert.status, 200)
  assert.equal(gespeichertInhalt.abrechnung.jahreskontostaende?.[0]?.endbestandCent, -1234)

  const erfasst = await rufeApi('POST', '/api/buchungen', {
    jahr: 2025,
    betragCent: -20000,
    bankkontoId,
    kostenartId,
  })
  assert.equal(erfasst.status, 200)

  const rechnungen2025 = await rufeApi('GET', '/api/buchungen?jahr=2025')
  const rechnungen2025Inhalt = JSON.parse(rechnungen2025.text) as {
    uebersicht: {
      buchungen: readonly { jahr: number; datum: string | null; text: string }[]
      summeCent: number
      bankkonten: readonly { standCent: number }[]
    }
  }
  assert.equal(rechnungen2025.status, 200)
  assert.deepEqual(
    rechnungen2025Inhalt.uebersicht.buchungen.map(({ jahr, datum, text }) => [jahr, datum, text]),
    [[2025, null, '']],
  )
  assert.equal(rechnungen2025Inhalt.uebersicht.summeCent, -20000)
  assert.equal(rechnungen2025Inhalt.uebersicht.bankkonten[0]?.standCent, 0)
  const berechneterJahresstand = await rufeApi('GET', '/api/jahreskontostaende?jahr=2025')
  const berechneterJahresstandInhalt = JSON.parse(berechneterJahresstand.text) as {
    staende: readonly { bewegungenCent: number; berechneterEndbestandCent: number | null; endbestandCent: number | null }[]
  }
  assert.equal(berechneterJahresstand.status, 200)
  assert.deepEqual(berechneterJahresstandInhalt.staende[0], {
    jahr: 2025,
    bankkonto: { id: bankkontoId, bezeichnung: 'Girokonto', zweck: 'bewirtschaftung' },
    anfangsbestandCent: 0,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: -1234,
    endbestandHerkunft: 'kontoauszug',
    bewegungenCent: -20000,
    berechneterEndbestandCent: -20000,
    vorgeschlagenerAnfangsbestandCent: null,
    abweichungZumVorjahrCent: null,
  })
  const kontostandNachRechnung = await rufeApi('GET', '/api/jahresabrechnung?jahr=2025')
  const kontostandInhalt = JSON.parse(kontostandNachRechnung.text) as {
    abrechnung: { jahreskontostaende: readonly { endbestandCent: number | null }[] | null }
  }
  assert.equal(kontostandInhalt.abrechnung.jahreskontostaende?.[0]?.endbestandCent, -1234)

  const rechnungen2026 = await rufeApi('GET', '/api/buchungen?jahr=2026')
  const rechnungen2026Inhalt = JSON.parse(rechnungen2026.text) as {
    uebersicht: { buchungen: readonly unknown[]; summeCent: number }
  }
  assert.equal(rechnungen2026.status, 200)
  assert.deepEqual(rechnungen2026Inhalt.uebersicht.buchungen, [])
  assert.equal(rechnungen2026Inhalt.uebersicht.summeCent, 0)
})

