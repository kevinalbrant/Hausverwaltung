import { useEffect, useState } from 'react'

import type {
  Personenzahl,
  Schluesseltyp,
  Verteilungsposten,
  Verteilungsuebersicht,
} from '../gemeinschaft/anwendung.ts'
// Die Aufzählung der Schlüssel ist Fachsprache und keine Anzeige — sie kommt
// deshalb aus den Begriffen, die an nichts hängen und sich mitbauen lassen,
// und nicht aus der Anwendung, die die Datenbank mitbrächte.
import { schluesseltypen } from '../gemeinschaft/begriffe.ts'
import type { Personenzahlvorschlag } from '../vermietung/anwendung.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import {
  alsEuro,
  alsSchluesselwort,
  alsTag,
  postenschluessel,
  schluesselwort,
  summe,
} from './anzeige.ts'
import {
  jahrAbfrage,
  sendeAnfrage,
  type Personenzahlvorschlagsantwort,
  type Verteilungsantwort,
} from './api.ts'
import { Dialog } from './Dialog.tsx'
import { EurobetraegeFormular } from './EurobetraegeFormular.tsx'
import { useFormular } from './formular.ts'
import { GewichteFormular } from './GewichteFormular.tsx'
import { PeriodeFormular } from './PeriodeFormular.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

type Bearbeitung =
  | { readonly art: 'periode' }
  | { readonly art: 'personenzahlen' }
  | { readonly art: 'festeAnteile'; readonly posten: Verteilungsposten }
  | { readonly art: 'festeEurobetraege'; readonly posten: Verteilungsposten }

export function VerteilungSeite() {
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
  } = useFormular<Verteilungsantwort, Bearbeitung>()
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')
  /**
   * Was die Mietverhältnisse an Personenzahl nahelegen — aus der Vermietung und
   * neben der Verteilung, nicht in ihr: die Verteilung gehört der Gemeinschaft,
   * und die kennt keine Mietverhältnisse (ADR-0002). Diese Seite ruft beide
   * Anwendungsschnittstellen an und ist damit die Brücke (ADR-0012).
   */
  const [vorschlaege, setVorschlaege] = useState<readonly Personenzahlvorschlag[]>([])

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Verteilungsantwort>(`/api/verteilung${abfrage}`)
      .then((antwort) => uebernimm(antwort.uebersicht))
      .catch(() => melde('Die Verteilung konnte nicht geladen werden.'))
  }, [abfrage, melde, uebernimm])

  useEffect(() => {
    // Bleibt der Vorschlag aus, fehlt eine Hilfe und keine Zahl: die Seite
    // meldet dafür nichts, sondern zeigt die Spalte leer.
    void sendeAnfrage<Personenzahlvorschlagsantwort>(`/api/personenzahlvorschlaege${abfrage}`)
      .then((antwort) => setVorschlaege(antwort.vorschlaege))
      .catch(() => setVorschlaege([]))
  }, [abfrage])

  async function periodeAnlegen(neuesJahr: number): Promise<void> {
    if (await aendere(() => sendeAnfrage('/api/verteilung', 'POST', { jahr: neuesJahr }))) {
      setJahr(String(neuesJahr))
      schliessen()
    }
  }

  /**
   * Der Umlageschlüssel wird je Kostenart und Periode festgelegt. Ein Posten
   * ohne Kostenart — die Zuführung zur Erhaltungsrücklage — hat deshalb keinen
   * zu wählenden Schlüssel und kommt hier nicht an: die Tabelle bietet ihm
   * gar keine Auswahl an.
   */
  function schluesselWaehlen(kostenartId: number, typ: Schluesseltyp): void {
    void aendere(() =>
      sendeAnfrage(`/api/verteilung/${kostenartId}${jahrAbfrage(uebersicht)}`, 'PUT', { typ }),
    )
  }

  async function festeAnteileSpeichern(
    posten: Verteilungsposten,
    gewichte: ReadonlyMap<number, number>,
  ): Promise<void> {
    if (posten.kostenart === null) return
    const kostenartId = posten.kostenart.id

    const gelungen = await aendere(() =>
      sendeAnfrage(`/api/verteilung/${kostenartId}${jahrAbfrage(uebersicht)}`, 'PUT', {
        typ: 'festeAnteile',
        festeAnteile: [...gewichte].map(([einheitId, gewicht]) => ({ einheitId, gewicht })),
      }),
    )
    if (gelungen) schliessen()
  }

  async function festeEurobetraegeSpeichern(
    posten: Verteilungsposten,
    betraege: ReadonlyMap<number, number | null>,
  ): Promise<void> {
    if (posten.kostenart === null) return
    const kostenartId = posten.kostenart.id
    const gelungen = await aendere(() =>
      sendeAnfrage(`/api/verteilung/${kostenartId}${jahrAbfrage(uebersicht)}`, 'PUT', {
        typ: 'festeEurobetraege',
        festeEurobetraege: [...betraege].map(([einheitId, betragCent]) => ({
          einheitId,
          betragCent,
        })),
      }),
    )
    if (gelungen) schliessen()
  }

  async function personenzahlenSpeichern(anzahlen: ReadonlyMap<number, number>): Promise<void> {
    const gelungen = await festlegen(anzahlen)
    if (gelungen) schliessen()
  }

  /**
   * Das Festlegen selbst — ein gewöhnlicher Befehl der Gemeinschaft. Die
   * Übernahme eines Vorschlags benutzt genau ihn und wird deshalb in einer
   * abgeschlossenen Periode genauso abgewiesen wie jede andere Änderung.
   */
  function festlegen(anzahlen: ReadonlyMap<number, number>): Promise<boolean> {
    const koerper: readonly Personenzahl[] = [...anzahlen].map(([einheitId, anzahl]) => ({
      einheitId,
      anzahl,
    }))
    return aendere(() => sendeAnfrage(`/api/personenzahlen${jahrAbfrage(uebersicht)}`, 'PUT', koerper))
  }

  const kopf = (
    <Seitenkopf
      titel="Verteilung"
      erklaerung="Wonach die Kosten einer Wirtschaftsperiode auf die Einheiten verteilt werden — und was danach auf jede entfällt."
    />
  )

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

  const personenzahlen = new Map(
    uebersicht.personenzahlen.map((eintrag) => [eintrag.einheitId, eintrag.anzahl]),
  )

  return (
    <>
      {kopf}

      <Periodenauswahl
        jahr={uebersicht.jahr}
        jahre={uebersicht.jahre}
        gewaehlt={jahr}
        waehlen={setJahr}
      >
        <button type="button" onClick={() => bearbeite({ art: 'periode' })}>
          Wirtschaftsperiode anlegen
        </button>
      </Periodenauswahl>

      {bearbeitung === null && hinweis !== '' && (
        <p role="status" className="abweichung">
          {hinweis}
        </p>
      )}

      {!uebersicht.vollstaendigkeit.vollstaendig && (
        <p role="status" className="abweichung">
          {vollstaendigkeitsmeldung(uebersicht.vollstaendigkeit)}
        </p>
      )}

      {uebersicht.abgeschlossen && (
        <p className="nebenbei">
          Die Wirtschaftsperiode {uebersicht.jahr} ist abgeschlossen — Umlageschlüssel, Anteile und
          Personenzahlen sind eingefroren. Wer sie ändern will, öffnet die Periode zuerst.
        </p>
      )}

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Eine Periode ist ein Kalenderjahr und bestimmt,
          welche Rechnungen in die Verteilung eingehen.
        </p>
      ) : (
        <>
          <Umlageschluessel
            uebersicht={uebersicht}
            waehlen={schluesselWaehlen}
            anteileAendern={(posten) => bearbeite({ art: 'festeAnteile', posten })}
            eurobetraegeAendern={(posten) => bearbeite({ art: 'festeEurobetraege', posten })}
          />
          <Anteile uebersicht={uebersicht} />
          <Personenzahlen
            uebersicht={uebersicht}
            personenzahlen={personenzahlen}
            vorschlaege={vorschlaege}
            aendern={() => bearbeite({ art: 'personenzahlen' })}
            uebernehmen={(einheitId, anzahl) =>
              void festlegen(new Map(personenzahlen).set(einheitId, anzahl))
            }
          />
        </>
      )}

      {bearbeitung !== null && (
        <Dialog titel={fenstertitel(bearbeitung)} hinweis={hinweis} schliessen={schliessen}>
          {bearbeitung.art === 'periode' && (
            <PeriodeFormular
              vorschlag={naechstesJahr(uebersicht)}
              speichern={periodeAnlegen}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'personenzahlen' && (
            <GewichteFormular
              einheiten={uebersicht.einheiten}
              werte={personenzahlen}
              beschriftung="Personen"
              speichern={personenzahlenSpeichern}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'festeAnteile' && (
            <GewichteFormular
              einheiten={uebersicht.einheiten}
              werte={
                new Map(
                  bearbeitung.posten.anteile.map((anteil) => [
                    anteil.einheitId,
                    anteil.gewicht ?? 0,
                  ]),
                )
              }
              beschriftung="Anteil"
              speichern={(gewichte) => festeAnteileSpeichern(bearbeitung.posten, gewichte)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'festeEurobetraege' && (
            <EurobetraegeFormular
              einheiten={uebersicht.einheiten}
              werte={new Map(
                bearbeitung.posten.anteile.map((anteil) => [
                  anteil.einheitId,
                  anteil.betragErfasst ? anteil.betragCent : null,
                ]),
              )}
              speichern={(betraege) => festeEurobetraegeSpeichern(bearbeitung.posten, betraege)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
        </Dialog>
      )}

    </>
  )
}

/**
 * Je Kostenart der Schlüssel und was in der Periode auf sie gebucht wurde.
 *
 * Der Schlüssel ist hier zu wählen und nicht in einem eigenen Fenster: er
 * gehört neben den Betrag, den er verteilt, und die Wahl ist ein Griff.
 */
function Umlageschluessel(eigenschaften: {
  uebersicht: Verteilungsuebersicht
  waehlen: (kostenartId: number, typ: Schluesseltyp) => void
  anteileAendern: (posten: Verteilungsposten) => void
  eurobetraegeAendern: (posten: Verteilungsposten) => void
}) {
  const { uebersicht } = eigenschaften

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Posten</th>
            <th scope="col">Umlageschlüssel</th>
            <th scope="col" className="zahl">
              Betrag {uebersicht.jahr}
            </th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Einzelwerte</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {uebersicht.posten.map((posten) => {
            const { kostenart } = posten

            return (
            <tr key={postenschluessel(posten)}>
              <td>{posten.bezeichnung}</td>
              <td>
                {kostenart === null ? (
                  // Ohne Kostenart kein wählbarer Schlüssel: der Umlageschlüssel
                  // wird je Kostenart und Periode festgelegt. Der Schlüssel steht
                  // trotzdem da — sonst bliebe unklar, wonach dieser Posten
                  // verteilt wurde.
                  <>
                    {alsSchluesselwort(posten.schluessel)}
                    <span className="nebenbei">
                      Aus den Umbuchungen auf das Rücklagenkonto — nicht änderbar.
                    </span>
                  </>
                ) : (
                  <select
                    aria-label={`Umlageschlüssel für ${posten.bezeichnung}`}
                    value={posten.schluessel ?? ''}
                    disabled={uebersicht.abgeschlossen}
                    onChange={(ereignis) => {
                      if (ereignis.target.value !== '') {
                        eigenschaften.waehlen(kostenart.id, ereignis.target.value as Schluesseltyp)
                      }
                    }}
                  >
                    <option value="">Schlüssel auswählen …</option>
                    {schluesseltypen.map((typ) => (
                      <option key={typ} value={typ}>
                        {schluesselwort[typ]}
                      </option>
                    ))}
                  </select>
                )}
                {posten.schluessel === null && (
                  <span className="nebenbei">Bitte bewusst einen Schlüssel auswählen.</span>
                )}
                {posten.schluessel === 'festeEurobetraege' && (
                  <span className="nebenbei">
                    {alsEuro(Math.abs(posten.zugeordnetCent))} zugeordnet
                    {posten.offenCent !== 0 && (
                      <>
                        , {alsEuro(Math.abs(posten.offenCent))}{' '}
                        {Math.sign(posten.offenCent) === Math.sign(posten.betragCent)
                          ? 'noch offen'
                          : 'überverteilt'}
                      </>
                    )}
                  </span>
                )}
                {!posten.verteilbar && posten.schluessel !== null && posten.schluessel !== 'festeEurobetraege' && (
                  <span className="nebenbei">
                    {posten.schluessel === 'personenzahl'
                      ? 'Noch keine Personenzahl erfasst — der Betrag bleibt unverteilt.'
                      : 'Noch kein Anteil größer als null — der Betrag bleibt unverteilt.'}
                  </span>
                )}
              </td>
              <td className="zahl">{alsEuro(posten.betragCent)}</td>
              <td>
                {posten.schluessel === 'festeAnteile' && (
                  <button
                    type="button"
                    className="leise"
                    disabled={uebersicht.abgeschlossen}
                    onClick={() => eigenschaften.anteileAendern(posten)}
                  >
                    Anteile
                  </button>
                )}
                {posten.schluessel === 'festeEurobetraege' && (
                  <button
                    type="button"
                    className="leise"
                    disabled={uebersicht.abgeschlossen}
                    onClick={() => eigenschaften.eurobetraegeAendern(posten)}
                  >
                    Eurobeträge
                  </button>
                )}
              </td>
            </tr>
            )
          })}
          {uebersicht.posten.length === 0 && (
            <tr>
              <td colSpan={4} className="leer">
                Noch keine Kostenart erfasst.
              </td>
            </tr>
          )}
        </tbody>
        {uebersicht.posten.length > 0 && (
          <tfoot>
            <tr>
              {/*
                Was gebucht ist — nicht, was verteilt wurde. Bleibt ein Posten
                unverteilt, weicht diese Summe von der Fußzeile der Anteile ab,
                und genau diese Abweichung ist die Nachricht.
              */}
              <td colSpan={2}>Summe der umlagerelevanten Kosten</td>
              <td className="zahl">{alsEuro(uebersicht.summeCent)}</td>
              <td />
            </tr>
            {uebersicht.verteiltCent !== uebersicht.summeCent && (
              <tr>
                <td colSpan={2}>davon auf die Einheiten verteilt</td>
                <td className="zahl">{alsEuro(uebersicht.verteiltCent)}</td>
                <td />
              </tr>
            )}
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Was auf jede Einheit entfällt — je Kostenart eine Spalte, je Einheit eine
 * Zeile. Die Fußzeile zählt die Spalten zusammen: dort ist zu sehen, dass die
 * Verteilung auf den Cent aufgeht.
 */
function Anteile(eigenschaften: { uebersicht: Verteilungsuebersicht }) {
  const { einheiten, posten } = eigenschaften.uebersicht

  if (einheiten.length === 0 || posten.length === 0) return null

  // Die Zelle trägt den Schlüssel ihres Postens und nicht ihre Stelle: die
  // Spalten kommen und gehen mit den Kostenarten, und ein Zählindex hefte den
  // Betrag der einen an die Spalte der anderen.
  const jeEinheit = einheiten.map((einheit, stelle) => ({
    einheit,
    zellen: posten.map((eintrag) => ({
      schluessel: postenschluessel(eintrag),
      betragCent: eintrag.anteile[stelle]?.betragCent ?? 0,
      betragErfasst: eintrag.anteile[stelle]?.betragErfasst ?? false,
    })),
  }))

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            {posten.map((eintrag) => (
              <th key={postenschluessel(eintrag)} scope="col" className="zahl">
                {eintrag.bezeichnung}
              </th>
            ))}
            <th scope="col" className="zahl">
              Summe
            </th>
          </tr>
        </thead>
        <tbody>
          {jeEinheit.map(({ einheit, zellen }) => (
            <tr key={einheit.id}>
              <td>{einheit.bezeichnung}</td>
              {zellen.map((zelle) => (
                <td key={zelle.schluessel} className="zahl">
                  {zelle.betragErfasst ? alsEuro(zelle.betragCent) : '—'}
                </td>
              ))}
              <td className="zahl">
                {alsEuro(summe(zellen.map((zelle) => zelle.betragCent)))}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Summe</td>
            {posten.map((eintrag) => (
              <td key={postenschluessel(eintrag)} className="zahl">
                {alsEuro(
                  summe(
                    eintrag.anteile
                      .filter((anteil) => anteil.betragErfasst)
                      .map((anteil) => anteil.betragCent),
                  ),
                )}
              </td>
            ))}
            <td className="zahl">
              {alsEuro(
                summe(jeEinheit.map(({ zellen }) => summe(zellen.map((zelle) => zelle.betragCent)))),
              )}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/**
 * Die Personenzahlen der Periode. Sie stehen unter der Verteilung, weil sie nur
 * einen der fünf Schlüssel betreffen — aber sie stehen sichtbar da, denn ohne
 * sie verteilt dieser Schlüssel nichts.
 */
function Personenzahlen(eigenschaften: {
  uebersicht: Verteilungsuebersicht
  personenzahlen: ReadonlyMap<number, number>
  vorschlaege: readonly Personenzahlvorschlag[]
  aendern: () => void
  uebernehmen: (einheitId: number, anzahl: number) => void
}) {
  const { einheiten } = eigenschaften.uebersicht
  if (einheiten.length === 0) return null

  const vorschlagZu = new Map(
    eigenschaften.vorschlaege.map((vorschlag) => [vorschlag.einheitId, vorschlag]),
  )

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            <th scope="col" className="zahl">
              Personen {eigenschaften.uebersicht.jahr}
            </th>
            <th scope="col">Aus den Mietverhältnissen</th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Übernehmen</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {einheiten.map((einheit) => {
            const hinterlegt = eigenschaften.personenzahlen.get(einheit.id)
            const vorschlag = vorschlagZu.get(einheit.id)
            const abweichend = vorschlag?.anzahl != null && vorschlag.anzahl !== hinterlegt

            return (
              <tr key={einheit.id}>
                <td>{einheit.bezeichnung}</td>
                <td className={abweichend ? 'zahl abweichung' : 'zahl'}>{hinterlegt ?? '—'}</td>
                <td>
                  <Vorschlagszelle vorschlag={vorschlag} />
                  {abweichend && (
                    <span className="nebenbei">
                      Weicht von der hinterlegten Zahl ab. Was gilt, entscheiden Sie — die
                      Software berichtigt es nicht von selbst.
                    </span>
                  )}
                </td>
                <td>
                  {vorschlag?.anzahl != null && abweichend && (
                    <button
                      type="button"
                      className="leise"
                      disabled={eigenschaften.uebersicht.abgeschlossen}
                      onClick={() => eigenschaften.uebernehmen(einheit.id, vorschlag.anzahl ?? 0)}
                    >
                      Übernehmen
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>
              <button
                type="button"
                className="leise"
                disabled={eigenschaften.uebersicht.abgeschlossen}
                onClick={eigenschaften.aendern}
              >
                Personenzahlen erfassen
              </button>
            </td>
            <td colSpan={3} className="nebenbei">
              Die Personenzahl der Gemeinschaft ist eine eigene Angabe und nicht die des
              Mietverhältnisses. Übernommen wird sie durch Sie und nie von selbst.
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/**
 * Was die Vermietung zu einer Einheit sagt.
 *
 * Bei mehreren Mietverhältnissen nennt sie die Zeiträume mit ihren Zahlen und
 * schlägt nichts vor: welche fürs Jahr gilt, kann von einem Beschluss abhängen,
 * den diese Software ausdrücklich nicht kennt (ADR-0012). Wo gar keines
 * besteht, steht ein Strich — die selbstgenutzte Einheit ist kein Fehler.
 */
function Vorschlagszelle(eigenschaften: { vorschlag: Personenzahlvorschlag | undefined }) {
  const { vorschlag } = eigenschaften
  if (vorschlag === undefined || vorschlag.zeitraeume.length === 0) {
    return <span className="nebenbei">nicht vermietet</span>
  }
  if (vorschlag.anzahl !== null) return <>{vorschlag.anzahl}</>

  return (
    <>
      <span className="nebenbei">
        Mehrere Mietverhältnisse — kein Vorschlag. Welche Zahl fürs Jahr gilt, entscheiden Sie.
      </span>
      <ul>
        {vorschlag.zeitraeume.map((zeitraum) => (
          <li key={zeitraum.von}>
            {alsTag(zeitraum.von)} bis {alsTag(zeitraum.bis)} ({zeitraum.tage} Tage):{' '}
            {zeitraum.personenzahl}
          </li>
        ))}
      </ul>
    </>
  )
}

function fenstertitel(bearbeitung: Bearbeitung): string {
  if (bearbeitung.art === 'periode') return 'Neue Wirtschaftsperiode'
  if (bearbeitung.art === 'personenzahlen') return 'Personenzahlen erfassen'
  return bearbeitung.art === 'festeAnteile'
    ? `Relative Anteile: ${bearbeitung.posten.bezeichnung}`
    : `Feste Eurobeträge: ${bearbeitung.posten.bezeichnung}`
}

/** Ein Vorschlag, der meistens stimmt: das Jahr nach der jüngsten Periode. */
function naechstesJahr(uebersicht: Verteilungsuebersicht): number {
  const juengste = uebersicht.jahre[0]
  return juengste === undefined ? new Date().getFullYear() : juengste + 1
}
