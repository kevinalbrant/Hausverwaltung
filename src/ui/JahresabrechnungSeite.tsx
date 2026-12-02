import { useEffect, useState } from 'react'

import type {
  Abrechnungsposten,
  Einzelabrechnung,
  Jahresabrechnung,
  JahreskontostandSpeicherung,
  Vermoegensuebersicht,
} from '../gemeinschaft/anwendung.ts'
import {
  alsEuro,
  alsGewicht,
  alsTag,
  alsZeitpunkt,
  alsSchluesselwort,
  alsSchluesselwortFuerFassung,
  alsVerbrauchsmasstab,
  alsVerbrauchsmenge,
  betragsklasse,
  postenschluessel,
  summe,
  unverteiltNachSchluessel,
} from './anzeige.ts'
import { sendeAnfrage, type Jahresabrechnungsantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { OeffnungFormular } from './OeffnungFormular.tsx'
import { JahreskontostaendeFormular } from './JahreskontostaendeFormular.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { istZufuehrungZurErhaltungsruecklage } from '../gemeinschaft/begriffe.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import { Seitenkopf } from './Seitenkopf.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

/**
 * Die Jahresabrechnung einer Wirtschaftsperiode.
 *
 * Die Seite, die die Zahlen nur zeigt: wer hier eine für falsch hält, ändert
 * sie nicht hier, sondern dort, wo sie herkommt. Gehandelt wird nur an einer
 * Stelle — dem Abschluss, der aus den gezeigten Zahlen einen Stand macht, und
 * dem begründeten Öffnen, das ihn wieder aufhebt.
 */
export function JahresabrechnungSeite() {
  const [abrechnung, setAbrechnung] = useState<Jahresabrechnung | null>(null)
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')
  // Leer heißt „die geltende Fassung", und ohne eine: die neu gerechneten Zahlen.
  const [fassung, setFassung] = useState('')
  const [oeffnung, setOeffnung] = useState(false)
  // Die Stelle des Postens, dessen Nachweis offen ist — nicht der Posten
  // selbst: er wandert mit jedem Abruf neu ein, und eine festgehaltene Kopie
  // zeigte irgendwann etwas anderes als die Tabelle darunter.
  const [nachweisstelle, setNachweisstelle] = useState<number | null>(null)
  const [hinweis, setHinweis] = useState('')
  // Dieselbe Sperre schützt Abschluss und Öffnen — beide Knöpfe sind nie
  // gleichzeitig sichtbar (siehe Fassungsstand), sie teilen sich denselben
  // Zustand wie jede andere Anfrage dieser Seite.
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  const abfrage = [
    ...(jahr === '' ? [] : [`jahr=${jahr}`]),
    ...(fassung === '' ? [] : [`fassung=${fassung}`]),
  ]
  const angehaengt = abfrage.length === 0 ? '' : `?${abfrage.join('&')}`

  useEffect(() => {
    // Ein offener Nachweis gehört dem Stand, aus dem er stammt: eine andere
    // Periode oder Fassung sortiert ihre Posten anders, und dieselbe Stelle
    // meinte dort eine andere Kostenart.
    setNachweisstelle(null)
    void sendeAnfrage<Jahresabrechnungsantwort>(`/api/jahresabrechnung${angehaengt}`)
      .then((antwort) => setAbrechnung(antwort.abrechnung))
      .catch(() => setHinweis('Die Jahresabrechnung konnte nicht berechnet werden.'))
  }, [angehaengt])

  /**
   * Abschluss und Öffnen geben die Abrechnung vollständig zurück; die Anzeige
   * folgt ihr. Danach steht immer der geltende Stand da und nicht die Fassung,
   * die davor gewählt war — sie wäre nach dem Vorgang eine andere.
   */
  async function sendeUndUebernimm(pfad: string, koerper?: unknown): Promise<boolean> {
    setHinweis('')
    try {
      const antwort = await sendeAnfrage<Jahresabrechnungsantwort>(pfad, 'POST', koerper)
      setFassung('')
      setNachweisstelle(null)
      setAbrechnung(antwort.abrechnung)
      return true
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Der Vorgang ist fehlgeschlagen.')
      return false
    }
  }

  async function jahreskontostaendeSpeichern(
    eingaben: readonly JahreskontostandSpeicherung[],
  ): Promise<void> {
    if (gezeigtesJahr === null) return

    await geschuetzt(async () => {
      setHinweis('')
      try {
        const antwort = await sendeAnfrage<Jahresabrechnungsantwort>(
          `/api/jahreskontostaende?jahr=${gezeigtesJahr}`,
          'PUT',
          eingaben,
        )
        setFassung('')
        setAbrechnung(antwort.abrechnung)
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Die Bestände konnten nicht gespeichert werden.')
      }
    })
  }

  const kopf = (
    <Seitenkopf
      titel="Jahresabrechnung"
          erklaerung="Was die Wirtschaftsperiode an Kosten gebracht hat, welche Beträge aus den Kontoauszügen stammen und was aus den erfassten Geldbewegungen berechnet wird."
    />
  )

  if (abrechnung === null) {
    return (
      <>
        {kopf}
        <p role="status">{hinweis === '' ? 'Wird geladen …' : hinweis}</p>
      </>
    )
  }

  const gezeigtesJahr = abrechnung.jahr
  // Der Posten, dessen Nachweis gefragt ist. Seine Stelle reist mit, denn die
  // Anteile der Einzelabrechnungen stehen in der Reihenfolge der Aufstellung.
  const nachgefragterPosten =
    nachweisstelle === null ? undefined : abrechnung.gesamtaufstellung[nachweisstelle]

  return (
    <>
      {kopf}

      <Periodenauswahl
        jahr={gezeigtesJahr}
        jahre={abrechnung.jahre}
        gewaehlt={jahr}
        waehlen={(gewaehlt) => {
          // Eine Fassungsnummer gehört ihrer Periode: in einer anderen meint sie
          // einen anderen Stand oder gar keinen.
          setFassung('')
          setJahr(gewaehlt)
        }}
      />

      {gezeigtesJahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Abgerechnet wird über ein Kalenderjahr — legen Sie
          im Bereich Verteilung zuerst eines an.
        </p>
      ) : (
        <>
          <Fassungsstand
            abrechnung={abrechnung}
            jahr={gezeigtesJahr}
            waehleFassung={setFassung}
            abschliessen={() => {
              void geschuetzt(() => sendeUndUebernimm(`/api/abschluss?jahr=${gezeigtesJahr}`))
            }}
            gesperrt={gesperrt}
            oeffnen={() => {
              setHinweis('')
              setOeffnung(true)
            }}
          />
          <Dokumente abrechnung={abrechnung} jahr={gezeigtesJahr} />
          <Gesamtaufstellung abrechnung={abrechnung} zeigeNachweis={setNachweisstelle} />
          <Einzelabrechnungen abrechnung={abrechnung} zeigeNachweis={setNachweisstelle} />
          <JahreskontostaendeFormular
            key={JSON.stringify([
              gezeigtesJahr,
              abrechnung.abgeschlossen,
              abrechnung.fassung,
              abrechnung.jahreskontostaende,
            ])}
            jahr={gezeigtesJahr}
            staende={abrechnung.jahreskontostaende}
            bearbeitbar={!abrechnung.abgeschlossen && abrechnung.fassung === null}
            gesperrt={gesperrt}
            speichern={jahreskontostaendeSpeichern}
          />
          {abrechnung.vermoegen !== null && <Vermoegen vermoegen={abrechnung.vermoegen} />}
        </>
      )}

      {nachgefragterPosten !== undefined && nachweisstelle !== null && (
        <Dialog
          titel={`Nachweis: ${nachgefragterPosten.bezeichnung} ${gezeigtesJahr ?? ''}`}
          schliessen={() => setNachweisstelle(null)}
        >
          <Nachweis
            abrechnung={abrechnung}
            posten={nachgefragterPosten}
            stelle={nachweisstelle}
          />
        </Dialog>
      )}

      {oeffnung && gezeigtesJahr !== null && abrechnung.fassung !== null && (
        <Dialog
          titel={`Wirtschaftsperiode ${gezeigtesJahr} öffnen`}
          hinweis={hinweis}
          schliessen={() =>
            schliessenGesperrt(() => {
              setOeffnung(false)
              setHinweis('')
            })
          }
        >
          <OeffnungFormular
            jahr={gezeigtesJahr}
            fassung={abrechnung.fassung}
            oeffnen={async (kommentar) => {
              await geschuetzt(async () => {
                if (
                  await sendeUndUebernimm(`/api/oeffnung?jahr=${gezeigtesJahr}`, { kommentar })
                ) {
                  setOeffnung(false)
                }
              })
            }}
            abbrechen={() =>
              schliessenGesperrt(() => {
                setOeffnung(false)
                setHinweis('')
              })
            }
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {!oeffnung && hinweis !== '' && (
        <p className="abweichung" role="status">
          {hinweis}
        </p>
      )}
    </>
  )
}

/**
 * Der Stand der Periode: offen oder abgeschlossen, und mit welcher Fassung.
 *
 * Er steht über der Abrechnung und nicht unter ihr, weil er sagt, wie die
 * Zahlen darunter zu lesen sind — vorläufig oder festgeschrieben. Wer eine
 * ältere Fassung wählt, sieht das ausdrücklich vermerkt: zwei Stände
 * nebeneinanderzulegen ist der Zweck der Nummerierung, aber nur, solange
 * erkennbar bleibt, welcher gerade vor einem liegt.
 */
function Fassungsstand(eigenschaften: {
  abrechnung: Jahresabrechnung
  jahr: number
  waehleFassung: (nummer: string) => void
  abschliessen: () => void
  oeffnen: () => void
  gesperrt: boolean
}) {
  const { abgeschlossen, fassung, fassungen } = eigenschaften.abrechnung
  const geltend = fassungen.find((eintrag) => eintrag.geoeffnet === null) ?? null
  // Eine gezeigte Fassung, die nicht die geltende ist — auch dann, wenn es gar
  // keine geltende gibt, weil die Periode gerade offen ist.
  const veraltet = fassung !== null && fassung !== geltend?.nummer

  return (
    <div className="karte">
      <table>
        <caption>Abschluss und Fassungen {eigenschaften.jahr}</caption>
        <thead>
          <tr>
            <th scope="col">Fassung</th>
            <th scope="col">Abgeschlossen</th>
            <th scope="col">Wieder geöffnet</th>
            <th scope="col" className="zahl">
              Anzeige
            </th>
          </tr>
        </thead>
        <tbody>
          {fassungen.map((eintrag) => (
            <tr key={eintrag.nummer}>
              <td>
                Fassung {eintrag.nummer}
                {eintrag.nummer === fassung && <span className="nebenbei">wird gerade gezeigt</span>}
              </td>
              <td>{alsZeitpunkt(eintrag.abgeschlossenAm)}</td>
              <td>
                {eintrag.geoeffnet === null ? (
                  '—'
                ) : (
                  <>
                    {alsZeitpunkt(eintrag.geoeffnet.am)}
                    <span className="nebenbei">{eintrag.geoeffnet.kommentar}</span>
                  </>
                )}
              </td>
              <td className="zahl">
                <button
                  type="button"
                  className="leise"
                  disabled={eintrag.nummer === fassung}
                  onClick={() => eigenschaften.waehleFassung(String(eintrag.nummer))}
                >
                  Anzeigen
                </button>
              </td>
            </tr>
          ))}
          {fassungen.length === 0 && (
            <tr>
              <td colSpan={4} className="leer">
                Noch nicht abgeschlossen — die Zahlen unten sind soeben gerechnet und ändern sich mit
                jeder Erfassung.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {veraltet && (
        <p className="abweichung" role="status">
          Gezeigt wird Fassung {fassung}.{' '}
          {geltend === null
            ? 'Sie gilt nicht mehr — die Periode ist derzeit geöffnet.'
            : `Sie wurde durch Fassung ${geltend.nummer} ersetzt und gilt nicht mehr.`}
        </p>
      )}

      {!eigenschaften.abrechnung.vollstaendigkeit.vollstaendig && (
        <p className="abweichung" role="status">
          Abschluss gesperrt: {vollstaendigkeitsmeldung(eigenschaften.abrechnung.vollstaendigkeit)}
        </p>
      )}

      {veraltet ? (
        // Kein Abschluss und kein Öffnen, solange ein alter Stand vor einem
        // liegt: beides bezöge sich auf Zahlen, die hier gerade nicht stehen.
        <div className="knopfreihe">
          <button type="button" onClick={() => eigenschaften.waehleFassung('')}>
            Geltenden Stand zeigen
          </button>
        </div>
      ) : abgeschlossen ? (
        <>
          <p className="nebenbei">
            Die Periode ist abgeschlossen: Rechnungen, Vorschüsse und Umlageschlüssel sind nicht mehr
            veränderbar, und die Abrechnung wird nicht mehr gerechnet, sondern gelesen.
          </p>
          <div className="knopfreihe">
            <button type="button" onClick={eigenschaften.oeffnen}>
              Periode öffnen …
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="nebenbei">
            Der Abschluss schreibt die gezeigten Zahlen als Fassung {(fassungen[0]?.nummer ?? 0) + 1}{' '}
            fest und sperrt die Erfassung dieser Periode. Rückgängig gemacht wird das nur durch das
            Öffnen mit einem Kommentar.
          </p>
          <div className="knopfreihe">
            <button
              type="button"
              className="haupt"
              disabled={
                eigenschaften.gesperrt || !eigenschaften.abrechnung.vollstaendigkeit.vollstaendig
              }
              onClick={eigenschaften.abschliessen}
            >
              {eigenschaften.gesperrt ? 'Schließt ab …' : 'Wirtschaftsperiode abschließen'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Die Dokumente, die verschickt werden: die Gesamtabrechnung für die eigenen
 * Unterlagen und je Eigentümer eine Einzelabrechnung.
 *
 * Nur aus einer Fassung — solange die Periode offen ist, gibt es keine Nummer,
 * die ein Empfänger seinem Blatt ansehen könnte, und deshalb auch kein Blatt.
 * Gezeigt wird die Fassung, die gerade vor einem liegt: so lässt sich auch eine
 * ältere nachdrucken.
 *
 * Als Verweise und nicht als Knöpfe: der Browser holt das PDF, zeigt es an und
 * legt es ab, wohin die verwaltende Person es haben will. Die Oberfläche muss
 * es dafür nicht anfassen.
 */
function Dokumente(eigenschaften: { abrechnung: Jahresabrechnung; jahr: number }) {
  const { einzelabrechnungen, fassung } = eigenschaften.abrechnung
  if (fassung === null) return null

  const abfrage = `?jahr=${eigenschaften.jahr}&fassung=${fassung}`

  // Ein Eigentümer, dem zwei Einheiten gehören, bekommt einen Brief und nicht
  // zwei — die Einzelabrechnung geht an ihn, mit einem Abschnitt je Einheit.
  const eigentuemer = [
    ...new Map(
      einzelabrechnungen.map((eintrag) => [eintrag.einheit.eigentuemer.id, eintrag.einheit.eigentuemer]),
    ).values(),
  ]

  return (
    <div className="karte">
      <table>
        <caption>Dokumente zu Fassung {fassung}</caption>
        <thead>
          <tr>
            <th scope="col">Dokument</th>
            <th scope="col" className="zahl">
              Ausgabe
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              Gesamtabrechnung {eigenschaften.jahr}
              <span className="nebenbei">Alle Einheiten nebeneinander — für die eigenen Unterlagen.</span>
            </td>
            <td className="zahl">
              <a
                className="knopf"
                href={`/api/dokumente/gesamtabrechnung${abfrage}`}
                target="_blank"
                rel="noreferrer"
              >
                PDF öffnen
              </a>
            </td>
          </tr>
          {eigentuemer.map((person) => (
            <tr key={person.id}>
              <td>
                Einzelabrechnung für {person.name}
                <span className="nebenbei">
                  Ohne die Zahlen der anderen Eigentümer — so, wie sie verschickt wird.
                </span>
              </td>
              <td className="zahl">
                <a
                  className="knopf"
                  href={`/api/dokumente/einzelabrechnung/${person.id}${abfrage}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  PDF öffnen
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="nebenbei">
        Kopfzeile, Fußzeile und Anschreiben stammen aus den Stammdaten und werden beim Druck aktuell
        gelesen. Ein Nachdruck zeigt deshalb dieselben Zahlen wie das Original, aber den heutigen
        Briefkopf.
      </p>
    </div>
  )
}

/**
 * Was die Periode gekostet hat, je Kostenart und nach welchem Schlüssel es
 * verteilt wurde.
 *
 * Aufgeführt sind die umlagerelevanten Kosten, und die Fußzeile sagt das auch:
 * was aus der Erhaltungsrücklage bezahlt wurde, ist bereits aufgebracht und
 * steht allein in der Vermögensübersicht. Ohne diesen Zusatz läse sich die
 * Gesamtsumme als alles, was das Jahr an Geld gekostet hat, und widerspräche
 * der Tabelle drei Karten weiter unten.
 *
 * Blieb ein Posten unverteilt, steht die verteilte Summe als zweite Zeile
 * darunter. Die Abweichung ist die Nachricht: sie soll dort auffallen, wo die
 * Gesamtsumme steht, und nicht erst dem, der zwei Tabellen nebeneinanderhält.
 *
 * Jeder Betrag ist zugleich der Griff zu seinem Nachweis — dort und nicht in
 * einer eigenen Spalte, weil genau er es ist, den ein Eigentümer am Telefon
 * nennt.
 */
function Gesamtaufstellung(eigenschaften: {
  abrechnung: Jahresabrechnung
  zeigeNachweis: (stelle: number) => void
}) {
  const { gesamtaufstellung, kostenCent, verteiltCent, jahr } = eigenschaften.abrechnung

  return (
    <div className="karte">
      <table>
        <caption>Gesamtaufstellung {jahr}</caption>
        <thead>
          <tr>
            <th scope="col">Posten</th>
            <th scope="col">Umlageschlüssel</th>
            <th scope="col" className="zahl">
              Betrag
            </th>
          </tr>
        </thead>
        <tbody>
          {gesamtaufstellung.map((posten, stelle) => (
            <tr key={postenschluessel(posten)}>
              <td>
                {posten.bezeichnung}
                {istZufuehrungZurErhaltungsruecklage(posten) && (
                  <span className="nebenbei">
                    {posten.nachweis?.herkunft === 'jahresbetrag'
                      ? 'Separater Jahresbetrag: ' +
                        alsEuro(posten.nachweis.nettoZugefuehrtCent ?? 0) +
                        ' netto; historische Umbuchungen sind nicht zusätzlich angesetzt.'
                      : posten.nachweis === null
                        ? 'Zuführung zur Erhaltungsrücklage — kein Aufwand der Gemeinschaft, aber von den Eigentümern aufzubringen.'
                        : 'Aus historischen Umbuchungen abgeleitet — kein Aufwand der Gemeinschaft, aber von den Eigentümern aufzubringen.'}
                  </span>
                )}
              </td>
              <td>
                {alsSchluesselwort(posten.schluessel)}
                {posten.verbrauch !== null && posten.verbrauch !== undefined && (
                  <span className="nebenbei">{alsVerbrauchsmasstab(posten.verbrauch)}</span>
                )}
                {posten.schluessel === null && (
                  <span className="nebenbei">Bitte bewusst einen Schlüssel auswählen.</span>
                )}
                {!posten.verteilbar &&
                  posten.schluessel !== null &&
                  posten.schluessel !== 'festeEurobetraege' &&
                  posten.betragCent !== 0 && (
                  <span className="nebenbei">{unverteiltNachSchluessel(posten.schluessel)}</span>
                )}
              </td>
              <td className="zahl">
                <button
                  type="button"
                  className="leise als-text"
                  aria-label={`Nachweis zu ${posten.bezeichnung}`}
                  onClick={() => eigenschaften.zeigeNachweis(stelle)}
                >
                  {alsEuro(posten.betragCent)}
                </button>
              </td>
            </tr>
          ))}
          {gesamtaufstellung.length === 0 && (
            <tr>
              <td colSpan={3} className="leer">
                Noch keine Kostenart erfasst.
              </td>
            </tr>
          )}
        </tbody>
        {gesamtaufstellung.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={2}>Gesamtsumme der umlagerelevanten Kosten</td>
              <td className="zahl">{alsEuro(kostenCent)}</td>
            </tr>
            {verteiltCent !== kostenCent && (
              <tr>
                <td colSpan={2}>davon auf die Einheiten verteilt</td>
                <td className="zahl">{alsEuro(verteiltCent)}</td>
              </tr>
            )}
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Je Einheit eine Einzelabrechnung, in zwei Tabellen.
 *
 * Zuerst das Ergebnis — Kosten, geleistete Vorschüsse, Zahlungssaldo —, darunter die
 * Aufschlüsselung, aus der es folgt. Beides in einer Tabelle stand hier schon:
 * sie wird mit jeder Kostenart um eine Spalte breiter, und ausgerechnet die,
 * um derentwillen die Seite geöffnet wird, schob sich als erste aus dem Bild.
 *
 * Alle Einheiten untereinander und nicht acht Abschnitte: am Bildschirm wird
 * verglichen, und die Fußzeilen zeigen dabei, dass die Verteilung auf den Cent
 * aufgeht. Die Auftrennung in einen Brief je Eigentümer ist Sache der
 * PDF-Ausgabe.
 *
 * Der Weg zum Nachweis führt über den Spaltenkopf und nicht über jede Zelle:
 * eine Spalte ist eine Kostenart, und der Nachweis, den sie öffnet, zeigt jeden
 * Anteil dieser Spalte neben dem Gewicht, aus dem er folgt. Ein Griff je Zelle
 * führte achtmal an denselben Ort und machte die Tabelle unlesbar.
 */
function Einzelabrechnungen(eigenschaften: {
  abrechnung: Jahresabrechnung
  zeigeNachweis: (stelle: number) => void
}) {
  const { einzelabrechnungen, gesamtaufstellung, jahr, nichtZugeordneteVorschuesseCent } =
    eigenschaften.abrechnung

  if (einzelabrechnungen.length === 0) {
    return (
      <p role="status">
        Noch keine Einheit angelegt. Ohne Einheiten gibt es nichts, worauf sich die Kosten verteilen
        ließen.
      </p>
    )
  }

  return (
    <>
      <div className="karte">
        <p className="nebenbei">
          Der Zahlungssaldo vergleicht die Kosten mit tatsächlich erfassten Zahlungen. Ein positiver
          Wert bedeutet, dass die Zahlungen die Kosten übersteigen; ein negativer Wert zeigt Kosten,
          die durch die erfassten Zahlungen nicht gedeckt sind.
        </p>
        <table>
          <caption>Einzelabrechnungen {jahr}</caption>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col" className="zahl">
                Kosten
              </th>
              <th scope="col" className="zahl">
                Geleistete Vorschüsse
              </th>
              <th scope="col" className="zahl">
                Zahlungssaldo
              </th>
            </tr>
          </thead>
          <tbody>
            {einzelabrechnungen.map((eintrag) => (
              <tr key={eintrag.einheit.id}>
                <td>
                  {eintrag.einheit.bezeichnung}
                  <span className="nebenbei">{eintrag.einheit.eigentuemer.name}</span>
                </td>
                <td className="zahl">{alsEuro(eintrag.kostenCent)}</td>
                <td className="zahl">{alsEuro(eintrag.vorschuesseCent)}</td>
                <td className={`zahl ${betragsklasse(eintrag.zahlungssaldoCent)}`}>
                  {alsEuro(eintrag.zahlungssaldoCent)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Summe</td>
              <td className="zahl">{alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.kostenCent))}</td>
              <td className="zahl">{alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.vorschuesseCent))}</td>
              <td
                className={`zahl ${betragsklasse(spalte(einzelabrechnungen, (eintrag) => eintrag.zahlungssaldoCent))}`}
              >
                {alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.zahlungssaldoCent))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {nichtZugeordneteVorschuesseCent !== 0 && (
        <p className="abweichung" role="status">
          {alsEuro(nichtZugeordneteVorschuesseCent)} an Vorschüssen stehen in keiner
          Einzelabrechnung: sie stammen von jemandem, dem keine Einheit gehört.
        </p>
      )}

      <div className="karte">
        <table>
          <caption>Anteile je Kostenart {jahr}</caption>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              {gesamtaufstellung.map((posten, stelle) => (
                <th key={postenschluessel(posten)} scope="col" className="zahl">
                  <button
                    type="button"
                    className="leise als-text"
                    aria-label={`Nachweis zu ${posten.bezeichnung}`}
                    onClick={() => eigenschaften.zeigeNachweis(stelle)}
                  >
                    {posten.bezeichnung}
                  </button>
                </th>
              ))}
              <th scope="col" className="zahl">
                Kosten
              </th>
            </tr>
          </thead>
          <tbody>
            {einzelabrechnungen.map((eintrag) => (
              <tr key={eintrag.einheit.id}>
                <td>{eintrag.einheit.bezeichnung}</td>
                {eintrag.anteile.map((anteil) => (
                  <td key={postenschluessel(anteil)} className="zahl">
                    {anteil.betragErfasst === false ? '—' : alsEuro(anteil.betragCent)}
                  </td>
                ))}
                <td className="zahl">{alsEuro(eintrag.kostenCent)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Summe</td>
              {gesamtaufstellung.map((posten, stelle) => (
                <td key={postenschluessel(posten)} className="zahl">
                  {alsEuro(
                    summe(
                      einzelabrechnungen.map((eintrag) => eintrag.anteile[stelle]?.betragCent ?? 0),
                    ),
                  )}
                </td>
              ))}
              <td className="zahl">{alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.kostenCent))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  )
}

/**
 * Woher ein Betrag kommt und wonach er verteilt wurde — die Antwort auf die
 * häufigste Rückfrage im Betrieb.
 *
 * Zwei Tabellen, weil es zwei Fragen sind: „warum ist das so viel?" beantworten
 * die Buchungen, „warum entfällt auf mich so viel?" die Gewichte. Sie stehen in
 * einem Fenster, weil am Telefon beide nacheinander kommen.
 *
 * Gezeigt wird, was die gerade gelesene Fassung mitgeschrieben hat, und nicht,
 * was heute erfasst ist: eine drei Jahre alte Abrechnung erklärt sich mit ihren
 * eigenen Zahlen (ADR-0009).
 */
function Nachweis(eigenschaften: {
  abrechnung: Jahresabrechnung
  posten: Abrechnungsposten
  stelle: number
}) {
  const { einzelabrechnungen, fassung } = eigenschaften.abrechnung
  const { posten } = eigenschaften
  const { nachweis } = posten
  const personentageBelegt = nachweis?.personenzeiten !== undefined
  const massstab = alsSchluesselwortFuerFassung(posten.schluessel, personentageBelegt)
  const gewichte = new Map(
    nachweis?.gewichte.map((eintrag) => [eintrag.einheitId, eintrag.gewicht]) ?? [],
  )

  // Je Einheit einmal zusammengestellt, statt an zwei Stellen dieselbe Stelle
  // in dieselbe Liste zu greifen. Die Anteile stehen in der Reihenfolge der
  // Gesamtaufstellung — deshalb überhaupt eine Stelle.
  const jeEinheit = einzelabrechnungen.map((eintrag) => ({
    einheit: eintrag.einheit,
    gewicht: nachweis === null ? null : (gewichte.get(eintrag.einheit.id) ?? 0),
    betragCent: eintrag.anteile[eigenschaften.stelle]?.betragCent ?? 0,
    betragErfasst: eintrag.anteile[eigenschaften.stelle]?.betragErfasst !== false,
    verbrauch: eintrag.anteile[eigenschaften.stelle]?.verbrauch ?? null,
  }))

  return (
    <>
      {nachweis === null ? (
        // Die Gewichte fehlen mit dem Nachweis, der Schlüssel und die Anteile
        // nicht: sie stehen in den Zahlen der Fassung selbst. Gezeigt wird
        // deshalb, was sie festhält, und benannt, was sie nicht festhält.
        <p role="status" className="abweichung">
          Fassung {fassung} wurde abgeschlossen, bevor die Nachweise mitgeschrieben wurden. Ihre
          Zahlen gelten unverändert — die Buchungen dahinter und die Gewichte hält sie aber nicht
          fest, und aus dem heutigen Bestand ließe sich das nur behaupten.
        </p>
      ) : (
        <>
          <table>
            <caption>
              {nachweis.herkunft === 'jahresbetrag'
                ? 'Manuell erfasster Jahresbetrag'
                : istZufuehrungZurErhaltungsruecklage(posten)
                  ? 'Umbuchungen'
                  : 'Rechnungen'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Zahlungstag</th>
                {/*
                  Das Bankkonto steht unter dem Text und nicht in einer eigenen
                  Spalte: vier Spalten passen nicht ins Fenster, und von den
                  vieren ist es die, die man liest, nachdem man den Text gelesen
                  hat.
                */}
                <th scope="col">Vorgang</th>
                <th scope="col" className="zahl">
                  Betrag
                </th>
              </tr>
            </thead>
            <tbody>
              {nachweis.herkunft === 'jahresbetrag' &&
                nachweis.nettoZugefuehrtCent !== undefined && (
                  <tr>
                    <td>—</td>
                    <td>
                      Separater Nettobetrag: {alsEuro(nachweis.nettoZugefuehrtCent)} in die
                      Rücklage. Historische Umbuchungen sind nicht zusätzlich angesetzt.
                    </td>
                    <td className="zahl">{alsEuro(-nachweis.nettoZugefuehrtCent)}</td>
                  </tr>
                )}
              {nachweis.bewegungen.map((bewegung, stelle) => (
                // Die Stelle als Schlüssel: eine Bewegung reist ohne ihre
                // Kennung hierher, und die Liste steht fest — sie ist
                // eingefroren oder wird mit der ganzen Abrechnung neu geholt.
                <tr key={stelle}>
                  <td>{bewegung.datum === null ? '—' : alsTag(bewegung.datum)}</td>
                  <td>
                    {bewegung.text.trim() === ''
                      ? `${posten.bezeichnung} ${eigenschaften.abrechnung.jahr ?? ''}`
                      : bewegung.text}
                    <span className="nebenbei">{bewegung.bankkonto}</span>
                  </td>
                  <td className="zahl">{alsEuro(bewegung.betragCent)}</td>
                </tr>
              ))}
              {nachweis.bewegungen.length === 0 && nachweis.herkunft !== 'jahresbetrag' && (
                <tr>
                  <td colSpan={3} className="leer">
                    Nichts, was in diesen Betrag eingegangen ist.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                {/*
                  Hier gezählt und nicht aus dem Posten übernommen: gerade dass
                  die Zeilen darüber sich zu seinem Betrag addieren, ist die
                  Auskunft, die diese Zeile gibt.
                */}
                <td colSpan={2}>Summe</td>
                <td className="zahl">
                  {alsEuro(
                    nachweis.herkunft === 'jahresbetrag'
                      ? -(nachweis.nettoZugefuehrtCent ?? 0)
                      : summe(nachweis.bewegungen.map((bewegung) => bewegung.betragCent)),
                  )}
                </td>
              </tr>
            </tfoot>
          </table>

          <p className="nebenbei">
            Aufgeführt ist, was in diesen Betrag eingegangen ist. Was aus der Erhaltungsrücklage
            bezahlt wurde, ist bereits aufgebracht und wirkt allein in der Vermögensübersicht.
          </p>
        </>
      )}

      {nachweis !== null && nachweis.personenzeiten !== undefined && (
        <table>
          <caption>Personentage nach Einheit — eingefroren in Fassung {fassung}</caption>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col">Zeitraum</th>
              <th scope="col" className="zahl">Personen</th>
              <th scope="col" className="zahl">Tage</th>
              <th scope="col" className="zahl">Personentage</th>
              <th scope="col">Herkunft</th>
            </tr>
          </thead>
          <tbody>
            {nachweis.personenzeiten.flatMap((personenzahl) =>
              personenzahl.zeitraeume.map((zeitraum) => (
                <tr key={`${personenzahl.einheitId}-${zeitraum.von}-${zeitraum.bis}`}>
                  <td>
                    {einzelabrechnungen.find((eintrag) => eintrag.einheit.id === personenzahl.einheitId)
                      ?.einheit.bezeichnung ?? personenzahl.einheitId}
                  </td>
                  <td>{alsTag(zeitraum.von)} bis {alsTag(zeitraum.bis)}</td>
                  <td className="zahl">{zeitraum.anzahl ?? 'Keine Angabe'}</td>
                  <td className="zahl">{zeitraum.tage}</td>
                  <td className="zahl">{zeitraum.personentage ?? 'Nicht berechnet'}</td>
                  <td>
                    {zeitraum.herkunft === 'zeitpunkt' && zeitraum.gueltigAb !== null
                      ? `Gültig ab ${alsTag(zeitraum.gueltigAb)}`
                      : zeitraum.herkunft === 'jahreswert'
                        ? `Jahreswert ${eigenschaften.abrechnung.jahr ?? ''}`
                        : 'Keine Angabe'}
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      )}

      <table>
        <caption>Verteilt nach {massstab}</caption>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            <th scope="col" className="zahl">
              {posten.schluessel === 'festeEurobetraege'
                ? 'Fester Eurobetrag'
                : posten.schluessel === 'verbrauch'
                  ? 'Verbrauchsmenge'
                  : posten.schluessel === 'personenzahl'
                    ? personentageBelegt
                      ? 'Personentage'
                      : 'Personenzahl'
                    : 'Gewicht'}
            </th>
            {posten.schluessel !== 'festeEurobetraege' && (
              <th scope="col" className="zahl">
                Anteil
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {jeEinheit.map((zeile) => (
            <tr key={zeile.einheit.id}>
              <td>{zeile.einheit.bezeichnung}</td>
              <td className="zahl">
                {posten.schluessel === 'festeEurobetraege'
                  ? zeile.betragErfasst
                    ? alsEuro(zeile.betragCent)
                    : '—'
                  : posten.schluessel === 'verbrauch'
                    ? zeile.verbrauch === null
                      ? '—'
                      : alsVerbrauchsmenge(zeile.verbrauch.menge, zeile.verbrauch.masseinheit)
                  : zeile.gewicht === null || posten.schluessel === null
                    ? '—'
                    : alsGewicht(posten.schluessel, zeile.gewicht, personentageBelegt)}
              </td>
              {posten.schluessel !== 'festeEurobetraege' && (
                <td className="zahl">
                  {zeile.betragErfasst ? alsEuro(zeile.betragCent) : '—'}
                </td>
              )}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Summe</td>
            <td className="zahl">
              {posten.schluessel === 'festeEurobetraege'
                ? alsEuro(
                    summe(
                      jeEinheit
                        .filter((zeile) => zeile.betragErfasst)
                        .map((zeile) => zeile.betragCent),
                    ),
                  )
                : posten.schluessel === 'verbrauch'
                  ? posten.verbrauch === null ||
                    posten.verbrauch === undefined ||
                    posten.verbrauch.gesamtmenge === null
                    ? '—'
                    : alsVerbrauchsmenge(
                        posten.verbrauch.gesamtmenge,
                        posten.verbrauch.masseinheit,
                      )
                : nachweis === null || posten.schluessel === null
                  ? '—'
                  : alsGewicht(
                      posten.schluessel,
                      summe(jeEinheit.map((zeile) => zeile.gewicht ?? 0)),
                      personentageBelegt,
                    )}
            </td>
            {posten.schluessel !== 'festeEurobetraege' && (
              <td className="zahl">
                {alsEuro(
                  summe(
                    jeEinheit
                      .filter((zeile) => zeile.betragErfasst)
                      .map((zeile) => zeile.betragCent),
                  ),
                )}
              </td>
            )}
          </tr>
        </tfoot>
      </table>

      {!posten.verteilbar &&
        posten.schluessel !== null &&
        posten.schluessel !== 'festeEurobetraege' &&
        posten.betragCent !== 0 && (
        <p className="abweichung" role="status">
          {unverteiltNachSchluessel(posten.schluessel)}
        </p>
      )}
    </>
  )
}

/**
 * Was auf den Konten der Gemeinschaft lag, als die Periode endete.
 *
 * Die Erhaltungsrücklage steht in der Fußzeile ein zweites Mal — nicht als
 * Abzug, sondern als Angabe darüber, welcher Teil des Vermögens gebunden ist.
 * Beide Zahlen zusammen sind die Auskunft: was die Gemeinschaft hat, und was
 * davon für die Erhaltung schon versprochen ist.
 */
function Vermoegen(eigenschaften: { vermoegen: Vermoegensuebersicht }) {
  const { stichtag, bankkonten, erhaltungsruecklageCent, summeCent } = eigenschaften.vermoegen

  return (
    <div className="karte">
      <table>
        <caption>Aus Bewegungen berechnetes Vermögen zum {alsTag(stichtag)}</caption>
        <thead>
          <tr>
            <th scope="col">Bankkonto</th>
            <th scope="col" className="zahl">
              Berechneter Stand
            </th>
          </tr>
        </thead>
        <tbody>
          {bankkonten.map((konto) => (
            <tr key={konto.id}>
              <td>
                {konto.bezeichnung}
                <span className="nebenbei">
                  {konto.zweck === 'erhaltungsruecklage' ? 'Erhaltungsrücklage' : 'Bewirtschaftung'}
                </span>
              </td>
              <td className="zahl">{alsEuro(konto.standCent)}</td>
            </tr>
          ))}
          {bankkonten.length === 0 && (
            <tr>
              <td colSpan={2} className="leer">
                Noch kein Bankkonto angelegt.
              </td>
            </tr>
          )}
        </tbody>
        {bankkonten.length > 0 && (
          <tfoot>
            <tr>
              <td>Vermögen der Gemeinschaft</td>
              <td className="zahl">{alsEuro(summeCent)}</td>
            </tr>
            {erhaltungsruecklageCent !== null && (
              <tr>
                <td>davon Erhaltungsrücklage</td>
                <td className="zahl">{alsEuro(erhaltungsruecklageCent)}</td>
              </tr>
            )}
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Die Fußzeile einer Spalte: dieselbe Größe über alle Einheiten aufsummiert.
 *
 * Sie wird hier gezählt und nicht aus der Abrechnung übernommen — gerade, dass
 * die Zeilen darüber sich zu ihr addieren, ist die Auskunft, die diese Zeile
 * gibt.
 */
function spalte(
  einzelabrechnungen: readonly Einzelabrechnung[],
  groesse: (eintrag: Einzelabrechnung) => number,
): number {
  return summe(einzelabrechnungen.map(groesse))
}
