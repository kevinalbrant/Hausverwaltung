import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import type { MietverhaeltnisEingabe, Mietverhaeltnisuebersicht } from './begriffe.ts'
import * as mietverhaeltnisse from './mietverhaeltnisse.ts'

export { Eingabefehler } from '../eingaben/pruefung.ts'

export type {
  Anschrift,
  Einheit,
  Einheitsvermietung,
  Mieter,
  Mietverhaeltnis,
  MietverhaeltnisEingabe,
  Mietverhaeltnisuebersicht,
  Nutzungszeitraum,
  Periodenmietverhaeltnis,
  Ueberschneidung,
} from './begriffe.ts'

/**
 * Die Anwendungsschnittstelle des Kontexts Vermietung (Seam B).
 *
 * Sie ist der einzige Einstieg in die Fachlichkeit der Vermieterseite: Tests
 * und die HTTP-Schicht sprechen ausschließlich hierüber. Wer sie benutzt, kennt
 * weder Tabellen noch SQL.
 *
 * Sie liest von der Gemeinschaft und schreibt nie zurück (ADR-0002): Einheit
 * und Wirtschaftsperiode gehören dort hin, und die Gemeinschaft kennt weder
 * Mieter noch Mietverhältnisse.
 */
export type VermietungAnwendung = {
  /**
   * Legt ein Mietverhältnis an und gibt dessen Kennung zurück.
   *
   * Mehrere aufeinanderfolgende je Einheit und Periode sind der Regelfall — der
   * Mieterwechsel im laufenden Jahr ist es, um dessentwillen tagesanteilig
   * gerechnet wird. Überschneiden sie sich, wird das angezeigt und nicht
   * abgewiesen: die zweite Eingabe zu verlieren, weil die erste ein falsches
   * Datum trägt, hülfe niemandem.
   */
  mietverhaeltnisAnlegen(eingabe: MietverhaeltnisEingabe): number
  mietverhaeltnisAendern(id: number, eingabe: MietverhaeltnisEingabe): void
  /**
   * Beendet ein Mietverhältnis zum genannten Tag, einschließlich. Ein Tag vor
   * dessen Beginn ist ein `Eingabefehler`.
   */
  mietverhaeltnisBeenden(id: number, zum: string): void
  /**
   * Die Mietverhältnisse einer Wirtschaftsperiode, je Einheit und mit ihrem
   * Nutzungszeitraum — dazu die Überschneidungen des gesamten Bestands.
   *
   * Ohne Jahr die jüngste Periode; ein unbekanntes Jahr ist ein
   * `Eingabefehler`. Ohne jede angelegte Periode eine leere Auskunft.
   */
  mietverhaeltnisse(jahr?: number): Mietverhaeltnisuebersicht

  schliessen(): void
}

/**
 * Öffnet die Anwendung auf der SQLite-Datei unter `datenbankpfad` und bringt
 * deren Schema auf den aktuellen Stand.
 *
 * Es ist dieselbe Datei wie die der Gemeinschaft: beide Kontexte arbeiten in
 * einem Prozess auf einem Bestand, und die Vermietung liest daraus die
 * Einheiten und Wirtschaftsperioden, die ihr die Gemeinschaft vorgibt. `:memory:`
 * ist deshalb hier kein sinnvoller Pfad — eine Datenbank im Speicher gehört
 * ihrer Verbindung allein, und die beiden Anwendungen sähen einander nicht.
 */
export function vermietungAnwendung(datenbankpfad: string): VermietungAnwendung {
  const datenbank: DatabaseSync = oeffneDatenbank(datenbankpfad)

  return {
    mietverhaeltnisAnlegen: (eingabe) => mietverhaeltnisse.anlegen(datenbank, eingabe),
    mietverhaeltnisAendern: (id, eingabe) => mietverhaeltnisse.aendern(datenbank, id, eingabe),
    mietverhaeltnisBeenden: (id, zum) => mietverhaeltnisse.beenden(datenbank, id, zum),
    mietverhaeltnisse: (jahr) => mietverhaeltnisse.uebersicht(datenbank, jahr),

    schliessen: () => datenbank.close(),
  }
}
