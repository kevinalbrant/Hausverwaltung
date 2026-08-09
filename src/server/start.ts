import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { gemeinschaftAnwendung } from '../gemeinschaft/anwendung.ts'
import { vermietungAnwendung } from '../vermietung/anwendung.ts'
import { erzeugeServer } from './http.ts'

const projektwurzel = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const datenbankpfad = join(projektwurzel, 'hausverwaltung.sqlite')
const port = 4173

// Zwei Kontexte auf einer Datei (ADR-0002): die Vermietung liest die Einheiten
// und Wirtschaftsperioden der Gemeinschaft und schreibt nie zurück.
const anwendung = gemeinschaftAnwendung(datenbankpfad)
const vermietung = vermietungAnwendung(datenbankpfad)
const server = erzeugeServer(anwendung, vermietung, join(projektwurzel, 'dist'))

server.listen(port, '127.0.0.1', () => {
  console.log(`Hausverwaltung läuft auf http://127.0.0.1:${port}`)
  console.log(`Daten in ${datenbankpfad}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close()
    anwendung.schliessen()
    vermietung.schliessen()
    process.exit(0)
  })
}
