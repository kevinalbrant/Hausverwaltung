import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import { heute } from '../darstellung/format.ts'
import * as dokumente from '../dokumente/betriebskostenabrechnung.ts'
import type { Dokument } from '../dokumente/blatt.ts'
import { dokumentangaben } from '../gemeinschaft/leseschnittstelle.ts'
import type {
  Betriebskostenabrechnung,
  Betriebskostenuebersicht,
  ExterneBetragsaufteilungEingabe,
  ExterneBetragsuebersicht,
  ExterneHeizkostenUebernahmeEingabe,
  HeizkostenbetragEingabe,
  Heizkostenuebersicht,
  Heizkostenziel,
  GeleisteteVorauszahlungEingabe,
  MietverhaeltnisEingabe,
  Mietverhaeltnisuebersicht,
  Personenzahlvorschlag,
  Vorauszahlungsart,
  Verbrauchsaufteilungsuebersicht,
  VerbrauchsmengenEingabe,
} from './begriffe.ts'
import * as betriebskosten from './betriebskostenabrechnung.ts'
import * as betriebskostenAusgabestaende from './betriebskostenAusgabestaende.ts'
import * as heizkosten from './heizkosten.ts'
import * as externeBetragsaufteilung from './externeBetragsaufteilung.ts'
import * as mietverhaeltnisse from './mietverhaeltnisse.ts'
import * as personenzahl from './personenzahl.ts'
import * as vorauszahlungen from './vorauszahlungen.ts'
import * as verbrauch from './verbrauchsaufteilung.ts'

export { Eingabefehler } from '../eingaben/pruefung.ts'

export type { Dokument } from '../dokumente/blatt.ts'

export type {
  Abrechnungsposition,
  Anschrift,
  Betriebskostenabrechnung,
  BetriebskostenAusgabestand,
  Betriebskostenuebersicht,
  Einheit,
  Einheitsheizkosten,
  Einheitsvermietung,
  ErfassteVorauszahlung,
  ExterneBetragsaufteilungEingabe,
  ExterneBetragsposition,
  ExterneBetragsstatus,
  ExterneBetragsuebersicht,
  ExterneHeizkostenUebernahmeEingabe,
  ExternerBetragJeNutzung,
  GeleisteteVorauszahlungEingabe,
  HeizkostenbetragEingabe,
  Heizkostenuebersicht,
  Heizkostenzeitraum,
  Heizkostenziel,
  Mieter,
  Mietverhaeltnis,
  MietverhaeltnisEingabe,
  Mietverhaeltnisuebersicht,
  Nutzungszeitraum,
  Periodenmietverhaeltnis,
  Personenzahlvorschlag,
  Personenzeitraum,
  Ueberschneidung,
  VerwaisteVorauszahlung,
  VerwaisterHeizkostenbetrag,
  Vorauszahlungsangabe,
  Vorauszahlungsart,
  Abrechnungsnutzung,
  Einheitsverbrauchsaufteilung,
  Nutzungsziel,
  Verbrauchsaufteilungsstatus,
  Verbrauchsaufteilungsuebersicht,
  VerbrauchsmengeJeNutzung,
  VerbrauchsmengeJeNutzungEingabe,
  VerbrauchspositionAufteilung,
  VerbrauchsmengenEingabe,
  WiderspruechlicheVerbrauchsmenge,
  VerwaisteExterneBetragsposition,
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
   * Löscht ein Mietverhältnis, an dem weder Heizkostenbetrag, geleistete
   * Vorauszahlung noch Verbrauchsmenge hängt.
   */
  mietverhaeltnisLoeschen(id: number): void
  /**
   * Die Mietverhältnisse einer Wirtschaftsperiode, je Einheit und mit ihrem
   * Nutzungszeitraum — dazu die Überschneidungen des gesamten Bestands.
   *
   * Ohne Jahr die jüngste Periode; ein unbekanntes Jahr ist ein
   * `Eingabefehler`. Ohne jede angelegte Periode eine leere Auskunft.
   */
  mietverhaeltnisse(jahr?: number): Mietverhaeltnisuebersicht

  /** Kompatibilitätsbefehl für alte, separat erfasste Heizkostenbeträge. Neue externe Beträge
   * werden über `externeBetragsaufteilungFestlegen` einer allgemeinen Kostenposition zugeordnet.
   */
  heizkostenbetragErfassen(eingabe: HeizkostenbetragEingabe): void
  /**
   * Nimmt den Betrag eines Zeitraums zurück, sodass er wieder als unerfasst
   * gilt — anders als ein Betrag von null, der eine Angabe ist. Wo nichts
   * steht, geschieht nichts.
   */
  heizkostenbetragEntfernen(jahr: number, ziel: Heizkostenziel): void
  /** Liest den unveränderten Altbestand alter Heizkostenbeträge samt Nutzungszielen. */
  heizkosten(jahr?: number): Heizkostenuebersicht

  /**
   * Die fertigen Eurobeträge einer externen Abrechnung, einer allgemeinen
   * Kostenposition und den konkreten Nutzungen zugeordnet.
   */
  externeBetragsaufteilungen(jahr?: number): ExterneBetragsuebersicht
  externeBetragsaufteilungFestlegen(
    eingabe: ExterneBetragsaufteilungEingabe,
  ): ExterneBetragsuebersicht
  /** Ordnet alte Heizkosten erst nach bewusster Auswahl einer allgemeinen Kostenart zu. */
  alteHeizkostenUebernehmen(
    eingabe: ExterneHeizkostenUebernahmeEingabe,
  ): ExterneBetragsuebersicht
  externeBetragsaufteilungEntfernen(
    jahr: number,
    kostenartId: number,
    einheitId: number,
  ): ExterneBetragsuebersicht

  /**
   * Erfasst, was ein Mieter in einer Wirtschaftsperiode tatsächlich
   * vorausgezahlt hat — als Jahressumme je Art —, oder ersetzt den Wert, der
   * schon dasteht.
   *
   * Ohne erfassten Wert gilt weiterhin der aus dem Monatsbetrag abgeleitete;
   * für pünktlich zahlende Mieter ist hier nichts zu tun. Null ist eine Angabe
   * und etwas anderes als kein Wert. Ein Mietverhältnis, das in der Periode
   * nicht bestand, ist ein `Eingabefehler`.
   *
   * Kein Zahlungsjournal: erfasst wird eine Jahressumme und keine einzelne
   * Zahlung, und aus einem Fehlbetrag folgt hier keine Forderung.
   */
  geleisteteVorauszahlungErfassen(eingabe: GeleisteteVorauszahlungEingabe): void
  /**
   * Nimmt den erfassten Wert zurück, sodass wieder die vereinbarte
   * Vorauszahlung gilt — anders als ein Wert von null, der eine Angabe ist. Wo
   * nichts steht, geschieht nichts.
   */
  geleisteteVorauszahlungEntfernen(
    jahr: number,
    mietverhaeltnisId: number,
    art: Vorauszahlungsart,
  ): void

  /**
   * Was die Mietverhältnisse je Einheit für eine Wirtschaftsperiode an
   * Personenzahl nahelegen — je Einheit ein Vorschlag.
   *
   * Eindeutig nur bei genau einem Mietverhältnis; bei mehreren nennt die
   * Antwort die Zeiträume mit ihren Zahlen und schlägt nichts vor. Bei keinem
   * ist sie leer und kein Fehler.
   *
   * Eine Auskunft und kein Befehl: geschrieben wird mit
   * `personenzahlenFestlegen` der Gemeinschaft, ausgelöst durch die verwaltende
   * Person (ADR-0012). Ohne Jahr die jüngste Periode; ein unbekanntes Jahr ist
   * ein `Eingabefehler`, ohne jede angelegte eine leere Antwort.
   */
  personenzahlvorschlaege(jahr?: number): readonly Personenzahlvorschlag[]

  /**
   * Die direkt verbrauchten Mengen je Nutzung für die Verbrauchskosten einer
   * abgeschlossenen Gemeinschaftsfassung. Bei einem noch offenen Jahr ist die
   * Fassung nicht verteilbar; die Übersicht nennt das als `abgeschlossen: false`.
   */
  verbrauchsaufteilungen(jahr?: number): Verbrauchsaufteilungsuebersicht

  /**
   * Ersetzt alle erfassten Nutzungsmengen einer Verbrauchskostenart auf einer
   * Einheit. Die gespeicherten Werte bleiben getrennt von der Gemeinschaft und
   * verteilen deren eingefrorenen Einheitsbetrag.
   */
  verbrauchsmengenFestlegen(eingabe: VerbrauchsmengenEingabe): Verbrauchsaufteilungsuebersicht

  /**
   * Die Betriebskostenabrechnungen einer abgeschlossenen Wirtschaftsperiode, je
   * Mietverhältnis.
   *
   * Der Mieteranteil folgt aus dem Betrag, den die Gemeinschaft auf die Einheit
   * verteilt hat (ADR-0002). Er entsteht nach Tagen, Verbrauchsmengen oder den
   * ausdrücklich übernommenen Eurobeträgen einer externen Abrechnung. Die
   * externen Beträge schließen die Eigentümernutzung ein und müssen zusammen
   * dem Einheitsbetrag entsprechen. Unvollständige Angaben sperren nur das
   * betroffene Dokument. Nur umlagefähige Kostenarten gehen ein.
   *
   * Ohne Jahr die jüngste abgeschlossene Periode; ohne jede abgeschlossene eine
   * leere Auskunft. Ein offenes oder unbekanntes Jahr ist ein `Eingabefehler`:
   * eine Abrechnung auf vorläufigen Zahlen wäre keine.
   */
  betriebskostenabrechnungen(jahr?: number): Betriebskostenuebersicht
  /**
   * Die Abrechnung eines einzelnen Mietverhältnisses — das, was sein Mieter
   * bekommt. Ein Mietverhältnis, das in der Periode nicht bestand, ist ein
   * `Eingabefehler`.
   */
  betriebskostenabrechnung(mietverhaeltnisId: number, jahr?: number): Betriebskostenabrechnung
  /**
   * Dieselbe Abrechnung als Dokument — das Blatt, das der vermietende
   * Eigentümer unverändert an seinen Mieter weitergibt.
   *
   * Es entsteht nur vollständig: fehlen Nutzungsmengen, eine erforderliche
   * externe Quelle/Betragszuordnung, eine Klärung alter Heizkosten oder die
   * Stammdaten, ist das ein `Eingabefehler`.
   * Ohne Drucktag im Format JJJJ-MM-TT gilt heute; er gehört nicht zum
   * Ausgabestand (ADR-0013). Gleiche Abrechnungszahlen verwenden denselben
   * Ausgabestand; geänderte Mengen oder Angaben frieren eine neue Nummer ein.
   * Eine angegebene Nummer druckt genau den damaligen Stand nach.
   */
  betriebskostenabrechnungDokument(
    mietverhaeltnisId: number,
    jahr?: number,
    drucktag?: string,
    ausgabestand?: number,
  ): Dokument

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
    mietverhaeltnisLoeschen: (id) => mietverhaeltnisse.loeschen(datenbank, id),
    mietverhaeltnisse: (jahr) => mietverhaeltnisse.uebersicht(datenbank, jahr),

    heizkostenbetragErfassen: (eingabe) => heizkosten.erfassen(datenbank, eingabe),
    heizkostenbetragEntfernen: (jahr, ziel) => heizkosten.entfernen(datenbank, jahr, ziel),
    heizkosten: (jahr) => heizkosten.uebersicht(datenbank, jahr),
    externeBetragsaufteilungen: (jahr) => externeBetragsaufteilung.uebersicht(datenbank, jahr),
    externeBetragsaufteilungFestlegen: (eingabe) =>
      externeBetragsaufteilung.festlegen(datenbank, eingabe),
    alteHeizkostenUebernehmen: (eingabe) =>
      externeBetragsaufteilung.heizkostenUebernehmen(datenbank, eingabe),
    externeBetragsaufteilungEntfernen: (jahr, kostenartId, einheitId) =>
      externeBetragsaufteilung.entfernen(datenbank, jahr, kostenartId, einheitId),

    geleisteteVorauszahlungErfassen: (eingabe) => vorauszahlungen.erfassen(datenbank, eingabe),
    geleisteteVorauszahlungEntfernen: (jahr, mietverhaeltnisId, art) =>
      vorauszahlungen.entfernen(datenbank, jahr, mietverhaeltnisId, art),

    personenzahlvorschlaege: (jahr) => personenzahl.vorschlaege(datenbank, jahr),

    verbrauchsaufteilungen: (jahr) => verbrauch.uebersicht(datenbank, jahr),
    verbrauchsmengenFestlegen: (eingabe) => verbrauch.festlegen(datenbank, eingabe),

    betriebskostenabrechnungen: (jahr) => betriebskosten.uebersicht(datenbank, jahr),
    betriebskostenabrechnung: (mietverhaeltnisId, jahr) =>
      betriebskosten.abrechnung(datenbank, mietverhaeltnisId, jahr),
    betriebskostenabrechnungDokument: (mietverhaeltnisId, jahr, drucktag, nummer) => {
      if (nummer !== undefined) {
        const standJahr = jahr ?? betriebskosten.abrechnung(datenbank, mietverhaeltnisId).jahr
        const gespeicherteAbrechnung = betriebskostenAusgabestaende.lesen(
          datenbank,
          standJahr,
          mietverhaeltnisId,
          nummer,
        )
        return dokumente.betriebskostenabrechnung(
          gespeicherteAbrechnung,
          dokumentangaben(datenbank),
          drucktag ?? heute(),
          nummer,
        )
      }

      const abrechnung = betriebskosten.abrechnung(datenbank, mietverhaeltnisId, jahr)
      betriebskosten.pruefeDokumentOhneUeberschneidung(
        datenbank,
        mietverhaeltnisId,
        abrechnung.jahr,
      )
      const angaben = dokumentangaben(datenbank)
      dokumente.pruefeDokumentbereit(abrechnung, angaben)
      const ausgabestand = betriebskostenAusgabestaende.sichern(datenbank, abrechnung)
      return dokumente.betriebskostenabrechnung(
        abrechnung,
        angaben,
        drucktag ?? heute(),
        ausgabestand,
      )
    },

    schliessen: () => datenbank.close(),
  }
}
