import type { Einheitenuebersicht, Kostenartenuebersicht } from '../gemeinschaft/anwendung.ts'

/** Was jeder Aufruf rund um die Einheiten zurückgibt: den vollständigen Stand. */
export type Uebersichtsantwort = {
  readonly uebersicht: Einheitenuebersicht
}

/** Was jeder Aufruf rund um die Kostenarten zurückgibt: den vollständigen Stand. */
export type Kostenartenantwort = {
  readonly uebersicht: Kostenartenuebersicht
}

/**
 * Ruft die Anwendung über HTTP auf und wirft mit der Fehlermeldung des Servers,
 * damit die Oberfläche sie unverändert anzeigen kann.
 */
export async function sendeAnfrage<T>(
  pfad: string,
  methode: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  koerper?: unknown,
): Promise<T> {
  const antwort = await fetch(pfad, {
    method: methode,
    headers: koerper === undefined ? undefined : { 'content-type': 'application/json' },
    body: koerper === undefined ? undefined : JSON.stringify(koerper),
  })

  const inhalt = (await antwort.json()) as T & { fehler?: string }
  if (!antwort.ok) throw new Error(inhalt.fehler ?? 'Der Aufruf ist fehlgeschlagen.')
  return inhalt
}
