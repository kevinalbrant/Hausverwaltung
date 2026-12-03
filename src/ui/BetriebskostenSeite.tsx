import { useEffect, useState } from 'react'

import type {
  Betriebskostenabrechnung,
  Betriebskostenuebersicht,
  ExterneBetragsposition,
  ExterneBetragsuebersicht,
  Heizkostenuebersicht,
  Nutzungsziel,
  VerwaisteExterneBetragsposition,
  VerwaisteVorauszahlung,
  Vorauszahlungsangabe,
  Vorauszahlungsart,
} from '../vermietung/anwendung.ts'
import {
  alsAbrechnungsspitze,
  alsEuro,
  alsTag,
  alsZeitanteil,
  alsVerbrauchsmasstab,
  betragsklasse,
  schluesselwort,
} from './anzeige.ts'
import {
  jahrAbfrage,
  sendeAnfrage,
  type Betriebskostenantwort,
  type ExterneBetragsantwort,
  type Heizkostenantwort,
  type Jahresabrechnungsantwort,
} from './api.ts'
import { Dialog } from './Dialog.tsx'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { useFormular } from './formular.ts'
import { Ladezeichen } from './Ladezeichen.tsx'
import { useJahreskontext } from './Jahreskontext.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { ExterneBetragsFormular } from './ExterneBetragsFormular.tsx'

type ExterneBearbeitung = ExterneBetragsposition

/** Das Fenster, in dem eine geleistete Vorauszahlung erfasst wird. */
type Bearbeitung = {
  readonly abrechnung: Betriebskostenabrechnung
  readonly art: Vorauszahlungsart
}

/**
 * Die Betriebskostenabrechnungen einer abgeschlossenen Wirtschaftsperiode.
 *
 * Eine Seite, die nur zeigt: gerechnet wird aus dem, was anderswo erfasst ist —
 * die Kosten in der Gemeinschaft, die Mietverhältnisse und die
 * Heizkostenbeträge und Verbrauchsmengen in der Vermietung. Wer hier eine Zahl
 * für falsch hält, ändert sie dort, wo sie herkommt.
 *
 * Zur Auswahl stehen nur abgeschlossene Perioden: eine Betriebskostenabrechnung
 * entsteht erst nach dem Abschluss, und eine offene Periode anzubieten hieße,
 * eine Auswahl anzubieten, die als Fehlermeldung endet.
 */
export function BetriebskostenSeite() {
  const {
    uebersicht,
    bearbeitung,
    hinweis,
    gesperrt,
    aendere,
    bearbeite,
    schliessen,
    melde,
    uebernimm,
  } = useFormular<Betriebskostenantwort, Bearbeitung>()
  const { jahr } = useJahreskontext()
  const [offenePeriode, setOffenePeriode] = useState<number | null>(null)
  const [externe, setExterne] = useState<ExterneBetragsuebersicht | null>(null)
  const [alteHeizkosten, setAlteHeizkosten] = useState<Heizkostenuebersicht | null>(null)
  const [externeBearbeitung, setExterneBearbeitung] = useState<ExterneBearbeitung | null>(null)
  const [uebernahme, setUebernahme] = useState<Record<number, { kostenartId: string; quelle: string }>>({})

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    let aktuell = true
    async function laden(): Promise<void> {
      setOffenePeriode(null)
      if (jahr !== '') {
        const { abrechnung } = await sendeAnfrage<Jahresabrechnungsantwort>(
          `/api/jahresabrechnung${abfrage}`,
        )
        if (aktuell && abrechnung.jahr !== null && !abrechnung.abgeschlossen) {
          setOffenePeriode(abrechnung.jahr)
          melde('')
          return
        }
      }

      const [antwort, externeAntwort, alteHeizkostenAntwort] = await Promise.all([
        sendeAnfrage<Betriebskostenantwort>(`/api/betriebskosten${abfrage}`),
        sendeAnfrage<ExterneBetragsantwort>(`/api/externe-betraege${abfrage}`),
        sendeAnfrage<Heizkostenantwort>(`/api/heizkosten${abfrage}`),
      ])
      if (aktuell) {
        melde('')
        uebernimm(antwort.uebersicht)
        setExterne(externeAntwort.uebersicht)
        setAlteHeizkosten(alteHeizkostenAntwort.uebersicht)
      }
    }

    void laden().catch((fehler: unknown) => {
      if (!aktuell) return
      melde(
        fehler instanceof Error
          ? fehler.message
          : 'Die Betriebskostenabrechnungen konnten nicht berechnet werden.',
      )
    })
    return () => {
      aktuell = false
    }
  }, [abfrage, jahr, melde, uebernimm])

  async function speichern(bezug: Bearbeitung, betragCent: number): Promise<void> {
    if (
      await aendere(() =>
        sendeAnfrage<Betriebskostenantwort>(`/api/vorauszahlungen${jahrAbfrage(uebersicht)}`, 'PUT', {
          mietverhaeltnisId: bezug.abrechnung.mietverhaeltnis.id,
          art: bezug.art,
          betragCent,
        }),
      )
    ) {
      schliessen()
    }
  }

  async function entfernen(mietverhaeltnisId: number, art: Vorauszahlungsart): Promise<void> {
    if (
      await aendere(() =>
        sendeAnfrage<Betriebskostenantwort>(`/api/vorauszahlungen${jahrAbfrage(uebersicht)}`, 'DELETE', {
          mietverhaeltnisId,
          art,
        }),
      )
    ) {
      schliessen()
    }
  }

  async function speichernExterneBetraege(
    position: ExterneBearbeitung,
    quelle: string,
    betraege: ReadonlyMap<string, number | null>,
  ): Promise<void> {
    const gelungen = await aendere(async () => {
      const antwort = await sendeAnfrage<ExterneBetragsantwort>(
        `/api/externe-betraege${jahrAbfrage(uebersicht)}`,
        'PUT',
        {
          kostenartId: position.kostenartId,
          einheitId: position.einheit.id,
          quelle,
          betraege: position.nutzungen.map((nutzung) => ({
            ziel: nutzung.ziel,
            betragCent: betraege.get(nutzungSchluessel(nutzung.ziel)) ?? null,
          })),
        },
      )
      setExterne(antwort.uebersicht)
      return sendeAnfrage<Betriebskostenantwort>(`/api/betriebskosten${jahrAbfrage(uebersicht)}`)
    })
    if (gelungen) setExterneBearbeitung(null)
  }

  async function externeZuordnungEntfernen(position: ExterneBearbeitung): Promise<void> {
    const gelungen = await aendere(async () => {
      const antwort = await sendeAnfrage<ExterneBetragsantwort>(
        `/api/externe-betraege${jahrAbfrage(uebersicht)}`,
        'DELETE',
        { kostenartId: position.kostenartId, einheitId: position.einheit.id },
      )
      setExterne(antwort.uebersicht)
      return sendeAnfrage<Betriebskostenantwort>(`/api/betriebskosten${jahrAbfrage(uebersicht)}`)
    })
    if (gelungen) setExterneBearbeitung(null)
  }

  async function alteHeizkostenUebernehmen(
    einheitId: number,
    kostenartId: number,
    quelle: string,
  ): Promise<void> {
    const gelungen = await aendere(async () => {
      const antwort = await sendeAnfrage<ExterneBetragsantwort>(
        `/api/externe-betraege/uebernehmen-heizkosten${jahrAbfrage(uebersicht)}`,
        'POST',
        { einheitId, kostenartId, quelle },
      )
      setExterne(antwort.uebersicht)
      return sendeAnfrage<Betriebskostenantwort>(`/api/betriebskosten${jahrAbfrage(uebersicht)}`)
    })
    if (gelungen) {
      setUebernahme((vorher) => ({ ...vorher, [einheitId]: { kostenartId: '', quelle: '' } }))
    }
  }

  const kopf = (
    <Seitenkopf
      titel="Betriebskosten"
      erklaerung="Was ein Mieter für eine abgeschlossene Wirtschaftsperiode schuldet oder zurückbekommt. Allgemeine Kosten werden nach Tagen oder Verbrauch aufgeteilt; fertige externe Eurobeträge können je Nutzung übernommen werden."
    />
  )

  if (jahr !== '' && offenePeriode === Number(jahr)) {
    return <>{kopf}<p role="status">Die Betriebskostenabrechnung für {jahr} steht erst nach Abschluss dieser Wirtschaftsperiode zur Verfügung.</p></>
  }

  if (jahr !== '' && uebersicht?.jahr !== Number(jahr)) {
    return <>{kopf}<p role="status" className={hinweis === '' ? undefined : 'abweichung'}>{hinweis || 'Wird geladen …'}</p></>
  }

  if (uebersicht === null) {
    return (
      <>
        {kopf}
        <p role="status" className={hinweis === '' ? undefined : 'abweichung'}>
          {hinweis === '' ? 'Wird geladen …' : hinweis}
        </p>
      </>
    )
  }

  return (
    <>
      {kopf}

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode abgeschlossen. Eine Betriebskostenabrechnung entsteht erst
          danach — sonst beruhte sie auf vorläufigen Zahlen.
        </p>
      ) : (
        <>
          <div className="karte">
            <p className="nebenbei">
              Gerechnet aus Fassung {uebersicht.fassung} der Jahresabrechnung {uebersicht.jahr}.
              {uebersicht.offeneHeizkosten > 0 &&
                ` ${uebersicht.offeneHeizkosten} alte Heizkostenübernahmen sind noch unvollständig.`}
              {uebersicht.offeneVerbrauchsabrechnungen > 0 &&
                ` ${uebersicht.offeneVerbrauchsabrechnungen} Abrechnungen bleiben wegen fehlender oder abweichender Nutzungsmengen Entwürfe.`}
              {uebersicht.offeneExterneBetragsabrechnungen > 0 &&
                ` ${uebersicht.offeneExterneBetragsabrechnungen} Abrechnungen brauchen noch eine eindeutige externe Zuordnung oder passende Beträge.`}
              {' '}
              {geleisteteWerte(uebersicht.abrechnungen)} von{' '}
              {uebersicht.abrechnungen.length * 2} Vorauszahlungen sind als geleistete erfasst; für
              die übrigen gilt die vereinbarte aus dem Mietvertrag.
            </p>
          </div>

          <Ueberschneidungshinweis uebersicht={uebersicht} />

          {externe !== null && alteHeizkosten !== null && (
            <ExterneBetragsbereich
              positionen={externe.positionen}
              verwaiste={externe.verwaiste}
              alteHeizkosten={alteHeizkosten}
              uebernahme={uebernahme}
              uebernahmeAendern={(einheitId, werte) =>
                setUebernahme((vorher) => ({
                  ...vorher,
                  [einheitId]: { ...(vorher[einheitId] ?? { kostenartId: '', quelle: '' }), ...werte },
                }))
              }
              bearbeiten={setExterneBearbeitung}
              alteHeizkostenUebernehmen={alteHeizkostenUebernehmen}
              gesperrt={gesperrt}
            />
          )}

          <Verwaistenhinweis
            betraege={uebersicht.verwaisteVorauszahlungen}
            entfernen={(eintrag) => void entfernen(eintrag.mietverhaeltnisId, eintrag.art)}
          />

          {uebersicht.ausgabestaende.length > 0 && (
            <details>
              <summary>Gespeicherte Ausgabestände ({uebersicht.ausgabestaende.length})</summary>
              <ul>
                {uebersicht.ausgabestaende.map((stand) => (
                  <li key={`${stand.mietverhaeltnisId}-${stand.nummer}`}>
                    <strong>{stand.mieterName}</strong> — {stand.einheitBezeichnung} ·{' '}
                    {alsTag(stand.zeitraumVon)} bis {alsTag(stand.zeitraumBis)} ·{' '}
                    <a
                      href={`/api/dokumente/betriebskostenabrechnung/${stand.mietverhaeltnisId}?jahr=${stand.jahr}&ausgabestand=${stand.nummer}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      PDF · Ausgabestand {stand.nummer}
                    </a>
                    <span className="nebenbei">
                      Fassung {stand.fassung} · erstellt am {alsTag(stand.erstelltAm.slice(0, 10))}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {uebersicht.abrechnungen.map((abrechnung) => (
            <Abrechnungskarte
              key={abrechnung.mietverhaeltnis.id}
              abrechnung={abrechnung}
              dokumentGesperrt={uebersicht.ueberschneidungen.some((ueberschneidung) =>
                ueberschneidung.mietverhaeltnisIds.includes(abrechnung.mietverhaeltnis.id),
              )}
              erfassen={(art) => bearbeite({ abrechnung, art })}
            />
          ))}

          {uebersicht.abrechnungen.length === 0 && (
            <p role="status">
              In {uebersicht.jahr} war keine Einheit vermietet. Eine Betriebskostenabrechnung
              braucht ein Mietverhältnis — erfassen Sie im Bereich Mietverhältnisse eines.
            </p>
          )}
        </>
      )}

      {bearbeitung !== null && (
        <Dialog titel="Geleistete Vorauszahlung" hinweis={hinweis} schliessen={schliessen}>
          <Vorauszahlungsformular
            bearbeitung={bearbeitung}
            speichern={(betragCent) => speichern(bearbeitung, betragCent)}
            entfernen={() =>
              entfernen(bearbeitung.abrechnung.mietverhaeltnis.id, bearbeitung.art)
            }
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {externeBearbeitung !== null && (
        <Dialog
          titel={`Externe Beträge: ${externeBearbeitung.bezeichnung} · ${externeBearbeitung.einheit.bezeichnung}`}
          hinweis={hinweis}
          schliessen={() => {
            if (!gesperrt) setExterneBearbeitung(null)
          }}
        >
          <ExterneBetragsFormular
            key={`${externeBearbeitung.jahr}-${externeBearbeitung.kostenartId}-${externeBearbeitung.einheit.id}`}
            position={externeBearbeitung}
            speichern={(quelle, betraege) =>
              speichernExterneBetraege(externeBearbeitung, quelle, betraege)
            }
            entfernen={() => externeZuordnungEntfernen(externeBearbeitung)}
            abbrechen={() => setExterneBearbeitung(null)}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {bearbeitung === null && hinweis !== '' && (
        <p role="status" className="abweichung">
          {hinweis}
        </p>
      )}
    </>
  )
}

/** Wie viele der beiden Vorauszahlungen je Abrechnung erfasst sind. */
function geleisteteWerte(abrechnungen: readonly Betriebskostenabrechnung[]): number {
  return abrechnungen.filter((eintrag) => eintrag.betriebskostenvorauszahlung.herkunft === 'geleistet')
    .length +
    abrechnungen.filter((eintrag) => eintrag.heizkostenvorauszahlung.herkunft === 'geleistet').length
}

/** Die neue gemeinsame Erfassungs- und Korrekturstelle für externe Eurobeträge. */
function ExterneBetragsbereich(eigenschaften: {
  positionen: readonly ExterneBetragsposition[]
  verwaiste: readonly VerwaisteExterneBetragsposition[]
  alteHeizkosten: Heizkostenuebersicht
  uebernahme: Readonly<Record<number, { kostenartId: string; quelle: string }>>
  uebernahmeAendern: (
    einheitId: number,
    werte: Partial<{ kostenartId: string; quelle: string }>,
  ) => void
  bearbeiten: (position: ExterneBetragsposition) => void
  alteHeizkostenUebernehmen: (einheitId: number, kostenartId: number, quelle: string) => void
  gesperrt: boolean
}) {
  const gruppen = new Map<number, { einheit: ExterneBetragsposition['einheit']; positionen: ExterneBetragsposition[] }>()
  for (const position of eigenschaften.positionen) {
    const gruppe = gruppen.get(position.einheit.id) ?? { einheit: position.einheit, positionen: [] }
    gruppe.positionen.push(position)
    gruppen.set(position.einheit.id, gruppe)
  }
  const alteWerte = eigenschaften.alteHeizkosten.jeEinheit.filter((einheit) =>
    einheit.zeitraeume.some((zeitraum) => zeitraum.betragCent !== null),
  )
  const hatVerwaisteAltwerte = eigenschaften.alteHeizkosten.verwaisteBetraege.length > 0
  if (eigenschaften.positionen.length === 0 && alteWerte.length === 0 && !hatVerwaisteAltwerte) return null

  return (
    <section className="karte">
      <h2>Fertige externe Beträge</h2>
      <p>
        Verknüpfen Sie einen Betrag je Nutzung mit der allgemeinen Kostenposition derselben Einheit.
        Quelle, Nutzungszuordnung und Einheitsbetrag werden gemeinsam geprüft; der Betrag wird nur
        einmal in der Abrechnung verwendet. Er ersetzt dort die Tages- oder Verbrauchsverteilung;
        beide Wege werden nicht addiert.
      </p>

      {eigenschaften.positionen.length > 0 && (
        <details>
          <summary>
            Externe Eurobeträge je Nutzung ({eigenschaften.positionen.length} Kostenpositionen in {gruppen.size} Einheiten)
          </summary>
          <ul>
            {[...gruppen.values()].map((gruppe) => (
              <li key={gruppe.einheit.id}>
                <details>
                  <summary>{gruppe.einheit.bezeichnung}</summary>
                  <ul>
                    {gruppe.positionen.map((position) => (
                      <li key={position.kostenartId}>
                        <ExternePosition
                          position={position}
                          bearbeiten={() => eigenschaften.bearbeiten(position)}
                        />
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        </details>
      )}

      {(alteWerte.length > 0 || hatVerwaisteAltwerte) && (
        <details>
          <summary>Alte Heizkostenbeträge und ihre ursprünglichen Nutzungen ({alteWerte.length})</summary>
          <p className="nebenbei">
            Die alten Angaben bleiben erhalten. Bei einer passenden allgemeinen Kostenposition
            übernehmen Sie sie ausdrücklich dorthin; die neue Zuordnung ersetzt dann den separaten
            Altbetrag.
          </p>
          {alteWerte.map((zeile) => {
            const betraege = eigenschaften.positionen.filter(
              (position) => position.einheit.id === zeile.einheit.id,
            )
            const uebernommenePosition = betraege.find((position) => position.alteHeizkostenUebernommen)
            const auswahl = eigenschaften.uebernahme[zeile.einheit.id] ?? {
              kostenartId: '',
              quelle: '',
            }
            return (
              <div className="formularzeile" key={zeile.einheit.id}>
                <h3>{zeile.einheit.bezeichnung}</h3>
                <ul>
                  {zeile.zeitraeume.map((zeitraum) => (
                    <li key={nutzungSchluessel(zeitraum.ziel)}>
                      {zeitraum.mieter?.name ?? 'Eigentümernutzung'} · {alsTag(zeitraum.von)} bis{' '}
                      {alsTag(zeitraum.bis)} ·{' '}
                      {zeitraum.betragCent === null
                        ? 'Betrag fehlt'
                        : alsEuro(zeitraum.betragCent)}
                    </li>
                  ))}
                </ul>
                {uebernommenePosition !== undefined ? (
                  <p role="status">
                    Übernommen zu „{uebernommenePosition.bezeichnung}“ aus „
                    {uebernommenePosition.quelle ?? 'Quelle fehlt'}“.
                  </p>
                ) : betraege.length === 0 ? (
                  <p role="status" className="abweichung">
                    Für diese Einheit gibt es in der abgeschlossenen Fassung keine umlagefähige
                    allgemeine Kostenposition. Die alte Zuordnung bleibt offen; legen Sie erst die
                    passende Kostenposition fest.
                  </p>
                ) : (
                  <div className="knopfreihe">
                    <label className="mittel">
                      Allgemeine Kostenposition
                      <select
                        value={auswahl.kostenartId}
                        onChange={(ereignis) =>
                          eigenschaften.uebernahmeAendern(zeile.einheit.id, {
                            kostenartId: ereignis.target.value,
                          })
                        }
                        disabled={eigenschaften.gesperrt}
                      >
                        <option value="">Kostenart auswählen</option>
                        {betraege.map((position) => (
                          <option key={position.kostenartId} value={position.kostenartId}>
                            {position.bezeichnung} — {alsEuro(position.einheitsbetragCent)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Feld
                      beschriftung="Quelle oder externe Abrechnung"
                      wert={auswahl.quelle}
                      aendern={(quelle) =>
                        eigenschaften.uebernahmeAendern(zeile.einheit.id, { quelle })
                      }
                      platzhalter="z. B. Ablesedienst 2026"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        eigenschaften.alteHeizkostenUebernehmen(
                          zeile.einheit.id,
                          Number(auswahl.kostenartId),
                          auswahl.quelle,
                        )
                      }
                      disabled={
                        eigenschaften.gesperrt ||
                        auswahl.kostenartId === '' ||
                        auswahl.quelle.trim() === ''
                      }
                    >
                      Alte Beträge zuordnen
                    </button>
                  </div>
                )}
              </div>
            )
          })}
          {hatVerwaisteAltwerte && (
            <div className="formularzeile">
              <h3>Verwaiste alte Beträge</h3>
              <p className="abweichung" role="status">
                Diese Beträge passen zu keiner aktuellen Nutzung und bleiben ungeändert, bis die
                Zuordnung geklärt ist.
              </p>
              <ul>
                {eigenschaften.alteHeizkosten.verwaisteBetraege.map((betrag, stelle) => (
                  <li key={`${nutzungSchluessel(betrag.ziel)}-${stelle}`}>
                    {nutzungSchluessel(betrag.ziel)} · {alsEuro(betrag.betragCent)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </details>
      )}
      {eigenschaften.verwaiste.length > 0 && (
        <div role="status" className="abweichung">
          <p>
            Externe Zuordnungen passen nicht mehr zu einer allgemeinen Kostenposition. Quelle und
            gespeicherte Beträge bleiben erhalten und müssen geprüft werden.
          </p>
          <ul>
            {eigenschaften.verwaiste.map((position) => (
              <li key={`${position.kostenartId}-${position.einheitId}`}>
                Einheit {position.einheitId} · Kostenart {position.kostenartId} · Quelle:{' '}
                {position.quelle.trim() === '' ? 'fehlt' : position.quelle} ·{' '}
                {position.betraege
                  .map(
                    (betrag) =>
                      `${nutzungSchluessel(betrag.ziel)} ${betrag.betragCent === null ? 'ohne Betrag' : alsEuro(betrag.betragCent)}`,
                  )
                  .join('; ')}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function ExternePosition(eigenschaften: {
  position: ExterneBetragsposition
  bearbeiten: () => void
}) {
  const { position } = eigenschaften
  return (
    <div className="formularzeile">
      <strong>
        {position.bezeichnung} — {position.einheit.bezeichnung}
      </strong>
      <span className="nebenbei">
        Einheitsbetrag: {alsEuro(position.einheitsbetragCent)} · Quellensumme:{' '}
        {position.summeCent === null ? 'noch nicht erfasst' : alsEuro(position.summeCent)} ·{' '}
        {externeStatusText(position.status)}
      </span>
      {position.quelle !== null && <span className="nebenbei">Quelle: {position.quelle}</span>}
      <ul>
        {position.nutzungen.map((nutzung) => (
          <li key={nutzungSchluessel(nutzung.ziel)}>
            {nutzung.mieter?.name ?? 'Eigentümernutzung'} · {alsTag(nutzung.von)} bis{' '}
            {alsTag(nutzung.bis)} · {nutzung.tage} Tage ·{' '}
            {nutzung.betragCent === null ? 'Betrag fehlt' : alsEuro(nutzung.betragCent)}
          </li>
        ))}
      </ul>
      {position.widerspruechlicheBetraege.length > 0 && (
        <div className="abweichung" role="status">
          <strong>Gespeicherte Zielzuordnung passt nicht mehr:</strong>
          <ul>
            {position.widerspruechlicheBetraege.map((betrag, stelle) => (
              <li key={`${nutzungSchluessel(betrag.ziel)}-${stelle}`}>
                {nutzungSchluessel(betrag.ziel)} · Einheit {betrag.zugeordnetZuEinheitId} ·{' '}
                {betrag.betragCent === null ? 'Betrag fehlt' : alsEuro(betrag.betragCent)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className="leise" onClick={eigenschaften.bearbeiten}>
        {position.status === 'nicht-erfasst' ? 'Externe Beträge erfassen' : 'Externe Beträge korrigieren'}
      </button>
    </div>
  )
}

function externeStatusText(status: ExterneBetragsposition['status']): string {
  if (status === 'nicht-erfasst') return 'kein externer Verteilungsweg ausgewählt'
  if (status === 'vollstaendig') return 'Summe entspricht dem Einheitsbetrag'
  if (status === 'quelle-fehlt') return 'Quelle fehlt'
  if (status === 'betraege-fehlen') return 'Beträge je Nutzung fehlen'
  if (status === 'summe-weicht-ab') return 'Summe weicht vom Einheitsbetrag ab'
  if (status === 'nutzung-widerspruechlich') return 'Nutzungszuordnung ist widersprüchlich'
  return 'Summe ist zu groß'
}

function nutzungSchluessel(ziel: Nutzungsziel): string {
  return ziel.art === 'mietverhaeltnis'
    ? `mietverhaeltnis/${ziel.mietverhaeltnisId}`
    : `einheit/${ziel.einheitId}`
}

function positionsstatusText(position: Betriebskostenabrechnung['positionen'][number]): string {
  const externerStatus = position.externeBetragsstatus
  if (externerStatus === 'quelle-fehlt') return 'Quelle der externen Abrechnung fehlt.'
  if (externerStatus === 'summe-weicht-ab') return 'Beträge einschließlich Eigentümernutzung stimmen nicht mit dem Einheitsbetrag überein.'
  if (externerStatus === 'nutzung-widerspruechlich') return 'Beträge sind verwaist oder einer anderen Nutzung zugeordnet.'
  if (externerStatus === 'summe-zu-gross') return 'Summe ist zu groß für eine sichere Prüfung.'
  if (externerStatus !== undefined) return 'Für mindestens eine Nutzung fehlt ein externer Betrag.'

  const status = position.verbrauchsstatus
  if (status === 'summe-weicht-ab') return 'Nutzungssumme weicht vom Jahresverbrauch ab.'
  if (status === 'nutzung-widerspruechlich') return 'Menge ist verwaist oder einer anderen Nutzung zugeordnet.'
  if (status === 'summe-zu-gross') return 'Nutzungssumme ist zu groß für eine sichere Verteilung.'
  if (status === 'ohne-verteilbare-menge') return 'Keine positive Nutzungssumme zum Verteilen.'
  return 'Für mindestens eine Nutzung fehlt eine Verbrauchsmenge.'
}

/**
 * Die Abrechnung eines Mietverhältnisses.
 *
 * Je Position stehen Einheitsbetrag, Maßstab und Mieteranteil nebeneinander:
 * erst alle drei zusammen machen die Zeile nachvollziehbar. Nicht
 * verbrauchsabhängige Kosten folgen den Tagen; Verbrauchskosten den direkt
 * erfassten Mengen aller Nutzungen. Keine Position wird aus der Gesamtsumme
 * der Gemeinschaft neu berechnet. Es sind dieselben Spalten wie im Dokument.
 */
function Abrechnungskarte(eigenschaften: {
  abrechnung: Betriebskostenabrechnung
  dokumentGesperrt: boolean
  erfassen: (art: Vorauszahlungsart) => void
}) {
  const { abrechnung } = eigenschaften
  const { mietverhaeltnis, einheit } = abrechnung
  const { nutzungszeitraum } = mietverhaeltnis
  const massstab = alsZeitanteil(nutzungszeitraum.tage, abrechnung.periodentage)
  const hatEntwurf =
    abrechnung.positionen.some((position) => position.betragCent === null) ||
    abrechnung.klaerungsbedarf.length > 0 ||
    (abrechnung.alteHeizkostenAusgewiesen && abrechnung.heizkostenCent === null)

  return (
    <div className="karte">
      <table>
        <caption>
          {mietverhaeltnis.mieter.name} — {einheit.bezeichnung}
          <span className="nebenbei">
            {' '}
            {alsTag(nutzungszeitraum.von)} bis {alsTag(nutzungszeitraum.bis)} ({nutzungszeitraum.tage}{' '}
            Tage) · Vermieter: {einheit.eigentuemer.name}
          </span>
        </caption>
        <thead>
          <tr>
            <th scope="col">Position</th>
            <th scope="col" className="zahl">
              Einheitsbetrag
            </th>
            <th scope="col">Maßstab</th>
            <th scope="col" className="zahl">
              Mieteranteil
            </th>
          </tr>
        </thead>
        <tbody>
          {abrechnung.positionen.map((position) => (
            <tr key={position.bezeichnung}>
              <td>{position.bezeichnung}</td>
              <td className="zahl">{alsEuro(position.einheitsbetragCent)}</td>
              <td>
                {schluesselwort[position.schluessel]}
                {position.externeBetragsquelle !== undefined && (
                  <span className="nebenbei">
                    Quelle: {position.externeBetragsquelle} · externer Nutzungsbetrag:{' '}
                    {alsEuro(position.externerBetragCent ?? 0)}
                  </span>
                )}
                {position.verbrauch !== undefined && (
                  <span className="nebenbei">{alsVerbrauchsmasstab(position.verbrauch)}</span>
                )}
                {position.verbrauchsNutzung !== undefined && (
                  <span className="nebenbei">
                    Nutzung: {position.verbrauchsNutzung.menge} {position.verbrauchsNutzung.masseinheit} ·
                    {' '}Jahresmenge: {position.verbrauchsNutzung.jahresmenge}{' '}
                    {position.verbrauchsNutzung.masseinheit}
                  </span>
                )}
                {position.externeBetragsquelle === undefined && position.schluessel !== 'verbrauch' && (
                  <span className="nebenbei">{massstab}</span>
                )}
                {position.betragCent === null && (
                  <span className="nebenbei abweichung">
                    {positionsstatusText(position)}
                  </span>
                )}
              </td>
              <td className="zahl">
                {position.betragCent === null ? 'Entwurf' : alsEuro(position.betragCent)}
              </td>
            </tr>
          ))}
          {abrechnung.alteHeizkostenAusgewiesen && (
            <tr>
              <td>Übernommene alte Heizkosten</td>
              <td className="zahl nebenbei">nach alter Abrechnung</td>
              <td className="nebenbei">für den Nutzungszeitraum übernommen</td>
              <td className="zahl">
                {abrechnung.heizkostenCent === null ? (
                  <span className="abweichung">nicht erfasst</span>
                ) : (
                  alsEuro(abrechnung.heizkostenCent)
                )}
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Kosten insgesamt</td>
            <td className="zahl">
              {hatEntwurf ? 'Entwurf' : alsEuro(abrechnung.kostenCent)}
            </td>
          </tr>
          <Vorauszahlungszeile
            was="Betriebskosten"
            angabe={abrechnung.betriebskostenvorauszahlung}
            erfassen={() => eigenschaften.erfassen('betriebskosten')}
          />
          <Vorauszahlungszeile
            was="Heizkosten"
            angabe={abrechnung.heizkostenvorauszahlung}
            erfassen={() => eigenschaften.erfassen('heizkosten')}
          />
          <tr>
            <td colSpan={3}>Vorauszahlungen zusammen</td>
            <td className="zahl">{alsEuro(abrechnung.vorauszahlungenCent)}</td>
          </tr>
          <tr>
            <td colSpan={3}>Saldo</td>
            <td
              className={`zahl ${hatEntwurf ? '' : betragsklasse(abrechnung.saldoCent)}`}
            >
              {hatEntwurf ? 'Entwurf' : alsAbrechnungsspitze(abrechnung.saldoCent)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/*
        Das Dokument entsteht nur vollständig: ohne Heizkostenbetrag oder
        Verbrauchsanteil verschwiege sein Saldo Aufwand. Der Knopf steht deshalb
        gar nicht erst da — mit der Auskunft, was fehlt, statt einer Fehlermeldung.
      */}
      {abrechnung.klaerungsbedarf.length > 0 ? (
        <p role="status" className="abweichung">
          {abrechnung.klaerungsbedarf.join(' ')}
        </p>
      ) : abrechnung.positionen.some((position) => position.betragCent === null) ? (
        <p role="status" className="abweichung">
          Das Dokument bleibt ein Entwurf, bis Verbrauchsmengen oder externe Beträge stimmen.
          Korrigieren Sie sie oben im Bereich „Fertige externe Beträge“ oder unter „Mieter &amp; Zeiträume“.
        </p>
      ) : abrechnung.alteHeizkostenAusgewiesen && abrechnung.heizkostenCent === null ? (
        <p role="status" className="abweichung">
          Das Dokument bleibt ein Entwurf, bis die alte externe Abrechnung vollständig übernommen
          oder die offene Zuordnung geklärt ist.
        </p>
      ) : eigenschaften.dokumentGesperrt ? (
        <p className="nebenbei abweichung">
          Wegen einer überschneidenden Nutzung ist kein endgültiges Dokument möglich. Korrigieren Sie
          den Zeitraum im Bereich „Mieter &amp; Zeiträume“.
        </p>
      ) : (
        <p>
          <a
            className="knopf"
            href={`/api/dokumente/betriebskostenabrechnung/${mietverhaeltnis.id}?jahr=${abrechnung.jahr}`}
            target="_blank"
            rel="noreferrer"
          >
            PDF öffnen
          </a>
        </p>
      )}
    </div>
  )
}

/**
 * Eine Vorauszahlungszeile — und die Auskunft, welche der beiden Zahlen sie
 * ausweist.
 *
 * Am Bildschirm steht dieselbe Angabe wie auf dem Blatt: die vereinbarte trägt
 * die Rechnung mit, aus der sie folgt, die geleistete nennt sich als solche.
 * Wer hier eine Zahl liest, soll wissen, ob sie eine Tatsachenbehauptung über
 * Zahlungen ist.
 */
function Vorauszahlungszeile(eigenschaften: {
  was: string
  angabe: Vorauszahlungsangabe
  erfassen: () => void
}) {
  const { angabe } = eigenschaften

  return (
    <tr>
      <td colSpan={2}>
        {angabe.herkunft === 'geleistet'
          ? `Geleistete Vorauszahlungen auf die ${eigenschaften.was}`
          : `Vereinbarte Vorauszahlungen auf die ${eigenschaften.was}`}
        <span className="nebenbei">
          {angabe.herkunft === 'geleistet'
            ? 'Erfasst — sie schlägt die vereinbarte.'
            : angabe.monate === null
              ? `${alsEuro(angabe.monatlichCent)} monatlich, zeitanteilig`
              : `${angabe.monate} × ${alsEuro(angabe.monatlichCent)}`}
        </span>
      </td>
      <td>
        <button type="button" className="leise" onClick={eigenschaften.erfassen}>
          {angabe.herkunft === 'geleistet' ? 'Ändern' : 'Geleistete erfassen'}
        </button>
      </td>
      <td className="zahl">{alsEuro(angabe.betragCent)}</td>
    </tr>
  )
}

/**
 * Der eine Betrag, den ein Mieter tatsächlich gezahlt hat.
 *
 * Das Entfernen steht daneben und ist nicht dasselbe wie eine Null: null Euro
 * heißt „es kam nichts an", ein entfernter Wert heißt „es gilt die vereinbarte".
 *
 * Ein Fehlbetrag wird hier nicht ausgerechnet und auf dem Blatt nicht
 * ausgewiesen: er wirkt auf den Saldo, und eine im Abrechnungsschreiben
 * versteckte Forderung machte die Abrechnung angreifbar. Der Vermieter mahnt
 * getrennt.
 */
function Vorauszahlungsformular(eigenschaften: {
  bearbeitung: Bearbeitung
  speichern: (betragCent: number) => Promise<void>
  entfernen: () => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { abrechnung, art } = eigenschaften.bearbeitung
  const angabe =
    art === 'betriebskosten'
      ? abrechnung.betriebskostenvorauszahlung
      : abrechnung.heizkostenvorauszahlung
  // Leer, solange nichts erfasst ist — und nicht mit der abgeleiteten Zahl
  // vorbelegt. Ein Griff auf „Speichern" machte aus dem, was geschuldet war,
  // sonst die Behauptung, es sei angekommen: genau die Behauptung, die dieses
  // Feld aus der Welt schaffen soll.
  const [betrag, setBetrag] = useState<number | null>(
    angabe.herkunft === 'geleistet' ? angabe.betragCent : null,
  )

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (betrag === null) return
          void eigenschaften.speichern(betrag)
        }}
      >
        <fieldset className="blank">
          <p className="nebenbei">
            {abrechnung.mietverhaeltnis.mieter.name} — {abrechnung.einheit.bezeichnung},{' '}
            {art === 'betriebskosten' ? 'Betriebskosten' : 'Heizkosten'} {abrechnung.jahr}.
            {angabe.herkunft === 'vereinbart' &&
              ` Vereinbart sind ${alsEuro(angabe.monatlichCent)} monatlich.`}
          </p>
          <Zahlenfeld
            beschriftung="Tatsächlich geleistet in €"
            wert={betrag}
            aendern={setBetrag}
            nachkommastellen={2}
            breite="mittel"
          />
          <p className="nebenbei">
            Die Jahressumme und keine einzelne Zahlung — ein Zahlungsjournal führt dieses Programm
            nicht. Null Euro ist eine Angabe: „hat nichts gezahlt". Wer nichts erfasst, bei dem gilt
            die vereinbarte Vorauszahlung aus dem Mietvertrag.
          </p>
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={betrag === null || eigenschaften.gesperrt}
          >
            {eigenschaften.gesperrt ? 'Speichert …' : 'Speichern'}
          </button>
          {angabe.herkunft === 'geleistet' && (
            <button
              type="button"
              onClick={() => void eigenschaften.entfernen()}
              disabled={eigenschaften.gesperrt}
            >
              Entfernen
            </button>
          )}
          <button type="button" onClick={eigenschaften.abbrechen} disabled={eigenschaften.gesperrt}>
            Abbrechen
          </button>
        </div>
      </form>
      {eigenschaften.gesperrt && <Ladezeichen />}
    </div>
  )
}

/**
 * Erfasste Werte, deren Mietverhältnis es in der Periode nicht mehr gibt.
 *
 * Wie der Verwaistenhinweis der Heizkosten: eine nachträglich verschobene
 * Mietzeit lässt einen erfassten Betrag ohne Abrechnung zurück, und in keiner
 * Summe zu stehen ist genau das, was an ihm gefährlich ist.
 */
function Verwaistenhinweis(eigenschaften: {
  betraege: readonly VerwaisteVorauszahlung[]
  entfernen: (eintrag: VerwaisteVorauszahlung) => void
}) {
  if (eigenschaften.betraege.length === 0) return null

  return (
    <div className="karte">
      <p className="abweichung" role="status">
        Für diese erfassten Vorauszahlungen gibt es in der Periode kein Mietverhältnis mehr — es
        wurde nachträglich verschoben. Sie gehen in keine Abrechnung ein.
      </p>
      <ul>
        {eigenschaften.betraege.map((eintrag) => (
          <li key={`${eintrag.mietverhaeltnisId}-${eintrag.art}`}>
            Mietverhältnis {eintrag.mietverhaeltnisId},{' '}
            {eintrag.art === 'betriebskosten' ? 'Betriebskosten' : 'Heizkosten'}:{' '}
            {alsEuro(eintrag.betragCent)}{' '}
            <button
              type="button"
              className="leise"
              onClick={() => eigenschaften.entfernen(eintrag)}
            >
              Entfernen
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}


/** Zeigt Überschneidungen der gewählten Periode und hält die betroffenen PDFs zurück. */
function Ueberschneidungshinweis(eigenschaften: { uebersicht: Betriebskostenuebersicht }) {
  const { ueberschneidungen, abrechnungen } = eigenschaften.uebersicht
  if (ueberschneidungen.length === 0) return null

  const mietername = (id: number): string =>
    abrechnungen.find((eintrag) => eintrag.mietverhaeltnis.id === id)?.mietverhaeltnis.mieter.name ??
    `Mietverhältnis ${id}`

  return (
    <div className="karte">
      <p className="abweichung" role="status">
        In dieser Periode überschneiden sich Mietzeiträume. Die Entwürfe bleiben sichtbar, endgültige
        Betriebskostenabrechnungen sind bis zur Korrektur gesperrt.
      </p>
      <ul>
        {ueberschneidungen.map((ueberschneidung) => (
          <li key={ueberschneidung.mietverhaeltnisIds.join('-')}>
            {mietername(ueberschneidung.mietverhaeltnisIds[0])} und{' '}
            {mietername(ueberschneidung.mietverhaeltnisIds[1])}: ab {alsTag(ueberschneidung.von)}
            {ueberschneidung.bis === null ? ' (offen)' : ` bis ${alsTag(ueberschneidung.bis)}`}
          </li>
        ))}
      </ul>
    </div>
  )
}
