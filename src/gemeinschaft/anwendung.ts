import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import type {
  EigentuemerEingabe,
  EinheitEingabe,
  Einheitenuebersicht,
  GemeinschaftStammdaten,
} from './begriffe.ts'
import * as einheiten from './einheiten.ts'
import * as stammdaten from './stammdaten.ts'

export {
  Eingabefehler,
  type Anschrift,
  type Bankverbindung,
  type Eigentuemer,
  type EigentuemerEingabe,
  type Einheit,
  type EinheitEingabe,
  type Einheitenuebersicht,
  type GemeinschaftStammdaten,
} from './begriffe.ts'

/**
 * Die Anwendungsschnittstelle des Kontexts Gemeinschaft (Seam A).
 *
 * Sie ist der einzige Einstieg in die Fachlichkeit: Tests und die HTTP-Schicht
 * sprechen ausschließlich hierüber. Wer sie benutzt, kennt weder Tabellen noch
 * SQL.
 */
export type GemeinschaftAnwendung = {
  /** Legt die Stammdaten der einen Gemeinschaft an oder ändert sie. */
  stammdatenPflegen(stammdaten: GemeinschaftStammdaten): void
  /** Die Stammdaten der Gemeinschaft, oder `null`, solange nichts erfasst ist. */
  stammdaten(): GemeinschaftStammdaten | null

  /** Legt einen Eigentümer an und gibt dessen Kennung zurück. */
  eigentuemerAnlegen(eingabe: EigentuemerEingabe): number
  eigentuemerAendern(id: number, eingabe: EigentuemerEingabe): void

  /** Legt eine Einheit an und gibt deren Kennung zurück. */
  einheitAnlegen(eingabe: EinheitEingabe): number
  einheitAendern(id: number, eingabe: EinheitEingabe): void
  /** Die Einheiten samt Eigentümern und der Abgleich der Miteigentumsanteile. */
  einheitenuebersicht(): Einheitenuebersicht

  schliessen(): void
}

/**
 * Öffnet die Anwendung auf der SQLite-Datei unter `datenbankpfad` und bringt
 * deren Schema auf den aktuellen Stand. `:memory:` ist erlaubt.
 */
export function gemeinschaftAnwendung(datenbankpfad: string): GemeinschaftAnwendung {
  const datenbank: DatabaseSync = oeffneDatenbank(datenbankpfad)

  return {
    stammdatenPflegen: (eingabe) => stammdaten.pflegen(datenbank, eingabe),
    stammdaten: () => stammdaten.lesen(datenbank),

    eigentuemerAnlegen: (eingabe) => einheiten.eigentuemerAnlegen(datenbank, eingabe),
    eigentuemerAendern: (id, eingabe) => einheiten.eigentuemerAendern(datenbank, id, eingabe),

    einheitAnlegen: (eingabe) => einheiten.einheitAnlegen(datenbank, eingabe),
    einheitAendern: (id, eingabe) => einheiten.einheitAendern(datenbank, id, eingabe),
    einheitenuebersicht: () => einheiten.uebersicht(datenbank),

    schliessen: () => datenbank.close(),
  }
}
