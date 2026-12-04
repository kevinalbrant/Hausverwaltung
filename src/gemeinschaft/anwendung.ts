import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import { heute } from '../darstellung/format.ts'
import * as dokumente from '../dokumente/jahresabrechnung.ts'
import * as plandokumente from '../dokumente/wirtschaftsplan.ts'
import type { Dokument } from '../dokumente/blatt.ts'
import * as bankkonten from './bankkonten.ts'
import type {
  BankkontoAnlageEingabe,
  BankkontoEingabe,
  BuchungEingabe,
  Buchungsfilter,
  Buchungsuebersicht,
  EigentuemerEingabe,
  EigentuemerwechselEingabe,
  EinheitEingabe,
  Einheitenuebersicht,
  GemeinschaftStammdaten,
  GeplanteKosten,
  Jahresabrechnung,
  Jahreskontostand,
  KostenartEingabe,
  Kostenartenuebersicht,
  Personenzahl,
  PersonenzahlAenderung,
  UmbuchungEingabe,
  UmlageschluesselEingabe,
  Verteilungsuebersicht,
  VorschussEingabe,
  VorschussStapelEingabe,
  Vorschussuebersicht,
  Wirtschaftsplan,
  WirtschaftsplanPlanwerteEingabe,
} from './begriffe.ts'
import * as buchungen from './buchungen.ts'
import * as einheiten from './einheiten.ts'
import * as fassungen from './fassungen.ts'
import * as jahresabrechnung from './jahresabrechnung.ts'
import * as jahreskontostaende from './jahreskontostaende.ts'
import * as kostenarten from './kostenarten.ts'
import * as personenzahlen from './personenzahlen.ts'
import * as jahresbetragErhaltungsruecklage from './jahresbetragErhaltungsruecklage.ts'
import * as stammdaten from './stammdaten.ts'
import * as umbuchungen from './umbuchungen.ts'
import * as umlageschluessel from './umlageschluessel.ts'
import * as verteilungsuebersicht from './verteilungsuebersicht.ts'
import * as vorschuesse from './vorschuesse.ts'
import * as wirtschaftsperioden from './wirtschaftsperioden.ts'
import * as wirtschaftsplan from './wirtschaftsplan.ts'

export {
  Eingabefehler,
  type Abrechnungsposten,
  type Abrechnungszahlen,
  type Anschrift,
  type Bankkonto,
  type BankkontoAnlageEingabe,
  type BankkontoEingabe,
  type Bankkontozweck,
  type Bankverbindung,
  type Buchung,
  type BuchungEingabe,
  type Buchungsfilter,
  type Buchungsuebersicht,
  type Dokumentangaben,
  type Eigentuemer,
  type EigentuemerEingabe,
  type EigentuemerwechselEingabe,
  type Eigentumszuordnung,
  type Einheit,
  type EinheitEingabe,
  type Einheitenuebersicht,
  type Einzelabrechnung,
  type Einzelanteil,
  type Fassungseintrag,
  type GemeinschaftStammdaten,
  type GeplanteKosten,
  type Gesamtposten,
  type Jahresabrechnung,
  type Jahreskontostand,
  type JahreskontostandHerkunft,
  type Katalogeintrag,
  type Kostenart,
  type KostenartEingabe,
  type Kostenartenuebersicht,
  type Einheitsgewicht,
  type FesterEurobetrag,
  type Nachweisbewegung,
  type Oeffnung,
  type Personenzahl,
  type PersonenzahlAenderung,
  type Planvorschuss,
  type Posten,
  type Postennachweis,
  type Rueckstandszeile,
  type Schluesseltyp,
  type Umbuchung,
  type UmbuchungEingabe,
  type UmlageschluesselEingabe,
  zufuehrungErhaltungsruecklage,
  type Vermoegensuebersicht,
  type Verteilungsanteil,
  type Verteilungsposten,
  type Verteilungsuebersicht,
  type Verbrauchsangabe,
  type Verbrauchsmasstab,
  type Verbrauchsmenge,
  type Verbrauchsverteilung,
  type Vollstaendigkeit,
  type Vollstaendigkeitsgrund,
  type Vorschuss,
  type VorschussEingabe,
  type VorschussStapelEingabe,
  type Vorschussuebersicht,
  type Vorschusszeile,
  type Wirtschaftsplan,
  type WirtschaftsplanEinheitswerteEingabe,
  type WirtschaftsplanPlanwerteEingabe,
} from './begriffe.ts'

export type { PersonenzahlGewicht, PersonenzahlZeitraum } from './begriffe.ts'

export type { Dokument } from '../dokumente/blatt.ts'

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

  /**
   * Legt eine Einheit an und gibt deren Kennung zurück. Der angegebene
   * Eigentümer wird ihr erster — der, dem sie vor jedem erfassten Wechsel
   * gehörte.
   */
  einheitAnlegen(eingabe: EinheitEingabe): number
  /**
   * Ändert die Stammdaten einer Einheit. `eigentuemerId` berichtigt dabei den
   * **ersten** Eigentümer der Folge und ist kein Verkauf — dafür gibt es
   * `eigentuemerwechselErfassen`.
   */
  einheitAendern(id: number, eingabe: EinheitEingabe): void
  /**
   * Löscht eine Einheit, solange keine Buchung, kein Vorschuss, keine
   * Personenzahl, kein fester Anteil oder Eurobetrag, kein Mietverhältnis und kein
   * Heizkostenbetrag auf sie verweist — sonst ein `Eingabefehler`. Ihre
   * Eigentumszuordnungen gehen mit ihr und zählen nicht als Verweis (ADR-0014).
   */
  einheitLoeschen(id: number): void
  /** Löscht einen Eigentümer, dem keine Einheit gehört und von dem kein Vorschuss erfasst ist. */
  eigentuemerLoeschen(id: number): void
  /** Löscht ein Bankkonto, auf dem keine Bewegung und kein Jahresbestand erfasst ist. */
  bankkontoLoeschen(id: number): void
  /**
   * Erfasst einen Eigentümerwechsel: ab dem Stichtag ist der genannte
   * Eigentümer Adressat von Wirtschaftsplan und Jahresabrechnung dieser
   * Einheit. Ein zweiter Wechsel zum selben Stichtag ersetzt den ersten.
   *
   * Bereits abgeschlossene Fassungen bleiben unberührt: sie haben ihren
   * Adressaten mit ihren Zahlen eingefroren (ADR-0005).
   */
  eigentuemerwechselErfassen(eingabe: EigentuemerwechselEingabe): void
  /**
   * Nimmt einen erfassten Wechsel zurück. Die erste Zuordnung einer Einheit
   * lässt sich so nicht entfernen — ohne sie gehörte die Einheit niemandem.
   */
  eigentuemerwechselLoeschen(einheitId: number, ab: string): void
  /**
   * Die Einheiten samt Eigentümern und der Abgleich der Miteigentumsanteile.
   *
   * `stichtag` als `JJJJ-MM-TT` sagt, für welchen Tag die Eigentümer gelten
   * sollen; ohne ihn gilt heute. Die vollständige Eigentümerfolge kommt in
   * jedem Fall mit.
   */
  einheitenuebersicht(stichtag?: string): Einheitenuebersicht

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
  bankkontoAnlegen(eingabe: BankkontoAnlageEingabe): number
  /**
   * Ändert Bezeichnung und Zweck eines Bankkontos. Der neue Zweck belegt
   * künftige Buchungen vor; bereits erfasste bleiben unverändert.
   */
  bankkontoAendern(id: number, eingabe: BankkontoEingabe): void

  /**
   * Erfasst eine Rechnung mit ihrem Zuordnungsjahr und gibt deren Kennung
   * zurück. Der Zahlungstag und die Beschreibung dürfen fehlen. Fehlt die
   * Angabe zur Umlagerelevanz, belegt der Zweck des Bankkontos sie vor.
   */
  buchungErfassen(eingabe: BuchungEingabe): number
  buchungAendern(id: number, eingabe: BuchungEingabe): void
  buchungLoeschen(id: number): void
  /**
   * Die Rechnungen des Filters, dazu die Bankkonten mit ihrem Stand, die
   * Kostenarten, die Umbuchungen desselben Ausschnitts und die Summe der
   * Rechnungen. Ohne Filter: alle.
   */
  buchungsuebersicht(filter?: Buchungsfilter): Buchungsuebersicht

  /**
   * Erfasst eine Verschiebung zwischen zwei eigenen Bankkonten als einen
   * Vorgang und gibt deren Kennung zurück. Sie erzeugt einen Ab- und einen
   * Zufluss, trägt aber keine Kostenart und geht in keine Verteilung ein.
   *
   * Historisch abgeleitete Zuführungen erscheinen als Posten
   * `Zuführung zur Erhaltungsrücklage`. Ein separat erfasster Jahresbetrag
   * ersetzt diese Ableitung für seine Periode.
   */
  umbuchungErfassen(eingabe: UmbuchungEingabe): number
  umbuchungAendern(id: number, eingabe: UmbuchungEingabe): void
  umbuchungLoeschen(id: number): void

  /**
   * Legt eine Wirtschaftsperiode an — ein Kalenderjahr, das sie zugleich
   * benennt.
   */
  wirtschaftsperiodeAnlegen(jahr: number): void
  /**
   * Legt fest, wonach die Kosten einer Kostenart in dieser Periode verteilt
   * werden. Die Auswahl und ihre nötigen Werte wirken nur in ihrer eigenen
   * Periode; eine neue Kostenverteilung ohne Schlüssel bleibt unvollständig.
   */
  umlageschluesselFestlegen(
    jahr: number,
    kostenartId: number,
    eingabe: UmlageschluesselEingabe,
  ): void
  /**
   * Erfasst oder berichtigt die tatsächliche Nettozuführung zur Erhaltungsrücklage.
   * Zuflüsse sind positiv, Rückübertragungen mindern den Nettobetrag; die Abrechnung
   * verwendet den entgegengesetzten Vorzeichenwert. Ein manueller Betrag ersetzt
   * die aus historischen Umbuchungen abgeleitete Summe.
   */
  jahresbetragErhaltungsruecklageFestlegen(jahr: number, nettoZugefuehrtCent: number): void
  /** Legt für die Zuführung zur Erhaltungsrücklage ausdrücklich einen Umlageschlüssel fest. */
  erhaltungsruecklageSchluesselFestlegen(
    jahr: number,
    eingabe: UmlageschluesselEingabe,
  ): void
  /** Schreibt einen alten Jahreswert aus dem bisherigen Erfassungsmodell. */
  personenzahlenFestlegen(jahr: number, personenzahlen: readonly Personenzahl[]): void
  /** Erfasst oder berichtigt die Personenzahl einer Einheit ab einem Stichtag. */
  personenzahlAenderungFestlegen(eingabe: PersonenzahlAenderung): void
  /** Entfernt einen datierten Wert oder einen alten Jahreswert einzeln. */
  personenzahlLoeschen(jahr: number, einheitId: number, gueltigAb?: string): void
  /**
   * Die Verteilung einer Periode, je Kostenart und je Einheit. Ohne Jahr die
   * jüngste Periode; ein unbekanntes Jahr ist ein `Eingabefehler`.
   */
  verteilung(jahr?: number): Verteilungsuebersicht

  /**
   * Ersetzt die geplanten Kosten der Periode vollständig — je Kostenart ein
   * Betrag ohne Vorzeichen. Was nicht mitkommt, ist danach nicht geplant.
   */
  wirtschaftsplanFestlegen(jahr: number, geplanteKosten: readonly GeplanteKosten[]): void
  /** Ersetzt die bisherigen Monatsraten je Einheit und den Rücklagen-Jahresbetrag. */
  wirtschaftsplanPlanwerteFestlegen(
    jahr: number,
    eingabe: WirtschaftsplanPlanwerteEingabe,
  ): void
  /**
   * Der Wirtschaftsplan einer Periode: die geplanten Kosten, die daraus nach
   * den Umlageschlüsseln derselben Periode abgeleiteten Vorschüsse je Einheit
   * und je Eigentümer die Gegenüberstellung mit seinen Zahlungseingängen.
   *
   * Jederzeit abrufbar, auch während der laufenden Periode — das ist der Sinn
   * der Auskunft. Eine Sollstellung entsteht dabei nicht (ADR-0001): der
   * Rückstand ist eine Differenz und nichts Gebuchtes.
   *
   * Ohne Jahr die jüngste Periode; ein unbekanntes Jahr ist ein
   * `Eingabefehler`.
   */
  wirtschaftsplan(jahr?: number): Wirtschaftsplan

  /**
   * Erfasst, was ein Eigentümer tatsächlich gezahlt hat, und gibt die Kennung
   * zurück. Das Zuordnungsjahr entscheidet, in welche Periode die Zahlung
   * eingeht; ihr bekannter tatsächlicher Zahlungstag ist optional.
   */
  vorschussErfassen(eingabe: VorschussEingabe): number
  /**
   * Erfasst den bestätigten Monatsstapel atomar. Eine identische Wiederholung
   * liefert dieselben Kennungen zurück, bereits belegte Monate bleiben bestehen.
   */
  vorschussStapelErfassen(eingabe: VorschussStapelEingabe): readonly number[]
  vorschussAendern(id: number, eingabe: VorschussEingabe): void
  vorschussLoeschen(id: number): void
  /**
   * Die dem Jahr zugeordneten Vorschüsse, je Eigentümer und in Summe. Ohne
   * Jahr die jüngste Periode; ein unbekanntes Jahr ist ein `Eingabefehler`.
   */
  vorschuesse(jahr?: number): Vorschussuebersicht

  /**
   * Die Jahresabrechnung einer Periode: Gesamtaufstellung, Einzelabrechnung je
   * Einheit und Vermögensübersicht. Kostenbuchungen zählen nach ihrem
   * ausdrücklichen Zuordnungsjahr, nicht nach einem bekannten Zahlungstag.
   *
   * Solange die Periode offen ist, bei jedem Aufruf neu gerechnet; ist sie
   * abgeschlossen, gelesen — dann liefert sie die Zahlen der geltenden Fassung,
   * auch wenn sich Stammdaten inzwischen geändert haben. `fassung` fragt gezielt
   * nach einer älteren; eine unbekannte ist ein `Eingabefehler`.
   *
   * Ohne Jahr die jüngste Periode; ein unbekanntes Jahr ist ein `Eingabefehler`.
   */
  jahresabrechnung(jahr?: number, fassung?: number): Jahresabrechnung

  /** Anfangsbestand, Jahresbewegung und automatisch berechneter Endbestand eines Jahres. */
  jahreskontostaende(jahr: number): readonly Jahreskontostand[]

  /**
   * Schließt eine Wirtschaftsperiode ab und gibt die Nummer der erzeugten
   * Fassung zurück — fortlaufend je Periode, beginnend bei 1.
   *
   * Danach sind Buchungen, Umbuchungen, Vorschüsse, Umlageschlüssel und
   * Personenzahlen dieser Periode nicht mehr veränderbar, und die Abrechnung
   * wird nicht mehr gerechnet, sondern gelesen. Eine bereits abgeschlossene
   * Periode erneut abzuschließen ist ein `Eingabefehler`.
   */
  wirtschaftsperiodeAbschliessen(jahr: number): number
  /**
   * Öffnet eine abgeschlossene Wirtschaftsperiode wieder. Der Kommentar ist
   * Pflicht und bleibt in der Fassungshistorie lesbar; er ist die Antwort auf
   * die Frage, warum es von dieser Periode zwei Stände gibt.
   *
   * Die bisherige Fassung wird nicht überschrieben — der erneute Abschluss
   * erzeugt die nächste (ADR-0005).
   */
  wirtschaftsperiodeOeffnen(jahr: number, kommentar: string): void

  /**
   * Die Gesamtabrechnung einer abgeschlossenen Fassung als druckfertiges HTML —
   * das Blatt für die eigenen Unterlagen, auf dem alle Einheiten
   * nebeneinanderstehen.
   *
   * Ohne Jahr die jüngste Periode, ohne Fassung die geltende. Eine offene
   * Periode und fehlende Stammdaten sind ein `Eingabefehler`: ein Dokument im
   * Umlauf trägt eine Fassungsnummer und einen Absender (ADR-0005).
   *
   * Alle drei Dokumente nehmen einen `drucktag` (`JJJJ-MM-TT`) entgegen, ohne
   * ihn gilt heute. Er gehört nicht zur Fassung (ADR-0013).
   */
  gesamtabrechnungDokument(jahr?: number, fassung?: number, drucktag?: string): Dokument
  /**
   * Die Einzelabrechnung eines Eigentümers als druckfertiges HTML — ohne die
   * Zahlen der anderen Eigentümer.
   *
   * Sie geht an den Eigentümer und nicht an die Einheit: wem mehrere gehören,
   * bekommt ein Dokument mit einem Abschnitt je Einheit. Wem in dieser Fassung
   * keine gehört, für den gibt es keines — das ist ein `Eingabefehler`.
   */
  einzelabrechnungDokument(
    eigentuemerId: number,
    jahr?: number,
    fassung?: number,
    drucktag?: string,
  ): Dokument
  /**
   * Der Wirtschaftsplan eines Eigentümers als druckfertiges HTML — die
   * geplanten Kosten der Gemeinschaft und der Vorschuss, der auf seine
   * Einheiten entfällt.
   *
   * Anders als die Jahresabrechnung entsteht er auch aus einer offenen Periode:
   * ein Plan wird verschickt, bevor es etwas abzuschließen gäbe. Fehlende
   * Stammdaten sind ein `Eingabefehler`, und wem keine Einheit gehört, für den
   * gibt es keinen Plan.
   */
  wirtschaftsplanDokument(eigentuemerId: number, jahr?: number, drucktag?: string): Dokument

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
    einheitLoeschen: (id) => einheiten.einheitLoeschen(datenbank, id),
    eigentuemerLoeschen: (id) => einheiten.eigentuemerLoeschen(datenbank, id),
    bankkontoLoeschen: (id) => bankkonten.loeschen(datenbank, id),
    eigentuemerwechselErfassen: (eingabe) => einheiten.eigentuemerwechselErfassen(datenbank, eingabe),
    eigentuemerwechselLoeschen: (einheitId, ab) =>
      einheiten.eigentuemerwechselLoeschen(datenbank, einheitId, ab),
    einheitenuebersicht: (stichtag) => einheiten.uebersicht(datenbank, stichtag),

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

    umbuchungErfassen: (eingabe) => umbuchungen.erfassen(datenbank, eingabe),
    umbuchungAendern: (id, eingabe) => umbuchungen.aendern(datenbank, id, eingabe),
    umbuchungLoeschen: (id) => umbuchungen.loeschen(datenbank, id),

    wirtschaftsperiodeAnlegen: (jahr) => {
      wirtschaftsperioden.anlegen(datenbank, jahr)
      wirtschaftsplan.vorjahrUebernehmen(datenbank, jahr)
    },
    umlageschluesselFestlegen: (jahr, kostenartId, eingabe) =>
      umlageschluessel.festlegen(datenbank, jahr, kostenartId, eingabe),
    jahresbetragErhaltungsruecklageFestlegen: (jahr, nettoCent) =>
      jahresbetragErhaltungsruecklage.festlegen(datenbank, jahr, nettoCent),
    erhaltungsruecklageSchluesselFestlegen: (jahr, eingabe) =>
      umlageschluessel.erhaltungsruecklageSchluesselFestlegen(datenbank, jahr, eingabe),
    personenzahlenFestlegen: (jahr, eingabe) =>
      umlageschluessel.personenzahlenFestlegen(datenbank, jahr, eingabe),
    personenzahlAenderungFestlegen: (eingabe) =>
      personenzahlen.aenderungFestlegen(datenbank, eingabe),
    personenzahlLoeschen: (jahr, einheitId, gueltigAb) =>
      personenzahlen.loeschen(datenbank, jahr, einheitId, gueltigAb),
    verteilung: (jahr) => verteilungsuebersicht.uebersicht(datenbank, jahr),

    wirtschaftsplanFestlegen: (jahr, geplanteKosten) =>
      wirtschaftsplan.festlegen(datenbank, jahr, geplanteKosten),
    wirtschaftsplanPlanwerteFestlegen: (jahr, eingabe) =>
      wirtschaftsplan.planwerteFestlegen(datenbank, jahr, eingabe),
    wirtschaftsplan: (jahr) => wirtschaftsplan.plan(datenbank, jahr),

    vorschussErfassen: (eingabe) => vorschuesse.erfassen(datenbank, eingabe),
    vorschussStapelErfassen: (eingabe) => vorschuesse.stapelErfassen(datenbank, eingabe),
    vorschussAendern: (id, eingabe) => vorschuesse.aendern(datenbank, id, eingabe),
    vorschussLoeschen: (id) => vorschuesse.loeschen(datenbank, id),
    vorschuesse: (jahr) => vorschuesse.uebersicht(datenbank, jahr),

    jahresabrechnung: (jahr, fassung) => jahresabrechnung.abrechnung(datenbank, jahr, fassung),
    jahreskontostaende: (jahr) => jahreskontostaende.liste(datenbank, jahr),
    wirtschaftsperiodeAbschliessen: (jahr) => jahresabrechnung.abschliessen(datenbank, jahr),
    wirtschaftsperiodeOeffnen: (jahr, kommentar) => fassungen.oeffnen(datenbank, jahr, kommentar),

    gesamtabrechnungDokument: (jahr, fassung, drucktag) =>
      dokumente.gesamtabrechnung(
        jahresabrechnung.abrechnung(datenbank, jahr, fassung),
        stammdaten.lesen(datenbank),
        drucktag ?? heute(),
      ),
    einzelabrechnungDokument: (eigentuemerId, jahr, fassung, drucktag) =>
      dokumente.einzelabrechnung(
        jahresabrechnung.abrechnung(datenbank, jahr, fassung),
        stammdaten.lesen(datenbank),
        eigentuemerId,
        drucktag ?? heute(),
      ),
    wirtschaftsplanDokument: (eigentuemerId, jahr, drucktag) =>
      plandokumente.wirtschaftsplan(
        wirtschaftsplan.plan(datenbank, jahr),
        stammdaten.lesen(datenbank),
        eigentuemerId,
        drucktag ?? heute(),
      ),

    schliessen: () => datenbank.close(),
  }
}
