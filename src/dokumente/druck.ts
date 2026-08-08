import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

import { Eingabefehler } from '../gemeinschaft/begriffe.ts'

/**
 * Der Druck: aus dem HTML eines Dokuments wird ein PDF.
 *
 * Gedruckt wird durch einen Browser, der auf diesem Rechner ohnehin schon
 * installiert ist, und nicht durch eine mitgelieferte Druck-Engine (ADR-0007).
 * Das Programm läuft lokal auf dem Rechner der verwaltenden Person; ein
 * eigenes, hundert Megabyte großes Chromium daneben zu legen wäre für ein
 * Werkzeug dieser Größe ein hoher Preis für dasselbe Ergebnis.
 *
 * Die Kehrseite: der Browser muss da sein. Fehlt er, sagt das die Meldung mit
 * dem Weg heraus — nicht „Druck fehlgeschlagen", sondern welche Browser in
 * Frage kommen und wie sich ein eigener benennen lässt.
 */

const ausfuehren = promisify(execFile)

/**
 * Womit gedruckt wird, wenn `HAUSVERWALTUNG_BROWSER` nichts anderes sagt — die
 * üblichen Orte von Chrome, Chromium und Edge auf den drei Systemen.
 *
 * Der Reihe nach durchprobiert: die erste Datei, die es gibt, druckt. Alle
 * verstehen dieselben Schalter, weil alle dasselbe Chromium sind.
 */
const uebliche: readonly string[] = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
]

/**
 * Druckt das HTML zu einem PDF.
 *
 * Der Umweg über zwei Dateien in einem eigenen Verzeichnis ist der Preis dafür,
 * ohne Steuerprotokoll auszukommen: der Browser bekommt eine `file:`-Adresse
 * und legt das PDF daneben. Das Verzeichnis wird danach wieder entfernt — die
 * Abrechnung eines Eigentümers soll nicht in `/tmp` liegen bleiben.
 *
 * Das Dokument steht ganz in sich selbst: kein Stylesheet, kein Bild, keine
 * Schrift von außen. Der Browser läuft deshalb ohne Netz.
 */
export async function alsPdf(html: string): Promise<Buffer> {
  const browser = gefundenerBrowser()
  const verzeichnis = await mkdtemp(join(tmpdir(), 'hausverwaltung-druck-'))
  const quelle = join(verzeichnis, 'dokument.html')
  const ziel = join(verzeichnis, 'dokument.pdf')

  try {
    await writeFile(quelle, html, 'utf8')
    await ausfuehren(browser, [
      '--headless',
      '--disable-gpu',
      // Kopf- und Fußzeile des Browsers bleiben aus: Datum und Adresse der
      // Quelldatei haben auf einer Abrechnung nichts zu suchen. Was oben und
      // unten steht, steht im Dokument selbst.
      '--no-pdf-header-footer',
      '--print-to-pdf-no-header',
      `--print-to-pdf=${ziel}`,
      // Über `pathToFileURL` und nicht als zusammengesetzter Text: unter
      // Windows ist `C:\…\dokument.html` sonst keine gültige Adresse.
      pathToFileURL(quelle).href,
    ])

    return await readFile(ziel)
  } finally {
    await rm(verzeichnis, { recursive: true, force: true })
  }
}

/**
 * Der Browser, mit dem gedruckt wird — oder die Auskunft, dass keiner zu finden
 * ist, samt dem Weg, einen zu benennen.
 */
function gefundenerBrowser(): string {
  const benannt = process.env['HAUSVERWALTUNG_BROWSER']
  if (benannt !== undefined && benannt !== '') {
    if (!existsSync(benannt)) {
      throw new Eingabefehler(
        `Der in HAUSVERWALTUNG_BROWSER angegebene Browser ${benannt} ist nicht vorhanden.`,
      )
    }
    return benannt
  }

  const gefunden = uebliche.find((pfad) => existsSync(pfad))
  if (gefunden === undefined) {
    // Ein `Eingabefehler` und kein Absturz: der fehlende Browser ist nichts,
    // was am Bestand kaputt wäre — die verwaltende Person kann ihn beheben,
    // und die Meldung sagt ihr, wie.
    throw new Eingabefehler(
      'Zum Drucken wird ein Browser gebraucht, und es ist keiner der üblichen zu finden. ' +
        'Installieren Sie Google Chrome, Chromium oder Microsoft Edge — oder geben Sie den ' +
        'Pfad zu einem vorhandenen in der Umgebungsvariablen HAUSVERWALTUNG_BROWSER an.',
    )
  }

  return gefunden
}
