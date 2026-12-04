import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { extname, join, normalize } from 'node:path'

import { heute } from '../darstellung/format.ts'
import type { Anwendungseinstellungen } from '../einstellungen/anwendung.ts'
import { alsPdf } from '../dokumente/druck.ts'
import {
  Eingabefehler,
  type BankkontoAnlageEingabe,
  type BankkontoEingabe,
  type BuchungEingabe,
  type Buchungsfilter,
  type Dokument,
  type EigentuemerEingabe,
  type EigentuemerwechselEingabe,
  type EinheitEingabe,
  type GemeinschaftAnwendung,
  type GemeinschaftStammdaten,
  type GeplanteKosten,
  type KostenartEingabe,
  type Personenzahl,
  type PersonenzahlAenderung,
  type UmbuchungEingabe,
  type UmlageschluesselEingabe,
  type VorschussEingabe,
  type VorschussStapelEingabe,
  type WirtschaftsplanPlanwerteEingabe,
} from '../gemeinschaft/anwendung.ts'
import type {
  GeleisteteVorauszahlungEingabe,
  ExterneBetragsaufteilungEingabe,
  ExterneHeizkostenUebernahmeEingabe,
  HeizkostenbetragEingabe,
  Heizkostenziel,
  MietverhaeltnisEingabe,
  VermietungAnwendung,
  Vorauszahlungsart,
  VerbrauchsmengenEingabe,
} from '../vermietung/anwendung.ts'

/**
 * Die HTTP-Schicht ist ein dünner Adapter: sie nimmt entgegen, ruft die
 * Anwendungsschnittstelle auf, gibt zurück. Sie trifft keine fachlichen
 * Entscheidungen und rechnet nichts.
 *
 * Sie kennt beide Kontexte und hält sie auseinander: ein Pfad führt entweder
 * zur Gemeinschaft oder zur Vermietung, nie zu beiden (ADR-0002).
 */
export function erzeugeServer(
  anwendung: GemeinschaftAnwendung,
  vermietung: VermietungAnwendung,
  oberflaechenverzeichnis: string,
  optionen: {
    pdfDrucken?: (html: string) => Promise<Buffer>
    zugriffErlaubt?: (anfrage: IncomingMessage) => boolean
    anwendungseinstellungen?: Anwendungseinstellungen
  } = {},
): Server {
  const pdfDrucken = optionen.pdfDrucken ?? alsPdf
  const anwendungseinstellungen = optionen.anwendungseinstellungen ?? anwendungseinstellungenImSpeicher()
  return createServer((anfrage, antwort) => {
    if (optionen.zugriffErlaubt && !optionen.zugriffErlaubt(anfrage)) {
      antwort.writeHead(403).end()
      return
    }

    const adresse = new URL(anfrage.url ?? '/', 'http://localhost')
    const pfad = adresse.pathname

    if (pfad.startsWith('/api/')) {
      const sendeDokument = (dokument: Dokument) => sendePdf(antwort, dokument, pdfDrucken)
      beantworteApi(
        anwendung,
        vermietung,
        anwendungseinstellungen,
        anfrage,
        antwort,
        adresse,
        sendeDokument,
      ).catch((fehler: unknown) => {
        const status = fehler instanceof Eingabefehler || fehler instanceof SyntaxError ? 400 : 500
        sendeJson(antwort, status, { fehler: fehler instanceof Error ? fehler.message : String(fehler) })
      })
      return
    }

    sendeDatei(antwort, oberflaechenverzeichnis, pfad)
  })
}

interface ApiKontext {
  anwendung: GemeinschaftAnwendung
  vermietung: VermietungAnwendung
  anwendungseinstellungen: Anwendungseinstellungen
  anfrage: IncomingMessage
  antwort: ServerResponse
  adresse: URL
  sendeDokument: (dokument: Dokument) => Promise<void>
  kennung: string | undefined
  rest: string | undefined
}

type ApiHandler = (kontext: ApiKontext) => Promise<void>

/**
 * Wann ein Tabelleneintrag greift. Fast jeder Endpunkt erwartet entweder eine
 * Kennung in der Route oder keine. Der Vorschussstapel hat einen eigenen
 * Unterpfad; nur `mietverhaeltnisse PUT` (ändern vs. beenden) und `dokumente
 * GET` (vier Dokumentarten über dieselbe Methode) tragen deshalb `'immer'`,
 * mit demselben 404-Fallback wie ein nicht erfüllter Tabelleneintrag.
 */
type ApiBedingung = 'ohneKennung' | 'mitKennung' | 'mitStapel' | 'immer'

const apiTabelle: Record<string, { bedingung: ApiBedingung; handler: ApiHandler }> = {
  'einstellungen/vermietung GET': {
    bedingung: 'mitKennung',
    handler: async ({ anwendungseinstellungen, antwort }) => {
      sendeJson(antwort, 200, { aktiviert: anwendungseinstellungen.vermietungsbereichAktiv() })
    },
  },

  'einstellungen/vermietung PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendungseinstellungen, antwort, anfrage }) => {
      const eingabe = (await liesJson(anfrage)) as { aktiviert?: unknown }
      if (typeof eingabe.aktiviert !== 'boolean') {
        throw new Eingabefehler('Vermietungsbereich: aktiviert muss Ja oder Nein sein.')
      }
      anwendungseinstellungen.vermietungsbereichAktivSetzen(eingabe.aktiviert)
      sendeJson(antwort, 200, { aktiviert: anwendungseinstellungen.vermietungsbereichAktiv() })
    },
  },

  'gemeinschaft GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort }) => {
      sendeJson(antwort, 200, { stammdaten: anwendung.stammdaten() })
    },
  },

  'gemeinschaft PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage }) => {
      anwendung.stammdatenPflegen((await liesJson(anfrage)) as GemeinschaftStammdaten)
      sendeJson(antwort, 200, { stammdaten: anwendung.stammdaten() })
    },
  },

  // Der Stichtag reist als Abfrage mit: die Zuordnung Einheit↔Eigentümer ist
  // datiert, und ohne ihn zeigt die Anwendung den heutigen Stand.
  'einheiten GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht(text(adresse, 'stichtag')) })
    },
  },

  'einheiten POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage }) => {
      const id = anwendung.einheitAnlegen((await liesJson(anfrage)) as EinheitEingabe)
      sendeJson(antwort, 200, { id, uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  'einheiten PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, kennung }) => {
      anwendung.einheitAendern(Number(kennung), (await liesJson(anfrage)) as EinheitEingabe)
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  'einheiten DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, kennung }) => {
      anwendung.einheitLoeschen(Number(kennung))
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  'eigentuemer DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, kennung }) => {
      anwendung.eigentuemerLoeschen(Number(kennung))
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  // Der Eigentümerwechsel gibt denselben Stand zurück wie die Einheiten: er
  // ändert, wer in ihrer Liste steht.
  'eigentuemerwechsel POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage }) => {
      anwendung.eigentuemerwechselErfassen((await liesJson(anfrage)) as EigentuemerwechselEingabe)
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  // Die Kennung ist die Einheit, der Stichtag steht in der Abfrage: beide
  // zusammen benennen den einen Wechsel, der zurückgenommen wird.
  'eigentuemerwechsel DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, adresse, kennung }) => {
      anwendung.eigentuemerwechselLoeschen(Number(kennung), text(adresse, 'ab') ?? '')
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  'kostenarten GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort }) => {
      sendeJson(antwort, 200, { uebersicht: anwendung.kostenartenuebersicht() })
    },
  },

  'kostenarten POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage }) => {
      const id = anwendung.kostenartAnlegen((await liesJson(anfrage)) as KostenartEingabe)
      sendeJson(antwort, 200, { id, uebersicht: anwendung.kostenartenuebersicht() })
    },
  },

  'kostenarten PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, kennung }) => {
      anwendung.kostenartAendern(Number(kennung), (await liesJson(anfrage)) as KostenartEingabe)
      sendeJson(antwort, 200, { uebersicht: anwendung.kostenartenuebersicht() })
    },
  },

  'kostenarten DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, kennung }) => {
      anwendung.kostenartLoeschen(Number(kennung))
      sendeJson(antwort, 200, { uebersicht: anwendung.kostenartenuebersicht() })
    },
  },

  'eigentuemer POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage }) => {
      const id = anwendung.eigentuemerAnlegen((await liesJson(anfrage)) as EigentuemerEingabe)
      sendeJson(antwort, 200, { id, uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  'eigentuemer PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, kennung }) => {
      const eingabe = (await liesJson(anfrage)) as EigentuemerEingabe
      anwendung.eigentuemerAendern(Number(kennung), eingabe)
      sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    },
  },

  // Jeder Aufruf rund um die Buchungen gibt den Stand zurück, den der
  // mitgeschickte Filter zeigt — sonst spränge die Anzeige nach dem Speichern
  // auf alle Buchungen zurück.
  'buchungen GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  'buchungen POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const id = anwendung.buchungErfassen((await liesJson(anfrage)) as BuchungEingabe)
      sendeJson(antwort, 200, { id, ...buchungsstand(anwendung, adresse) })
    },
  },

  'buchungen PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse, kennung }) => {
      anwendung.buchungAendern(Number(kennung), (await liesJson(anfrage)) as BuchungEingabe)
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  'buchungen DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, adresse, kennung }) => {
      anwendung.buchungLoeschen(Number(kennung))
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  // Eine Umbuchung gehört zum Bild der Buchungen und gibt deshalb denselben
  // Stand zurück: sie ändert die Kontostände, die dort oben stehen.
  'umbuchungen POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const id = anwendung.umbuchungErfassen((await liesJson(anfrage)) as UmbuchungEingabe)
      sendeJson(antwort, 200, { id, ...buchungsstand(anwendung, adresse) })
    },
  },

  'umbuchungen PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse, kennung }) => {
      anwendung.umbuchungAendern(Number(kennung), (await liesJson(anfrage)) as UmbuchungEingabe)
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  'umbuchungen DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, adresse, kennung }) => {
      anwendung.umbuchungLoeschen(Number(kennung))
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  'bankkonten POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const id = anwendung.bankkontoAnlegen((await liesJson(anfrage)) as BankkontoAnlageEingabe)
      sendeJson(antwort, 200, { id, ...buchungsstand(anwendung, adresse) })
    },
  },

  'bankkonten PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse, kennung }) => {
      anwendung.bankkontoAendern(Number(kennung), (await liesJson(anfrage)) as BankkontoEingabe)
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  'bankkonten DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, adresse, kennung }) => {
      anwendung.bankkontoLoeschen(Number(kennung))
      sendeJson(antwort, 200, buchungsstand(anwendung, adresse))
    },
  },

  'jahreskontostaende GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, { staende: anwendung.jahreskontostaende(jahrangabe(adresse)) })
    },
  },

  // Die Verteilung wird immer für ein Jahr gezeigt; es reist als Abfrage mit,
  // damit eine Änderung dieselbe Periode zurückgibt, die davor zu sehen war.
  'verteilung GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, verteilungsstand(anwendung, zahl(adresse, 'jahr')))
    },
  },

  'verteilung POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage }) => {
      const { jahr } = (await liesJson(anfrage)) as { jahr: number }
      anwendung.wirtschaftsperiodeAnlegen(jahr)
      sendeJson(antwort, 200, verteilungsstand(anwendung, jahr))
    },
  },

  // Die Kennung ist die Kostenart: der Umlageschlüssel hängt an ihr und an dem
  // Jahr, das die Abfrage nennt. Fehlt das Jahr, geht das Fehlen als solches
  // weiter — was eine Wirtschaftsperiode ist, entscheidet die Anwendung.
  'verteilung/ruecklage PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const jahr = jahrangabe(adresse)
      anwendung.erhaltungsruecklageSchluesselFestlegen(
        jahr,
        (await liesJson(anfrage)) as UmlageschluesselEingabe,
      )
      sendeJson(antwort, 200, verteilungsstand(anwendung, jahr))
    },
  },

  'jahresbetrag-erhaltungsruecklage PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const jahr = jahrangabe(adresse)
      const eingabe = (await liesJson(anfrage)) as { nettoZugefuehrtCent: number }
      anwendung.jahresbetragErhaltungsruecklageFestlegen(jahr, eingabe.nettoZugefuehrtCent)
      sendeJson(antwort, 200, verteilungsstand(anwendung, jahr))
    },
  },

  'verteilung PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse, kennung }) => {
      const jahr = jahrangabe(adresse)
      anwendung.umlageschluesselFestlegen(
        jahr,
        Number(kennung),
        (await liesJson(anfrage)) as UmlageschluesselEingabe,
      )
      sendeJson(antwort, 200, verteilungsstand(anwendung, jahr))
    },
  },

  'personenzahlen PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const jahr = jahrangabe(adresse)
      anwendung.personenzahlenFestlegen(jahr, (await liesJson(anfrage)) as readonly Personenzahl[])
      sendeJson(antwort, 200, verteilungsstand(anwendung, jahr))
    },
  },

  'personenzahlen POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const jahr = zahl(adresse, 'jahr')
      const vorher = anwendung.verteilung(jahr)
      if (vorher.jahr === null) {
        throw new Eingabefehler('Noch keine Wirtschaftsperiode angelegt — Personenzahlen können noch nicht erfasst werden.')
      }
      anwendung.personenzahlAenderungFestlegen((await liesJson(anfrage)) as PersonenzahlAenderung)
      sendeJson(antwort, 200, verteilungsstand(anwendung, vorher.jahr))
    },
  },

  'personenzahlen DELETE': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      const jahr = jahrangabe(adresse)
      const einheitId = zahl(adresse, 'einheitId') ?? Number.NaN
      anwendung.personenzahlLoeschen(jahr, einheitId, text(adresse, 'gueltigAb'))
      sendeJson(antwort, 200, verteilungsstand(anwendung, jahr))
    },
  },

  // Der Wirtschaftsplan wird wie die Verteilung immer für ein Jahr gezeigt.
  'wirtschaftsplan GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, planstand(anwendung, zahl(adresse, 'jahr')))
    },
  },

  'wirtschaftsplan PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const jahr = jahrangabe(adresse)
      anwendung.wirtschaftsplanFestlegen(jahr, (await liesJson(anfrage)) as readonly GeplanteKosten[])
      sendeJson(antwort, 200, planstand(anwendung, jahr))
    },
  },

  'wirtschaftsplan/planwerte PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const jahr = jahrangabe(adresse)
      anwendung.wirtschaftsplanPlanwerteFestlegen(
        jahr,
        (await liesJson(anfrage)) as WirtschaftsplanPlanwerteEingabe,
      )
      sendeJson(antwort, 200, planstand(anwendung, jahr))
    },
  },

  // Die Vorschüsse werden immer für ein Jahr gezeigt; es reist wie bei der
  // Verteilung als Abfrage mit, damit eine Änderung dieselbe Periode
  // zurückgibt, die davor zu sehen war.
  'vorschuesse GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, vorschussstand(anwendung, adresse))
    },
  },

  'vorschuesse POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const id = anwendung.vorschussErfassen((await liesJson(anfrage)) as VorschussEingabe)
      sendeJson(antwort, 200, { id, ...vorschussstand(anwendung, adresse) })
    },
  },

  'vorschuesse/stapel POST': {
    bedingung: 'mitStapel',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const ids = anwendung.vorschussStapelErfassen(
        (await liesJson(anfrage)) as VorschussStapelEingabe,
      )
      sendeJson(antwort, 200, { ids, ...vorschussstand(anwendung, adresse) })
    },
  },

  'vorschuesse PUT': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse, kennung }) => {
      anwendung.vorschussAendern(Number(kennung), (await liesJson(anfrage)) as VorschussEingabe)
      sendeJson(antwort, 200, vorschussstand(anwendung, adresse))
    },
  },

  'vorschuesse DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ anwendung, antwort, adresse, kennung }) => {
      anwendung.vorschussLoeschen(Number(kennung))
      sendeJson(antwort, 200, vorschussstand(anwendung, adresse))
    },
  },

  // Die Jahresabrechnung gibt jeder Aufruf vollständig zurück — sie trägt die
  // Fassung, aus der ihre Zahlen stammen, und die Historie der Periode; nach
  // einem Abschluss ist das genau der Stand, den die Anzeige braucht.
  'jahresabrechnung GET': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      sendeJson(antwort, 200, abrechnungsstand(anwendung, adresse))
    },
  },

  'abschluss POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, adresse }) => {
      const fassung = anwendung.wirtschaftsperiodeAbschliessen(jahrangabe(adresse))
      sendeJson(antwort, 200, { fassung, ...abrechnungsstand(anwendung, adresse) })
    },
  },

  'oeffnung POST': {
    bedingung: 'ohneKennung',
    handler: async ({ anwendung, antwort, anfrage, adresse }) => {
      const { kommentar } = (await liesJson(anfrage)) as { kommentar: string }
      anwendung.wirtschaftsperiodeOeffnen(jahrangabe(adresse), kommentar)
      sendeJson(antwort, 200, abrechnungsstand(anwendung, adresse))
    },
  },

  // Von hier an spricht der Adapter mit der Vermietung. Die Mietverhältnisse
  // werden wie die Verteilung immer für ein Jahr gezeigt.
  'mietverhaeltnisse GET': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, adresse }) => {
      sendeJson(antwort, 200, vermietungsstand(vermietung, adresse))
    },
  },

  'mietverhaeltnisse POST': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const id = vermietung.mietverhaeltnisAnlegen((await liesJson(anfrage)) as MietverhaeltnisEingabe)
      sendeJson(antwort, 200, { id, ...vermietungsstand(vermietung, adresse) })
    },
  },

  // Zwei Fälle unter derselben Methode: eine Kennung ändert das Mietverhältnis,
  // eine Kennung mit `ende` dahinter beendet es nur — ein eigener Pfad und kein
  // Sonderfall des Änderns, weil er einen Tag setzt und nichts sonst anrührt.
  'mietverhaeltnisse PUT': {
    bedingung: 'immer',
    handler: async ({ vermietung, antwort, anfrage, adresse, kennung, rest }) => {
      if (kennung !== undefined && rest === undefined) {
        vermietung.mietverhaeltnisAendern(
          Number(kennung),
          (await liesJson(anfrage)) as MietverhaeltnisEingabe,
        )
        sendeJson(antwort, 200, vermietungsstand(vermietung, adresse))
        return
      }

      if (rest === 'ende') {
        const { ende } = (await liesJson(anfrage)) as { ende: string }
        vermietung.mietverhaeltnisBeenden(Number(kennung), ende)
        sendeJson(antwort, 200, vermietungsstand(vermietung, adresse))
        return
      }

      sendeJson(antwort, 404, { fehler: 'Unbekannter Endpunkt' })
    },
  },

  'mietverhaeltnisse DELETE': {
    bedingung: 'mitKennung',
    handler: async ({ vermietung, antwort, adresse, kennung }) => {
      vermietung.mietverhaeltnisLoeschen(Number(kennung))
      sendeJson(antwort, 200, vermietungsstand(vermietung, adresse))
    },
  },

  // Der Personenzahlvorschlag ist eine reine Auskunft der Vermietung. Er
  // schreibt nichts: die Übernahme geht über `personenzahlen` der Gemeinschaft,
  // ausgelöst durch die verwaltende Person (ADR-0012). Die Oberfläche ruft
  // deshalb zwei Pfade an und ist damit die einzige Brücke zwischen den
  // Kontexten.
  'personenzahlvorschlaege GET': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, adresse }) => {
      sendeJson(antwort, 200, {
        vorschlaege: vermietung.personenzahlvorschlaege(zahl(adresse, 'jahr')),
      })
    },
  },

  // Die Heizkostenbeträge hängen an denselben Perioden wie die
  // Mietverhältnisse und werden wie sie immer für ein Jahr gezeigt.
  'heizkosten GET': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, adresse }) => {
      sendeJson(antwort, 200, heizkostenstand(vermietung, adresse))
    },
  },

  // Ein Pfad für Erfassen und Ändern: welcher Zeitraum gemeint ist, steht im
  // Ziel und nicht in einer Kennung — ein Betrag ohne Ziel gäbe es nicht.
  //
  // Die Periode kommt aus der Abfrage und nicht aus dem Körper, wie überall
  // sonst: sonst könnte geschrieben werden, was danach nicht zurückkommt, und
  // die Anzeige zeigte die Änderung als verloren an.
  'heizkosten PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const { ziel, betragCent } = (await liesJson(anfrage)) as HeizkostenbetragEingabe
      vermietung.heizkostenbetragErfassen({ jahr: jahrangabe(adresse), ziel, betragCent })
      sendeJson(antwort, 200, heizkostenstand(vermietung, adresse))
    },
  },

  'heizkosten DELETE': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const { ziel } = (await liesJson(anfrage)) as { ziel: Heizkostenziel }
      vermietung.heizkostenbetragEntfernen(jahrangabe(adresse), ziel)
      sendeJson(antwort, 200, heizkostenstand(vermietung, adresse))
    },
  },

  // Fertige externe Eurobeträge werden je allgemeiner Kostenposition und
  // Nutzung übernommen. Die alte Heizkostentabelle bleibt lesbar, ist aber
  // kein zweiter automatischer Abrechnungsposten.
  'externe-betraege GET': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, adresse }) => {
      sendeJson(antwort, 200, {
        uebersicht: vermietung.externeBetragsaufteilungen(zahl(adresse, 'jahr')),
      })
    },
  },

  'externe-betraege PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const eingabe = (await liesJson(anfrage)) as Omit<ExterneBetragsaufteilungEingabe, 'jahr'>
      sendeJson(antwort, 200, {
        uebersicht: vermietung.externeBetragsaufteilungFestlegen({
          ...eingabe,
          jahr: jahrangabe(adresse),
        }),
      })
    },
  },

  'externe-betraege DELETE': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const { kostenartId, einheitId } = (await liesJson(anfrage)) as {
        kostenartId: number
        einheitId: number
      }
      sendeJson(antwort, 200, {
        uebersicht: vermietung.externeBetragsaufteilungEntfernen(
          jahrangabe(adresse),
          kostenartId,
          einheitId,
        ),
      })
    },
  },

  'externe-betraege/uebernehmen-heizkosten POST': {
    bedingung: 'mitKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const eingabe = (await liesJson(anfrage)) as Omit<ExterneHeizkostenUebernahmeEingabe, 'jahr'>
      sendeJson(antwort, 200, {
        uebersicht: vermietung.alteHeizkostenUebernehmen({
          ...eingabe,
          jahr: jahrangabe(adresse),
        }),
      })
    },
  },

  // Verbrauchsmengen gehören zur zweiten Verteilung innerhalb einer Einheit.
  // Die Periode und der eingefrorene Einheitsbetrag kommen ausschließlich aus
  // der Leseschnittstelle der Gemeinschaft.
  'verbrauchsmengen GET': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, adresse }) => {
      sendeJson(antwort, 200, {
        uebersicht: vermietung.verbrauchsaufteilungen(zahl(adresse, 'jahr')),
      })
    },
  },

  'verbrauchsmengen PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const { kostenartId, einheitId, mengen } =
        (await liesJson(anfrage)) as Omit<VerbrauchsmengenEingabe, 'jahr'>
      sendeJson(antwort, 200, {
        uebersicht: vermietung.verbrauchsmengenFestlegen({
          jahr: jahrangabe(adresse),
          kostenartId,
          einheitId,
          mengen,
        }),
      })
    },
  },

  // Die Betriebskostenabrechnung kennt nur abgeschlossene Perioden; welche das
  // sind, sagt sie selbst. Ein offenes Jahr endet als Fehlermeldung der
  // Anwendung — der Adapter entscheidet das nicht.
  'betriebskosten GET': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, adresse }) => {
      sendeJson(antwort, 200, betriebskostenstand(vermietung, adresse))
    },
  },

  // Die geleistete Vorauszahlung wie der Heizkostenbetrag: ein Pfad für
  // Erfassen und Ändern, das Ziel im Körper und die Periode in der Abfrage.
  // Zurück kommt der Stand der Abrechnungen — dort wirkt sie sich aus.
  'vorauszahlungen PUT': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const { mietverhaeltnisId, art, betragCent } =
        (await liesJson(anfrage)) as GeleisteteVorauszahlungEingabe
      vermietung.geleisteteVorauszahlungErfassen({
        jahr: jahrangabe(adresse),
        mietverhaeltnisId,
        art,
        betragCent,
      })
      sendeJson(antwort, 200, betriebskostenstand(vermietung, adresse))
    },
  },

  'vorauszahlungen DELETE': {
    bedingung: 'ohneKennung',
    handler: async ({ vermietung, antwort, anfrage, adresse }) => {
      const { mietverhaeltnisId, art } = (await liesJson(anfrage)) as {
        mietverhaeltnisId: number
        art: Vorauszahlungsart
      }
      vermietung.geleisteteVorauszahlungEntfernen(jahrangabe(adresse), mietverhaeltnisId, art)
      sendeJson(antwort, 200, betriebskostenstand(vermietung, adresse))
    },
  },

  // Den Drucktag setzt diese Schicht selbst (`heute()`): er ist Eingabe wie der
  // Anfragekörper, keine Entscheidung der Dokumente (ADR-0013). Die
  // Anwendungen haben dieselbe Vorgabe nur für Aufrufer, die ihn nicht angeben.
  // Die Dokumente gehen als PDF zurück und nicht als JSON: der Browser zeigt
  // sie an, und die verwaltende Person legt sie ab oder druckt sie. Die
  // Oberfläche verlinkt sie deshalb bloß, statt sie durchzureichen.
  //
  // Vier Dokumentarten unter derselben Methode, unterschieden über die
  // Kennung: die Einzelabrechnung, der Wirtschaftsplan und die
  // Betriebskostenabrechnung tragen zusätzlich den Eigentümer bzw. das
  // Mietverhältnis in `rest`.
  'dokumente GET': {
    bedingung: 'immer',
    handler: async ({ anwendung, vermietung, antwort, adresse, kennung, rest, sendeDokument }) => {
      if (kennung === 'gesamtabrechnung' && rest === undefined) {
        await sendeDokument(
          anwendung.gesamtabrechnungDokument(zahl(adresse, 'jahr'), zahl(adresse, 'fassung'), heute()),
        )
        return
      }

      // Die Kennung hinter der Dokumentart ist der Eigentümer: die
      // Einzelabrechnung geht an ihn und nicht an die Einheit.
      if (kennung === 'einzelabrechnung' && rest !== undefined) {
        await sendeDokument(
          anwendung.einzelabrechnungDokument(
            Number(rest),
            zahl(adresse, 'jahr'),
            zahl(adresse, 'fassung'),
            heute(),
          ),
        )
        return
      }

      // Auch der Wirtschaftsplan geht an den Eigentümer und nicht an die
      // Einheit. Ohne Fassungsangabe: ein Plan entsteht aus der Periode, nicht
      // aus einem abgeschlossenen Stand.
      if (kennung === 'wirtschaftsplan' && rest !== undefined) {
        await sendeDokument(anwendung.wirtschaftsplanDokument(Number(rest), zahl(adresse, 'jahr'), heute()))
        return
      }

      // Das eine Dokument, das aus der Vermietung kommt: die Kennung dahinter
      // ist das Mietverhältnis und nicht der Eigentümer — bei einem
      // Mieterwechsel wird dieselbe Einheit zweimal abgerechnet, gegenüber
      // zwei Mietern.
      if (kennung === 'betriebskostenabrechnung' && rest !== undefined) {
        await sendeDokument(
          vermietung.betriebskostenabrechnungDokument(
            Number(rest),
            zahl(adresse, 'jahr'),
            heute(),
            zahl(adresse, 'ausgabestand'),
          ),
        )
        return
      }

      sendeJson(antwort, 404, { fehler: 'Unbekannter Endpunkt' })
    },
  },
}

async function beantworteApi(
  anwendung: GemeinschaftAnwendung,
  vermietung: VermietungAnwendung,
  anwendungseinstellungen: Anwendungseinstellungen,
  anfrage: IncomingMessage,
  antwort: ServerResponse,
  adresse: URL,
  sendeDokument: ApiKontext['sendeDokument'],
): Promise<void> {
  const methode = anfrage.method ?? 'GET'
  const [bereich, kennung, rest] = adresse.pathname.replace('/api/', '').split('/')
  const ohneKennung = kennung === undefined && rest === undefined
  const mitKennung = kennung !== undefined && rest === undefined

  const spezifischerEintrag =
    kennung === undefined ? undefined : apiTabelle[`${bereich}/${kennung} ${methode}`]
  const eintrag = spezifischerEintrag ?? apiTabelle[`${bereich} ${methode}`]
  const bedingungErfuellt =
    eintrag !== undefined &&
    (eintrag.bedingung === 'immer' ||
      (eintrag.bedingung === 'mitStapel' && kennung === 'stapel' && rest === undefined) ||
      (eintrag.bedingung === 'ohneKennung' && ohneKennung) ||
      (eintrag.bedingung === 'mitKennung' && mitKennung))

  if (bedingungErfuellt) {
    await eintrag.handler({
      anwendung,
      vermietung,
      anwendungseinstellungen,
      anfrage,
      antwort,
      adresse,
      kennung,
      rest,
      sendeDokument,
    })
    return
  }

  sendeJson(antwort, 404, { fehler: 'Unbekannter Endpunkt' })
}

/**
 * Druckt das Dokument und gibt es aus.
 *
 * `inline` und nicht `attachment`: gelesen wird es, bevor es verschickt wird —
 * der Dateiname steht trotzdem daran, für den, der es ablegt.
 */
async function sendePdf(
  antwort: ServerResponse,
  dokument: Dokument,
  pdfDrucken: (html: string) => Promise<Buffer>,
): Promise<void> {
  const pdf = await pdfDrucken(dokument.html)

  antwort.writeHead(200, {
    'content-type': 'application/pdf',
    'content-length': pdf.length,
    'content-disposition': `inline; filename="${dokument.dateiname}.pdf"`,
  })
  antwort.end(pdf)
}

/**
 * Übersetzt die Abfrageparameter in einen Buchungsfilter. Eine leere Angabe ist
 * keine Angabe — was der Filter nicht sagt, grenzt nicht ein. Ob die Werte
 * brauchbar sind, entscheidet die Anwendung.
 */
function filter(adresse: URL): Buchungsfilter {
  return {
    jahr: zahl(adresse, 'jahr'),
    von: text(adresse, 'von'),
    bis: text(adresse, 'bis'),
    kostenartId: zahl(adresse, 'kostenartId'),
    bankkontoId: zahl(adresse, 'bankkontoId'),
  }
}

function buchungsstand(anwendung: GemeinschaftAnwendung, adresse: URL) {
  return { uebersicht: anwendung.buchungsuebersicht(filter(adresse)) }
}

function verteilungsstand(anwendung: GemeinschaftAnwendung, jahr: number | undefined) {
  return { uebersicht: anwendung.verteilung(jahr) }
}

function planstand(anwendung: GemeinschaftAnwendung, jahr: number | undefined) {
  return { plan: anwendung.wirtschaftsplan(jahr) }
}

function vorschussstand(anwendung: GemeinschaftAnwendung, adresse: URL) {
  return { uebersicht: anwendung.vorschuesse(zahl(adresse, 'jahr')) }
}

function abrechnungsstand(anwendung: GemeinschaftAnwendung, adresse: URL) {
  return {
    abrechnung: anwendung.jahresabrechnung(zahl(adresse, 'jahr'), zahl(adresse, 'fassung')),
  }
}

function vermietungsstand(vermietung: VermietungAnwendung, adresse: URL) {
  return { uebersicht: vermietung.mietverhaeltnisse(zahl(adresse, 'jahr')) }
}

function heizkostenstand(vermietung: VermietungAnwendung, adresse: URL) {
  return { uebersicht: vermietung.heizkosten(zahl(adresse, 'jahr')) }
}

function betriebskostenstand(vermietung: VermietungAnwendung, adresse: URL) {
  return { uebersicht: vermietung.betriebskostenabrechnungen(zahl(adresse, 'jahr')) }
}

/** Eine leere Angabe ist keine Angabe. */
function text(adresse: URL, name: string): string | undefined {
  const wert = adresse.searchParams.get(name)
  return wert === null || wert === '' ? undefined : wert
}

/** Ob die Zahl brauchbar ist, entscheidet die Anwendung und nicht der Adapter. */
function zahl(adresse: URL, name: string): number | undefined {
  const wert = text(adresse, name)
  return wert === undefined ? undefined : Number(wert)
}

/**
 * Das Jahr, für das geschrieben wird. Fehlt es, wird daraus keine Fehlermeldung
 * des Adapters, sondern eine unbrauchbare Angabe — die Anwendung weist sie ab
 * und sagt dabei dasselbe, was sie zu jedem anderen unmöglichen Jahr sagt.
 */
function jahrangabe(adresse: URL): number {
  return zahl(adresse, 'jahr') ?? Number.NaN
}

async function liesJson(anfrage: IncomingMessage): Promise<unknown> {
  const teile: Buffer[] = []
  for await (const teil of anfrage) teile.push(teil as Buffer)
  return JSON.parse(Buffer.concat(teile).toString('utf8'))
}

function anwendungseinstellungenImSpeicher(): Anwendungseinstellungen {
  let aktiviert = false
  return {
    vermietungsbereichAktiv: () => aktiviert,
    vermietungsbereichAktivSetzen: (neuerWert) => {
      aktiviert = neuerWert
    },
  }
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
