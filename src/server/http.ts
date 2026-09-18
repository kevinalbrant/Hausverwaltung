import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { extname, join, normalize } from 'node:path'

import { heute } from '../darstellung/format.ts'
import { alsPdf } from '../dokumente/druck.ts'
import {
  Eingabefehler,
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
  type UmbuchungEingabe,
  type UmlageschluesselEingabe,
  type VorschussEingabe,
} from '../gemeinschaft/anwendung.ts'
import type {
  GeleisteteVorauszahlungEingabe,
  HeizkostenbetragEingabe,
  Heizkostenziel,
  MietverhaeltnisEingabe,
  VermietungAnwendung,
  Vorauszahlungsart,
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
): Server {
  return createServer((anfrage, antwort) => {
    const adresse = new URL(anfrage.url ?? '/', 'http://localhost')
    const pfad = adresse.pathname

    if (pfad.startsWith('/api/')) {
      beantworteApi(anwendung, vermietung, anfrage, antwort, adresse).catch((fehler: unknown) => {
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
  vermietung: VermietungAnwendung,
  anfrage: IncomingMessage,
  antwort: ServerResponse,
  adresse: URL,
): Promise<void> {
  const methode = anfrage.method ?? 'GET'
  const [bereich, kennung, rest] = adresse.pathname.replace('/api/', '').split('/')
  const ohneKennung = kennung === undefined && rest === undefined
  const mitKennung = kennung !== undefined && rest === undefined

  if (bereich === 'gemeinschaft' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, { stammdaten: anwendung.stammdaten() })
    return
  }

  if (bereich === 'gemeinschaft' && methode === 'PUT' && ohneKennung) {
    anwendung.stammdatenPflegen((await liesJson(anfrage)) as GemeinschaftStammdaten)
    sendeJson(antwort, 200, { stammdaten: anwendung.stammdaten() })
    return
  }

  // Der Stichtag reist als Abfrage mit: die Zuordnung Einheit↔Eigentümer ist
  // datiert, und ohne ihn zeigt die Anwendung den heutigen Stand.
  if (bereich === 'einheiten' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht(text(adresse, 'stichtag')) })
    return
  }

  if (bereich === 'einheiten' && methode === 'POST' && ohneKennung) {
    const id = anwendung.einheitAnlegen((await liesJson(anfrage)) as EinheitEingabe)
    sendeJson(antwort, 200, { id, uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  if (bereich === 'einheiten' && methode === 'PUT' && mitKennung) {
    anwendung.einheitAendern(Number(kennung), (await liesJson(anfrage)) as EinheitEingabe)
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  if (bereich === 'einheiten' && methode === 'DELETE' && mitKennung) {
    anwendung.einheitLoeschen(Number(kennung))
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  if (bereich === 'eigentuemer' && methode === 'DELETE' && mitKennung) {
    anwendung.eigentuemerLoeschen(Number(kennung))
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  // Der Eigentümerwechsel gibt denselben Stand zurück wie die Einheiten: er
  // ändert, wer in ihrer Liste steht.
  if (bereich === 'eigentuemerwechsel' && methode === 'POST' && ohneKennung) {
    anwendung.eigentuemerwechselErfassen((await liesJson(anfrage)) as EigentuemerwechselEingabe)
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  // Die Kennung ist die Einheit, der Stichtag steht in der Abfrage: beide
  // zusammen benennen den einen Wechsel, der zurückgenommen wird.
  if (bereich === 'eigentuemerwechsel' && methode === 'DELETE' && mitKennung) {
    anwendung.eigentuemerwechselLoeschen(Number(kennung), text(adresse, 'ab') ?? '')
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  if (bereich === 'kostenarten' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, { uebersicht: anwendung.kostenartenuebersicht() })
    return
  }

  if (bereich === 'kostenarten' && methode === 'POST' && ohneKennung) {
    const id = anwendung.kostenartAnlegen((await liesJson(anfrage)) as KostenartEingabe)
    sendeJson(antwort, 200, { id, uebersicht: anwendung.kostenartenuebersicht() })
    return
  }

  if (bereich === 'kostenarten' && methode === 'PUT' && mitKennung) {
    anwendung.kostenartAendern(Number(kennung), (await liesJson(anfrage)) as KostenartEingabe)
    sendeJson(antwort, 200, { uebersicht: anwendung.kostenartenuebersicht() })
    return
  }

  if (bereich === 'kostenarten' && methode === 'DELETE' && mitKennung) {
    anwendung.kostenartLoeschen(Number(kennung))
    sendeJson(antwort, 200, { uebersicht: anwendung.kostenartenuebersicht() })
    return
  }

  if (bereich === 'eigentuemer' && methode === 'POST' && ohneKennung) {
    const id = anwendung.eigentuemerAnlegen((await liesJson(anfrage)) as EigentuemerEingabe)
    sendeJson(antwort, 200, { id, uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  if (bereich === 'eigentuemer' && methode === 'PUT' && mitKennung) {
    const eingabe = (await liesJson(anfrage)) as EigentuemerEingabe
    anwendung.eigentuemerAendern(Number(kennung), eingabe)
    sendeJson(antwort, 200, { uebersicht: anwendung.einheitenuebersicht() })
    return
  }

  // Jeder Aufruf rund um die Buchungen gibt den Stand zurück, den der
  // mitgeschickte Filter zeigt — sonst spränge die Anzeige nach dem Speichern
  // auf alle Buchungen zurück.
  const buchungsstand = () => ({ uebersicht: anwendung.buchungsuebersicht(filter(adresse)) })

  if (bereich === 'buchungen' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  if (bereich === 'buchungen' && methode === 'POST' && ohneKennung) {
    const id = anwendung.buchungErfassen((await liesJson(anfrage)) as BuchungEingabe)
    sendeJson(antwort, 200, { id, ...buchungsstand() })
    return
  }

  if (bereich === 'buchungen' && methode === 'PUT' && mitKennung) {
    anwendung.buchungAendern(Number(kennung), (await liesJson(anfrage)) as BuchungEingabe)
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  if (bereich === 'buchungen' && methode === 'DELETE' && mitKennung) {
    anwendung.buchungLoeschen(Number(kennung))
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  // Eine Umbuchung gehört zum Bild der Buchungen und gibt deshalb denselben
  // Stand zurück: sie ändert die Kontostände, die dort oben stehen.
  if (bereich === 'umbuchungen' && methode === 'POST' && ohneKennung) {
    const id = anwendung.umbuchungErfassen((await liesJson(anfrage)) as UmbuchungEingabe)
    sendeJson(antwort, 200, { id, ...buchungsstand() })
    return
  }

  if (bereich === 'umbuchungen' && methode === 'PUT' && mitKennung) {
    anwendung.umbuchungAendern(Number(kennung), (await liesJson(anfrage)) as UmbuchungEingabe)
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  if (bereich === 'umbuchungen' && methode === 'DELETE' && mitKennung) {
    anwendung.umbuchungLoeschen(Number(kennung))
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  if (bereich === 'bankkonten' && methode === 'POST' && ohneKennung) {
    const id = anwendung.bankkontoAnlegen((await liesJson(anfrage)) as BankkontoEingabe)
    sendeJson(antwort, 200, { id, ...buchungsstand() })
    return
  }

  if (bereich === 'bankkonten' && methode === 'PUT' && mitKennung) {
    anwendung.bankkontoAendern(Number(kennung), (await liesJson(anfrage)) as BankkontoEingabe)
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  if (bereich === 'bankkonten' && methode === 'DELETE' && mitKennung) {
    anwendung.bankkontoLoeschen(Number(kennung))
    sendeJson(antwort, 200, buchungsstand())
    return
  }

  // Die Verteilung wird immer für ein Jahr gezeigt; es reist als Abfrage mit,
  // damit eine Änderung dieselbe Periode zurückgibt, die davor zu sehen war.
  const verteilungsstand = (jahr: number | undefined) => ({
    uebersicht: anwendung.verteilung(jahr),
  })

  if (bereich === 'verteilung' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, verteilungsstand(zahl(adresse, 'jahr')))
    return
  }

  if (bereich === 'verteilung' && methode === 'POST' && ohneKennung) {
    const { jahr } = (await liesJson(anfrage)) as { jahr: number }
    anwendung.wirtschaftsperiodeAnlegen(jahr)
    sendeJson(antwort, 200, verteilungsstand(jahr))
    return
  }

  // Die Kennung ist die Kostenart: der Umlageschlüssel hängt an ihr und an dem
  // Jahr, das die Abfrage nennt. Fehlt das Jahr, geht das Fehlen als solches
  // weiter — was eine Wirtschaftsperiode ist, entscheidet die Anwendung.
  if (bereich === 'verteilung' && methode === 'PUT' && mitKennung) {
    const jahr = jahrangabe(adresse)
    anwendung.umlageschluesselFestlegen(
      jahr,
      Number(kennung),
      (await liesJson(anfrage)) as UmlageschluesselEingabe,
    )
    sendeJson(antwort, 200, verteilungsstand(jahr))
    return
  }

  if (bereich === 'personenzahlen' && methode === 'PUT' && ohneKennung) {
    const jahr = jahrangabe(adresse)
    anwendung.personenzahlenFestlegen(jahr, (await liesJson(anfrage)) as readonly Personenzahl[])
    sendeJson(antwort, 200, verteilungsstand(jahr))
    return
  }

  // Der Wirtschaftsplan wird wie die Verteilung immer für ein Jahr gezeigt.
  const planstand = (jahr: number | undefined) => ({ plan: anwendung.wirtschaftsplan(jahr) })

  if (bereich === 'wirtschaftsplan' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, planstand(zahl(adresse, 'jahr')))
    return
  }

  if (bereich === 'wirtschaftsplan' && methode === 'PUT' && ohneKennung) {
    const jahr = jahrangabe(adresse)
    anwendung.wirtschaftsplanFestlegen(jahr, (await liesJson(anfrage)) as readonly GeplanteKosten[])
    sendeJson(antwort, 200, planstand(jahr))
    return
  }

  // Die Vorschüsse werden immer für ein Jahr gezeigt; es reist wie bei der
  // Verteilung als Abfrage mit, damit eine Änderung dieselbe Periode
  // zurückgibt, die davor zu sehen war.
  const vorschussstand = () => ({ uebersicht: anwendung.vorschuesse(zahl(adresse, 'jahr')) })

  if (bereich === 'vorschuesse' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, vorschussstand())
    return
  }

  if (bereich === 'vorschuesse' && methode === 'POST' && ohneKennung) {
    const id = anwendung.vorschussErfassen((await liesJson(anfrage)) as VorschussEingabe)
    sendeJson(antwort, 200, { id, ...vorschussstand() })
    return
  }

  if (bereich === 'vorschuesse' && methode === 'PUT' && mitKennung) {
    anwendung.vorschussAendern(Number(kennung), (await liesJson(anfrage)) as VorschussEingabe)
    sendeJson(antwort, 200, vorschussstand())
    return
  }

  if (bereich === 'vorschuesse' && methode === 'DELETE' && mitKennung) {
    anwendung.vorschussLoeschen(Number(kennung))
    sendeJson(antwort, 200, vorschussstand())
    return
  }

  // Die Jahresabrechnung gibt jeder Aufruf vollständig zurück — sie trägt die
  // Fassung, aus der ihre Zahlen stammen, und die Historie der Periode; nach
  // einem Abschluss ist das genau der Stand, den die Anzeige braucht.
  const abrechnungsstand = () => ({
    abrechnung: anwendung.jahresabrechnung(zahl(adresse, 'jahr'), zahl(adresse, 'fassung')),
  })

  if (bereich === 'jahresabrechnung' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, abrechnungsstand())
    return
  }

  if (bereich === 'abschluss' && methode === 'POST' && ohneKennung) {
    const fassung = anwendung.wirtschaftsperiodeAbschliessen(jahrangabe(adresse))
    sendeJson(antwort, 200, { fassung, ...abrechnungsstand() })
    return
  }

  if (bereich === 'oeffnung' && methode === 'POST' && ohneKennung) {
    const { kommentar } = (await liesJson(anfrage)) as { kommentar: string }
    anwendung.wirtschaftsperiodeOeffnen(jahrangabe(adresse), kommentar)
    sendeJson(antwort, 200, abrechnungsstand())
    return
  }

  // Von hier an spricht der Adapter mit der Vermietung. Die Mietverhältnisse
  // werden wie die Verteilung immer für ein Jahr gezeigt.
  const vermietungsstand = () => ({
    uebersicht: vermietung.mietverhaeltnisse(zahl(adresse, 'jahr')),
  })

  if (bereich === 'mietverhaeltnisse' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, vermietungsstand())
    return
  }

  if (bereich === 'mietverhaeltnisse' && methode === 'POST' && ohneKennung) {
    const id = vermietung.mietverhaeltnisAnlegen((await liesJson(anfrage)) as MietverhaeltnisEingabe)
    sendeJson(antwort, 200, { id, ...vermietungsstand() })
    return
  }

  if (bereich === 'mietverhaeltnisse' && methode === 'PUT' && mitKennung) {
    vermietung.mietverhaeltnisAendern(
      Number(kennung),
      (await liesJson(anfrage)) as MietverhaeltnisEingabe,
    )
    sendeJson(antwort, 200, vermietungsstand())
    return
  }

  if (bereich === 'mietverhaeltnisse' && methode === 'DELETE' && mitKennung) {
    vermietung.mietverhaeltnisLoeschen(Number(kennung))
    sendeJson(antwort, 200, vermietungsstand())
    return
  }

  // Das Beenden ist ein eigener Pfad und kein Sonderfall des Änderns: es setzt
  // einen Tag und rührt nichts sonst an.
  if (bereich === 'mietverhaeltnisse' && methode === 'PUT' && rest === 'ende') {
    const { ende } = (await liesJson(anfrage)) as { ende: string }
    vermietung.mietverhaeltnisBeenden(Number(kennung), ende)
    sendeJson(antwort, 200, vermietungsstand())
    return
  }

  // Der Personenzahlvorschlag ist eine reine Auskunft der Vermietung. Er
  // schreibt nichts: die Übernahme geht über `personenzahlen` der Gemeinschaft,
  // ausgelöst durch die verwaltende Person (ADR-0012). Die Oberfläche ruft
  // deshalb zwei Pfade an und ist damit die einzige Brücke zwischen den
  // Kontexten.
  if (bereich === 'personenzahlvorschlaege' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, {
      vorschlaege: vermietung.personenzahlvorschlaege(zahl(adresse, 'jahr')),
    })
    return
  }

  // Die Heizkostenbeträge hängen an denselben Perioden wie die
  // Mietverhältnisse und werden wie sie immer für ein Jahr gezeigt.
  const heizkostenstand = () => ({ uebersicht: vermietung.heizkosten(zahl(adresse, 'jahr')) })

  if (bereich === 'heizkosten' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, heizkostenstand())
    return
  }

  // Ein Pfad für Erfassen und Ändern: welcher Zeitraum gemeint ist, steht im
  // Ziel und nicht in einer Kennung — ein Betrag ohne Ziel gäbe es nicht.
  //
  // Die Periode kommt aus der Abfrage und nicht aus dem Körper, wie überall
  // sonst: sonst könnte geschrieben werden, was danach nicht zurückkommt, und
  // die Anzeige zeigte die Änderung als verloren an.
  if (bereich === 'heizkosten' && methode === 'PUT' && ohneKennung) {
    const { ziel, betragCent } = (await liesJson(anfrage)) as HeizkostenbetragEingabe
    vermietung.heizkostenbetragErfassen({ jahr: jahrangabe(adresse), ziel, betragCent })
    sendeJson(antwort, 200, heizkostenstand())
    return
  }

  if (bereich === 'heizkosten' && methode === 'DELETE' && ohneKennung) {
    const { ziel } = (await liesJson(anfrage)) as { ziel: Heizkostenziel }
    vermietung.heizkostenbetragEntfernen(jahrangabe(adresse), ziel)
    sendeJson(antwort, 200, heizkostenstand())
    return
  }

  // Die Betriebskostenabrechnung kennt nur abgeschlossene Perioden; welche das
  // sind, sagt sie selbst. Ein offenes Jahr endet als Fehlermeldung der
  // Anwendung — der Adapter entscheidet das nicht.
  const betriebskostenstand = () => ({
    uebersicht: vermietung.betriebskostenabrechnungen(zahl(adresse, 'jahr')),
  })

  if (bereich === 'betriebskosten' && methode === 'GET' && ohneKennung) {
    sendeJson(antwort, 200, betriebskostenstand())
    return
  }

  // Die geleistete Vorauszahlung wie der Heizkostenbetrag: ein Pfad für
  // Erfassen und Ändern, das Ziel im Körper und die Periode in der Abfrage.
  // Zurück kommt der Stand der Abrechnungen — dort wirkt sie sich aus.
  if (bereich === 'vorauszahlungen' && methode === 'PUT' && ohneKennung) {
    const { mietverhaeltnisId, art, betragCent } =
      (await liesJson(anfrage)) as GeleisteteVorauszahlungEingabe
    vermietung.geleisteteVorauszahlungErfassen({
      jahr: jahrangabe(adresse),
      mietverhaeltnisId,
      art,
      betragCent,
    })
    sendeJson(antwort, 200, betriebskostenstand())
    return
  }

  if (bereich === 'vorauszahlungen' && methode === 'DELETE' && ohneKennung) {
    const { mietverhaeltnisId, art } = (await liesJson(anfrage)) as {
      mietverhaeltnisId: number
      art: Vorauszahlungsart
    }
    vermietung.geleisteteVorauszahlungEntfernen(jahrangabe(adresse), mietverhaeltnisId, art)
    sendeJson(antwort, 200, betriebskostenstand())
    return
  }

  // Den Drucktag setzt diese Schicht selbst (`heute()`): er ist Eingabe wie der
  // Anfragekörper, keine Entscheidung der Dokumente (ADR-0013). Die Anwendungen
  // haben dieselbe Vorgabe nur für Aufrufer, die ihn nicht angeben.
  // Die Dokumente gehen als PDF zurück und nicht als JSON: der Browser zeigt
  // sie an, und die verwaltende Person legt sie ab oder druckt sie. Die
  // Oberfläche verlinkt sie deshalb bloß, statt sie durchzureichen.
  if (bereich === 'dokumente' && methode === 'GET' && kennung === 'gesamtabrechnung' && rest === undefined) {
    await sendePdf(
      antwort,
      anwendung.gesamtabrechnungDokument(zahl(adresse, 'jahr'), zahl(adresse, 'fassung'), heute()),
    )
    return
  }

  // Die Kennung hinter der Dokumentart ist der Eigentümer: die Einzelabrechnung
  // geht an ihn und nicht an die Einheit.
  if (bereich === 'dokumente' && methode === 'GET' && kennung === 'einzelabrechnung' && rest !== undefined) {
    await sendePdf(
      antwort,
      anwendung.einzelabrechnungDokument(
        Number(rest),
        zahl(adresse, 'jahr'),
        zahl(adresse, 'fassung'),
        heute(),
      ),
    )
    return
  }

  // Auch der Wirtschaftsplan geht an den Eigentümer und nicht an die Einheit.
  // Ohne Fassungsangabe: ein Plan entsteht aus der Periode, nicht aus einem
  // abgeschlossenen Stand.
  if (bereich === 'dokumente' && methode === 'GET' && kennung === 'wirtschaftsplan' && rest !== undefined) {
    await sendePdf(antwort, anwendung.wirtschaftsplanDokument(Number(rest), zahl(adresse, 'jahr'), heute()))
    return
  }

  // Das eine Dokument, das aus der Vermietung kommt: die Kennung dahinter ist
  // das Mietverhältnis und nicht der Eigentümer — bei einem Mieterwechsel wird
  // dieselbe Einheit zweimal abgerechnet, gegenüber zwei Mietern.
  if (
    bereich === 'dokumente' &&
    methode === 'GET' &&
    kennung === 'betriebskostenabrechnung' &&
    rest !== undefined
  ) {
    await sendePdf(
      antwort,
      vermietung.betriebskostenabrechnungDokument(Number(rest), zahl(adresse, 'jahr'), heute()),
    )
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
async function sendePdf(antwort: ServerResponse, dokument: Dokument): Promise<void> {
  const pdf = await alsPdf(dokument.html)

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
    von: text(adresse, 'von'),
    bis: text(adresse, 'bis'),
    kostenartId: zahl(adresse, 'kostenartId'),
    bankkontoId: zahl(adresse, 'bankkontoId'),
  }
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
