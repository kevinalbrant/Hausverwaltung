import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { gemeinschaftAnwendung } from '../gemeinschaft/anwendung.ts'
import { anwendungseinstellungenAnwendung } from '../einstellungen/anwendung.ts'
import { vermietungAnwendung } from '../vermietung/anwendung.ts'
import { erzeugeServer } from './http.ts'

const projektwurzel = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const datenbankpfad = join(projektwurzel, 'hausverwaltung.sqlite')
const port = 4173

// Zwei Kontexte auf einer Datei (ADR-0002): die Vermietung liest die Einheiten
// und Wirtschaftsperioden der Gemeinschaft und schreibt nie zurück.
const anwendung = gemeinschaftAnwendung(datenbankpfad)
const vermietung = vermietungAnwendung(datenbankpfad)
const anwendungseinstellungen = anwendungseinstellungenAnwendung(datenbankpfad)
const server = erzeugeServer(anwendung, vermietung, join(projektwurzel, 'dist'), {
  anwendungseinstellungen,
})

// Nur der belegte Port wird übersetzt: er ist der eine Fall, der der
// verwaltenden Person begegnet, und der harmloseste. Jeder andere Fehler bleibt
// mit seinem Stapelauszug stehen, statt hinter einem beruhigenden Satz zu
// verschwinden.
server.on('error', (fehler: NodeJS.ErrnoException) => {
  if (fehler.code !== 'EADDRINUSE') throw fehler
  console.error(`Port ${port} ist belegt — die Hausverwaltung läuft vermutlich schon.`)
  process.exit(1)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Hausverwaltung läuft auf http://127.0.0.1:${port}`)
  console.log(`Daten in ${datenbankpfad}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close()
    anwendung.schliessen()
    vermietung.schliessen()
    anwendungseinstellungen.schliessen()
    process.exit(0)
  })
}
