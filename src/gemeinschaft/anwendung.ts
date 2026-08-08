import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import * as bankkonten from './bankkonten.ts'
import type {
  BankkontoEingabe,
  BuchungEingabe,
  Buchungsfilter,
  Buchungsuebersicht,
  EigentuemerEingabe,
  EinheitEingabe,
  Einheitenuebersicht,
  GemeinschaftStammdaten,
  KostenartEingabe,
  Kostenartenuebersicht,
} from './begriffe.ts'
import * as buchungen from './buchungen.ts'
import * as einheiten from './einheiten.ts'
import * as kostenarten from './kostenarten.ts'
import * as stammdaten from './stammdaten.ts'

export {
  Eingabefehler,
  type Anschrift,
  type Bankkonto,
  type BankkontoEingabe,
  type Bankkontozweck,
  type Bankverbindung,
  type Buchung,
  type BuchungEingabe,
  type Buchungsfilter,
  type Buchungsuebersicht,
  type Eigentuemer,
  type EigentuemerEingabe,
  type Einheit,
  type EinheitEingabe,
  type Einheitenuebersicht,
  type GemeinschaftStammdaten,
  type Katalogeintrag,
  type Kostenart,
  type KostenartEingabe,
  type Kostenartenuebersicht,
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

  /** Legt eine Kostenart an und gibt deren Kennung zurück. */
  kostenartAnlegen(eingabe: KostenartEingabe): number
  kostenartAendern(id: number, eingabe: KostenartEingabe): void
  /**
   * Löscht eine Kostenart. Verweist auch nur eine Buchung auf sie, ist das ein
   * `Eingabefehler` — sonst verlöre eine bereits erfasste Ausgabe ihre
   * Einordnung.
   */
  kostenartLoeschen(id: number): void
  /**
   * Die Kostenarten und der Betriebskostenkatalog, aus dem sich neue anlegen
   * lassen. Der Katalog ist ein Vorschlag, keine Auswahl: eine frei benannte
   * Kostenart bleibt möglich, und seine Vorbelegung ist überschreibbar.
   */
  kostenartenuebersicht(): Kostenartenuebersicht

  /** Legt ein Bankkonto der Gemeinschaft an und gibt dessen Kennung zurück. */
  bankkontoAnlegen(eingabe: BankkontoEingabe): number
  /**
   * Ändert Bezeichnung und Zweck eines Bankkontos. Der neue Zweck belegt
   * künftige Buchungen vor; bereits erfasste bleiben unverändert.
   */
  bankkontoAendern(id: number, eingabe: BankkontoEingabe): void

  /**
   * Erfasst eine Buchung und gibt deren Kennung zurück. Fehlt die Angabe zur
   * Umlagerelevanz, belegt der Zweck des Bankkontos sie vor.
   */
  buchungErfassen(eingabe: BuchungEingabe): number
  buchungAendern(id: number, eingabe: BuchungEingabe): void
  buchungLoeschen(id: number): void
  /**
   * Die Buchungen des Filters, dazu die Bankkonten mit ihrem Stand, die
   * Kostenarten und die Summe des Ausschnitts. Ohne Filter: alle.
   */
  buchungsuebersicht(filter?: Buchungsfilter): Buchungsuebersicht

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

    kostenartAnlegen: (eingabe) => kostenarten.anlegen(datenbank, eingabe),
    kostenartAendern: (id, eingabe) => kostenarten.aendern(datenbank, id, eingabe),
    kostenartLoeschen: (id) => kostenarten.loeschen(datenbank, id),
    kostenartenuebersicht: () => kostenarten.uebersicht(datenbank),

    bankkontoAnlegen: (eingabe) => bankkonten.anlegen(datenbank, eingabe),
    bankkontoAendern: (id, eingabe) => bankkonten.aendern(datenbank, id, eingabe),

    buchungErfassen: (eingabe) => buchungen.erfassen(datenbank, eingabe),
    buchungAendern: (id, eingabe) => buchungen.aendern(datenbank, id, eingabe),
    buchungLoeschen: (id) => buchungen.loeschen(datenbank, id),
    buchungsuebersicht: (filter) => buchungen.uebersicht(datenbank, filter),

    schliessen: () => datenbank.close(),
  }
}
