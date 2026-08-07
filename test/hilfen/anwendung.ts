import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'

import {
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
  type GemeinschaftStammdaten,
} from '../../src/gemeinschaft/anwendung.ts'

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
