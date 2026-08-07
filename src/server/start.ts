import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { gemeinschaftAnwendung } from '../gemeinschaft/anwendung.ts'
import { erzeugeServer } from './http.ts'

const projektwurzel = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const datenbankpfad = process.env['HAUSVERWALTUNG_DATENBANK'] ?? join(projektwurzel, 'hausverwaltung.sqlite')
const port = Number(process.env['PORT'] ?? 4173)

const anwendung = gemeinschaftAnwendung(datenbankpfad)
const server = erzeugeServer(anwendung, join(projektwurzel, 'dist'))

server.listen(port, '127.0.0.1', () => {
  console.log(`Hausverwaltung läuft auf http://127.0.0.1:${port}`)
  console.log(`Daten in ${datenbankpfad}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close()
    anwendung.schliessen()
    process.exit(0)
  })
}
