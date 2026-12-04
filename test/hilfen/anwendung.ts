import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'

import {
  gemeinschaftAnwendung,
  type BankkontoAnlageEingabe,
  type EigentuemerEingabe,
  type GemeinschaftAnwendung,
  type GemeinschaftStammdaten,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  vermietungAnwendung,
  type VermietungAnwendung,
} from '../../src/vermietung/anwendung.ts'

/**
 * Die Stammdaten der Gemeinschaft, mit denen jeder Test aufbaut, der sie
 * braucht, aber nicht prüft. Wer eine Abweichung braucht, streut sie ein:
 * `{ ...beispielStammdaten, name: '…' }`.
 */
export const beispielStammdaten: GemeinschaftStammdaten = {
  name: 'Wohnungseigentümergemeinschaft Lindenstraße 7',
  anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  bankverbindung: {
    kreditinstitut: 'Sparkasse Hannover',
    iban: 'DE02500105170137075030',
    bic: 'SPKHDE2HXXX',
  },
  miteigentumsanteileGesamt: 1000,
  dokument: {
    kopfzeile: 'Verwaltet von Vera Brandt, Lindenstraße 7',
    fusszeile: 'Selbstverwaltung ohne Verwalter — Rückfragen an die verwaltende Person.',
    anschreibenJahresabrechnung:
      'anbei erhalten Sie die Abrechnung über das vergangene Wirtschaftsjahr.',
    anschreibenWirtschaftsplan:
      'anbei erhalten Sie den Wirtschaftsplan für das kommende Wirtschaftsjahr.',
    anschreibenBetriebskostenabrechnung:
      'anbei erhalten Sie die Abrechnung über die Betriebskosten Ihrer Wohnung.',
  },
}

/**
 * Das laufende Konto der Gemeinschaft — das Bankkonto für Tests, die eines
 * brauchen, aber keinen bestimmten Zweck prüfen.
 */
export const beispielBankkonto: BankkontoAnlageEingabe = {
  bezeichnung: 'Girokonto Bewirtschaftung',
  zweck: 'bewirtschaftung',
  anfangsbestandCent: 0,
  anfangsjahr: 1000,
}

/** Ein Eigentümer für Tests, die einen brauchen, aber keinen bestimmten prüfen. */
export const beispielEigentuemer: EigentuemerEingabe = {
  name: 'Vera Brandt',
  anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
}

/** Ein Eigentümer, der selbst im Haus wohnt — die Mehrheit im Beispielbestand. */
const imHaus = (name: string): EigentuemerEingabe => ({
  name,
  anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
})

/**
 * Die acht Einheiten des Hauses, deren Miteigentumsanteile sich zu 1000
 * ergänzen — der Bestand, auf dem jede spätere Verteilung aufsetzt.
 *
 * `eigentuemer: null` heißt: gehört dem Eigentümer der ersten Einheit. So kommt
 * der Regelfall „ein Eigentümer, mehrere Einheiten" im Aufbau vor.
 */
const achtEinheiten: ReadonlyArray<{
  readonly bezeichnung: string
  readonly miteigentumsanteil: number
  readonly wohnflaecheQuadratdezimeter: number
  readonly eigentuemer: EigentuemerEingabe | null
}> = [
  {
    bezeichnung: 'Wohnung 1, Erdgeschoss links',
    miteigentumsanteil: 118,
    wohnflaecheQuadratdezimeter: 6840,
    eigentuemer: beispielEigentuemer,
  },
  {
    bezeichnung: 'Wohnung 2, Erdgeschoss rechts',
    miteigentumsanteil: 132,
    wohnflaecheQuadratdezimeter: 7650,
    eigentuemer: imHaus('Hendrik Loos'),
  },
  {
    bezeichnung: 'Wohnung 3, 1. Obergeschoss links',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemer: {
      name: 'Marlene Kupfer',
      anschrift: { strasse: 'Kurze Straße 12', plz: '30159', ort: 'Hannover' },
    },
  },
  {
    bezeichnung: 'Wohnung 4, 1. Obergeschoss rechts',
    miteigentumsanteil: 131,
    wohnflaecheQuadratdezimeter: 7590,
    eigentuemer: imHaus('Ottmar Reiß'),
  },
  {
    bezeichnung: 'Wohnung 5, 2. Obergeschoss links',
    miteigentumsanteil: 120,
    wohnflaecheQuadratdezimeter: 6955,
    eigentuemer: {
      name: 'Sibylle Ahrend',
      anschrift: { strasse: 'Bahnhofsallee 4', plz: '31134', ort: 'Hildesheim' },
    },
  },
  {
    bezeichnung: 'Wohnung 6, 2. Obergeschoss rechts',
    miteigentumsanteil: 128,
    wohnflaecheQuadratdezimeter: 7420,
    eigentuemer: imHaus('Jonas Wittkopp'),
  },
  {
    bezeichnung: 'Wohnung 7, Dachgeschoss links',
    miteigentumsanteil: 122,
    wohnflaecheQuadratdezimeter: 7070,
    eigentuemer: {
      name: 'Elke Ruthenberg',
      anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
    },
  },
  {
    bezeichnung: 'Wohnung 8, Dachgeschoss rechts',
    miteigentumsanteil: 124,
    wohnflaecheQuadratdezimeter: 7180,
    eigentuemer: null,
  },
]

/**
 * Legt Eigentümer und die acht Einheiten an und gibt deren Kennungen in der
 * Reihenfolge des Hauses zurück.
 */
export function legeAchtEinheitenAn(anwendung: GemeinschaftAnwendung): readonly number[] {
  let ersterEigentuemer: number | null = null
  const einheiten: number[] = []

  for (const einheit of achtEinheiten) {
    const eigentuemerId: number | null =
      einheit.eigentuemer === null
        ? ersterEigentuemer
        : anwendung.eigentuemerAnlegen(einheit.eigentuemer)
    if (eigentuemerId === null) throw new Error('Die erste Einheit braucht einen eigenen Eigentümer')
    ersterEigentuemer ??= eigentuemerId

    einheiten.push(
      anwendung.einheitAnlegen({
        bezeichnung: einheit.bezeichnung,
        miteigentumsanteil: einheit.miteigentumsanteil,
        wohnflaecheQuadratdezimeter: einheit.wohnflaecheQuadratdezimeter,
        eigentuemerId,
      }),
    )
  }

  return einheiten
}

/**
 * Eine Anwendung auf einer frischen Datenbank im Speicher — der Regelfall für
 * einen Test, der nur ein Ergebnis prüft und keinen Neustart braucht.
 */
export function frischeAnwendung(): GemeinschaftAnwendung {
  const anwendung = gemeinschaftAnwendung(':memory:')
  after(() => anwendung.schliessen())
  return anwendung
}

/**
 * Eine Anwendung auf einer frischen Datenbankdatei, die sich schließen und
 * erneut öffnen lässt — für Tests, die einen Neustart abbilden.
 */
export function frischeDatenbankdatei(): string {
  const verzeichnis = mkdtempSync(join(tmpdir(), 'hausverwaltung-'))
  after(() => rmSync(verzeichnis, { recursive: true, force: true }))
  return join(verzeichnis, 'hausverwaltung.sqlite')
}

/**
 * Beide Kontexte auf einer Datenbank — der Regelfall für einen Test an Seam B.
 *
 * Seam B läuft gegen die echte Gemeinschaft und nicht gegen eine Attrappe: die
 * Vermietung referenziert deren Einheiten und Wirtschaftsperioden, und dass
 * beide dieselben meinen, ist genau das, was geprüft werden soll.
 *
 * Deshalb eine Datei und nicht `:memory:` — eine Datenbank im Speicher gehört
 * ihrer Verbindung allein, und die beiden Anwendungen sähen einander nicht.
 */
export function frischeKontexte(): {
  readonly gemeinschaft: GemeinschaftAnwendung
  readonly vermietung: VermietungAnwendung
  readonly datenbankpfad: string
} {
  const datei = frischeDatenbankdatei()
  const gemeinschaft = gemeinschaftAnwendung(datei)
  const vermietung = vermietungAnwendung(datei)
  after(() => {
    gemeinschaft.schliessen()
    vermietung.schliessen()
  })
  return { gemeinschaft, vermietung, datenbankpfad: datei }
}
