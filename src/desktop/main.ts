import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { app, BrowserWindow, dialog, session, type Session } from 'electron'

import { gemeinschaftAnwendung } from '../gemeinschaft/anwendung.ts'
import { anwendungseinstellungenAnwendung } from '../einstellungen/anwendung.ts'
import { erzeugeServer } from '../server/http.ts'
import { vermietungAnwendung } from '../vermietung/anwendung.ts'
import { uebernehmeDatenbank } from './daten.ts'

const zugriffsheader = 'x-hausverwaltung-session'

function schuetzeNavigation(fenster: BrowserWindow, ursprung: string): void {
  fenster.webContents.on('will-navigate', (ereignis, url) => {
    if (new URL(url).origin !== ursprung) ereignis.preventDefault()
  })
}

function oeffneFenster(ursprung: string, sitzung: Session): BrowserWindow {
  const fenster = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 540,
    title: 'Hausverwaltung',
    show: false,
    webPreferences: { session: sitzung, sandbox: true, plugins: true },
  })

  schuetzeNavigation(fenster, ursprung)
  fenster.webContents.setWindowOpenHandler(({ url }) => {
    const adresse = new URL(url)
    if (adresse.origin !== ursprung || !adresse.pathname.startsWith('/api/dokumente/')) {
      return { action: 'deny' }
    }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 1050,
        height: 850,
        title: 'Hausverwaltung – PDF',
        webPreferences: { session: sitzung, sandbox: true, plugins: true },
      },
    }
  })
  fenster.webContents.on('did-create-window', (vorschau) => {
    schuetzeNavigation(vorschau, ursprung)
    vorschau.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  })
  fenster.once('ready-to-show', () => fenster.show())
  void fenster.loadURL(ursprung).catch((fehler: unknown) => {
    if (!fenster.isDestroyed()) meldeStartfehler(fehler)
  })
  return fenster
}

async function druckePdf(html: string, sitzung: Session): Promise<Buffer> {
  const fenster = new BrowserWindow({
    show: false,
    webPreferences: { session: sitzung, sandbox: true, javascript: false },
  })
  let verzeichnis: string | undefined
  try {
    verzeichnis = await mkdtemp(join(tmpdir(), 'hausverwaltung-pdf-'))
    const quelle = join(verzeichnis, 'dokument.html')
    await writeFile(quelle, html, { mode: 0o600 })
    await fenster.loadFile(quelle)
    return await fenster.webContents.printToPDF({ preferCSSPageSize: true })
  } finally {
    if (!fenster.isDestroyed()) fenster.destroy()
    if (verzeichnis) await rm(verzeichnis, { recursive: true, force: true })
  }
}

async function waehleDatenbank(): Promise<string | undefined> {
  const verzeichnis = app.getPath('userData')
  const datenbank = join(verzeichnis, 'hausverwaltung.sqlite')
  if (existsSync(datenbank)) return datenbank

  const { response } = await dialog.showMessageBox({
    title: 'Hausverwaltung einrichten',
    message: 'Wie möchtest du anfangen?',
    detail: 'Wenn du bereits eine Hausverwaltung-Datenbank hast, kannst du eine Kopie in diese App übernehmen.',
    buttons: ['Datenbank auswählen …', 'Leer starten', 'Abbrechen'],
    defaultId: 0,
    cancelId: 2,
  })
  if (response === 2) return undefined
  await mkdir(verzeichnis, { recursive: true, mode: 0o700 })
  if (response === 0) {
    const auswahl = await dialog.showOpenDialog({
      title: 'Hausverwaltung-Datenbank auswählen',
      filters: [{ name: 'SQLite-Datenbank', extensions: ['sqlite'] }],
      properties: ['openFile'],
    })
    const quelle = auswahl.filePaths[0]
    if (!quelle) return undefined
    await uebernehmeDatenbank(quelle, datenbank)
  }
  return datenbank
}

async function starte(): Promise<void> {
  const datenbank = await waehleDatenbank()
  if (!datenbank) {
    app.quit()
    return
  }

  const zugriff = randomBytes(32).toString('hex')
  const sitzung = session.fromPartition('hausverwaltung')
  sitzung.setPermissionRequestHandler((_inhalt, _berechtigung, antwort) => antwort(false))
  sitzung.setPermissionCheckHandler(() => false)

  const gemeinschaft = gemeinschaftAnwendung(datenbank)
  app.once('will-quit', () => gemeinschaft.schliessen())
  const vermietung = vermietungAnwendung(datenbank)
  app.once('will-quit', () => vermietung.schliessen())
  const anwendungseinstellungen = anwendungseinstellungenAnwendung(datenbank)
  app.once('will-quit', () => anwendungseinstellungen.schliessen())
  const server = erzeugeServer(gemeinschaft, vermietung, join(app.getAppPath(), 'web'), {
    anwendungseinstellungen,
    zugriffErlaubt: (anfrage) => anfrage.headers[zugriffsheader] === zugriff,
    pdfDrucken: (html) => druckePdf(html, sitzung),
  })
  app.once('will-quit', () => server.close())
  await new Promise<void>((erfolg, fehler) => {
    server.once('error', fehler)
    server.listen(0, '127.0.0.1', () => {
      server.off('error', fehler)
      erfolg()
    })
  })
  const adresse = server.address()
  if (!adresse || typeof adresse === 'string') throw new Error('Die lokale App-Adresse fehlt.')
  const ursprung = `http://127.0.0.1:${adresse.port}`

  sitzung.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, ({ url }, antwort) => {
    antwort({ cancel: new URL(url).origin !== ursprung })
  })
  sitzung.webRequest.onBeforeSendHeaders({ urls: [`${ursprung}/*`] }, ({ requestHeaders }, antwort) => {
    antwort({ requestHeaders: { ...requestHeaders, [zugriffsheader]: zugriff } })
  })

  let fenster = oeffneFenster(ursprung, sitzung)
  app.on('activate', () => {
    if (fenster.isDestroyed()) fenster = oeffneFenster(ursprung, sitzung)
  })
  app.on('second-instance', () => {
    if (fenster.isDestroyed()) fenster = oeffneFenster(ursprung, sitzung)
    fenster.show()
  })
}

function meldeStartfehler(fehler: unknown): void {
  dialog.showErrorBox(
    'Hausverwaltung konnte nicht starten',
    fehler instanceof Error ? fehler.message : String(fehler),
  )
  app.quit()
}

app.setName('Hausverwaltung')
if (app.requestSingleInstanceLock()) {
  void app.whenReady().then(starte).catch(meldeStartfehler)
} else {
  app.quit()
}
