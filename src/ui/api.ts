import type {
  Buchungsuebersicht,
  Einheitenuebersicht,
  Jahresabrechnung,
  Kostenartenuebersicht,
  Verteilungsuebersicht,
  Vorschussuebersicht,
  Wirtschaftsplan,
} from '../gemeinschaft/anwendung.ts'
import type {
  Betriebskostenuebersicht,
  ExterneBetragsuebersicht,
  Heizkostenuebersicht,
  Mietverhaeltnisuebersicht,
  Personenzahlvorschlag,
  Verbrauchsaufteilungsuebersicht,
} from '../vermietung/anwendung.ts'

/** Was jeder Aufruf rund um die Einheiten zurückgibt: den vollständigen Stand. */
export type Uebersichtsantwort = {
  readonly uebersicht: Einheitenuebersicht
}

/** Was jeder Aufruf rund um die Kostenarten zurückgibt: den vollständigen Stand. */
export type Kostenartenantwort = {
  readonly uebersicht: Kostenartenuebersicht
}

/** Was jeder Aufruf rund um die Buchungen zurückgibt: den vollständigen Stand. */
export type Buchungsantwort = {
  readonly uebersicht: Buchungsuebersicht
}

/** Was jeder Aufruf rund um die Verteilung zurückgibt: den vollständigen Stand. */
export type Verteilungsantwort = {
  readonly uebersicht: Verteilungsuebersicht
}

/** Was jeder Aufruf rund um die Vorschüsse zurückgibt: den vollständigen Stand. */
export type Vorschussantwort = {
  readonly uebersicht: Vorschussuebersicht
}

/** Die Sammelerfassung gibt die übernommenen Kennungen und den neuen Stand zurück. */
export type VorschussStapelantwort = {
  readonly ids: readonly number[]
  readonly uebersicht: Vorschussuebersicht
}

/**
 * Was jeder Aufruf rund um die Mietverhältnisse zurückgibt: den vollständigen
 * Stand. Er kommt aus dem Kontext Vermietung und nicht aus der Gemeinschaft —
 * die kennt weder Mieter noch Mietverhältnisse.
 */
export type Mietverhaeltnisantwort = {
  readonly uebersicht: Mietverhaeltnisuebersicht
}

/** Der dauerhaft gespeicherte Zustand des optionalen Vermietungsbereichs. */
export type VermietungsbereichAntwort = {
  readonly aktiviert: boolean
}

/**
 * Was die Vermietung je Einheit an Personenzahl nahelegt.
 *
 * Eine eigene Auskunft und nicht Teil der Verteilung: die Verteilung gehört der
 * Gemeinschaft, und die kennt keine Mietverhältnisse (ADR-0002). Die Oberfläche
 * ruft beide an und ist damit die einzige Brücke zwischen den Kontexten
 * (ADR-0012).
 */
export type Personenzahlvorschlagsantwort = {
  readonly vorschlaege: readonly Personenzahlvorschlag[]
}

/** Was jeder Aufruf rund um die Heizkostenbeträge zurückgibt: den vollständigen Stand. */
export type Heizkostenantwort = {
  readonly uebersicht: Heizkostenuebersicht
}

/** Die Verbrauchsmengen einer Kostenart je Nutzung und die zugehörigen Jahresgrundlagen. */
export type Verbrauchsaufteilungsantwort = {
  readonly uebersicht: Verbrauchsaufteilungsuebersicht
}

/**
 * Was der Abruf der Betriebskostenabrechnungen zurückgibt.
 *
 * Sie kennt nur abgeschlossene Perioden: `jahre` zählt deshalb weniger auf als
 * anderswo, und eine offene Periode kommt hier gar nicht erst als Auswahl an.
 */
export type Betriebskostenantwort = {
  readonly uebersicht: Betriebskostenuebersicht
}

/** Die allgemeinen Kostenpositionen mit externen Beträgen je Nutzung. */
export type ExterneBetragsantwort = {
  readonly uebersicht: ExterneBetragsuebersicht
}

/** Was jeder Aufruf rund um den Wirtschaftsplan zurückgibt: den vollständigen Stand. */
export type Wirtschaftsplanantwort = {
  readonly plan: Wirtschaftsplan
}

/**
 * Die Jahresabrechnung heißt hier nicht `uebersicht`: sie ist keine Aufstellung
 * dessen, was erfasst wurde, sondern das Ergebnis, um dessentwillen erfasst
 * wird.
 */
export type Jahresabrechnungsantwort = {
  readonly abrechnung: Jahresabrechnung
}

/**
 * Die Periode, für die gerade gezeigt wird — als Abfrage an einem Pfad.
 *
 * Beim ersten Aufruf steht in der Auswahl kein Jahr, weil die Anwendung die
 * jüngste Periode gewählt hat; eine Änderung muss trotzdem sagen, welche
 * Periode sie meint, sonst spränge die Anzeige danach auf eine andere.
 */
export function jahrAbfrage(uebersicht: { readonly jahr: number | null } | null): string {
  return uebersicht === null || uebersicht.jahr === null ? '' : `?jahr=${uebersicht.jahr}`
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
