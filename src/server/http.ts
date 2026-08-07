import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { extname, join, normalize } from 'node:path'

import { Eingabefehler, type GemeinschaftAnwendung, type GemeinschaftStammdaten } from '../gemeinschaft/anwendung.ts'

/**
 * Die HTTP-Schicht ist ein dünner Adapter: sie nimmt entgegen, ruft die
 * Anwendungsschnittstelle auf, gibt zurück. Sie trifft keine fachlichen
 * Entscheidungen und rechnet nichts.
 */
export function erzeugeServer(
  anwendung: GemeinschaftAnwendung,
  oberflaechenverzeichnis: string,
): Server {
  return createServer((anfrage, antwort) => {
    const pfad = new URL(anfrage.url ?? '/', 'http://localhost').pathname

    if (pfad.startsWith('/api/')) {
      beantworteApi(anwendung, anfrage, antwort, pfad).catch((fehler: unknown) => {
        const status = fehler instanceof Eingabefehler || fehler instanceof SyntaxError ? 400 : 500
        sendeJson(antwort, status, { fehler: fehler instanceof Error ? fehler.message : String(fehler) })
      })
      return
    }

    sendeDatei(antwort, oberflaechenverzeichnis, pfad)
  })
}

async function beantworteApi(
  anwendung: GemeinschaftAnwendung,
  anfrage: IncomingMessage,
  antwort: ServerResponse,
  pfad: string,
): Promise<void> {
  if (pfad === '/api/gemeinschaft' && anfrage.method === 'GET') {
    sendeJson(antwort, 200, { stammdaten: anwendung.stammdaten() })
    return
  }

  if (pfad === '/api/gemeinschaft' && anfrage.method === 'PUT') {
    const stammdaten = (await liesJson(anfrage)) as GemeinschaftStammdaten
    anwendung.stammdatenPflegen(stammdaten)
    sendeJson(antwort, 200, { stammdaten: anwendung.stammdaten() })
    return
  }

  sendeJson(antwort, 404, { fehler: 'Unbekannter Endpunkt' })
}

async function liesJson(anfrage: IncomingMessage): Promise<unknown> {
  const teile: Buffer[] = []
  for await (const teil of anfrage) teile.push(teil as Buffer)
  return JSON.parse(Buffer.concat(teile).toString('utf8'))
}

function sendeJson(antwort: ServerResponse, status: number, koerper: unknown): void {
  const inhalt = JSON.stringify(koerper)
  antwort.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(inhalt),
  })
  antwort.end(inhalt)
}

const inhaltstypen: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

function sendeDatei(antwort: ServerResponse, verzeichnis: string, pfad: string): void {
  const angefragt = join(verzeichnis, normalize(pfad))
  const datei =
    angefragt.startsWith(verzeichnis) && existsSync(angefragt) && statSync(angefragt).isFile()
      ? angefragt
      : join(verzeichnis, 'index.html')

  if (!existsSync(datei)) {
    antwort.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    antwort.end('Die Oberfläche ist nicht gebaut. Bitte `npm start` verwenden.')
    return
  }

  antwort.writeHead(200, {
    'content-type': inhaltstypen[extname(datei)] ?? 'application/octet-stream',
  })
  createReadStream(datei).pipe(antwort)
}
