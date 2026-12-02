import { useEffect, useState } from 'react'

import type {
  PersonenzahlAenderung,
  PersonenzahlGewicht,
  Schluesseltyp,
  Verteilungsposten,
  Verteilungsuebersicht,
} from '../gemeinschaft/anwendung.ts'
// Die Aufzählung der Schlüssel ist Fachsprache und keine Anzeige — sie kommt
// deshalb aus den Begriffen, die an nichts hängen und sich mitbauen lassen,
// und nicht aus der Anwendung, die die Datenbank mitbrächte.
import { istZufuehrungZurErhaltungsruecklage, schluesseltypen } from '../gemeinschaft/begriffe.ts'
import type { Personenzahlvorschlag } from '../vermietung/anwendung.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import {
  alsEuro,
  alsVerbrauchsmenge,
  alsTag,
  postenschluessel,
  schluesselwort,
  summe,
  unverteiltNachSchluessel,
} from './anzeige.ts'
import {
  jahrAbfrage,
  sendeAnfrage,
  type Personenzahlvorschlagsantwort,
  type Verteilungsantwort,
} from './api.ts'
import { Dialog } from './Dialog.tsx'
import { EurobetraegeFormular } from './EurobetraegeFormular.tsx'
import { PersonenzahlFormular } from './PersonenzahlFormular.tsx'
import { JahresbetragErhaltungsruecklageFormular } from './JahresbetragErhaltungsruecklageFormular.tsx'
import { useFormular } from './formular.ts'
import { GewichteFormular } from './GewichteFormular.tsx'
import { Verbrauchsformular } from './Verbrauchsformular.tsx'
import { PeriodeFormular } from './PeriodeFormular.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

type Bearbeitung =
  | { readonly art: 'periode' }
  | { readonly art: 'personenzahlen' }
  | { readonly art: 'festeAnteile'; readonly posten: Verteilungsposten }
  | { readonly art: 'festeEurobetraege'; readonly posten: Verteilungsposten }
  | { readonly art: 'verbrauch'; readonly posten: Verteilungsposten }
  | { readonly art: 'jahresbetragErhaltungsruecklage'; readonly posten: Verteilungsposten }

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

  /** Der Schlüssel für Kostenposten und die Zuführung zur Erhaltungsrücklage wird je Periode ausdrücklich gewählt. */
  function schluesselWaehlen(posten: Verteilungsposten, typ: Schluesseltyp): void {
    void aendere(() =>
      sendeAnfrage(
        verteilungspfad(posten) + jahrAbfrage(uebersicht),
        'PUT',
        { typ },
      ),
    )
  }

  async function festeAnteileSpeichern(
    posten: Verteilungsposten,
    gewichte: ReadonlyMap<number, number>,
  ): Promise<void> {
    const gelungen = await aendere(() =>
      sendeAnfrage(
        verteilungspfad(posten) + jahrAbfrage(uebersicht),
        'PUT',
        {
          typ: 'festeAnteile',
          festeAnteile: [...gewichte].map(([einheitId, gewicht]) => ({ einheitId, gewicht })),
        },
      ),
    )
    if (gelungen) schliessen()
  }

  async function festeEurobetraegeSpeichern(
    posten: Verteilungsposten,
    betraege: ReadonlyMap<number, number | null>,
  ): Promise<void> {
    const gelungen = await aendere(() =>
      sendeAnfrage(
        verteilungspfad(posten) + jahrAbfrage(uebersicht),
        'PUT',
        {
          typ: 'festeEurobetraege',
          festeEurobetraege: [...betraege].map(([einheitId, betragCent]) => ({
            einheitId,
            betragCent,
          })),
        },
      ),
    )
    if (gelungen) schliessen()
  }

  async function verbrauchSpeichern(
    posten: Verteilungsposten,
    masseinheit: string,
    dezimalstellen: number,
    mengen: ReadonlyMap<number, string | null>,
  ): Promise<void> {
    const gelungen = await aendere(() =>
      sendeAnfrage(
        verteilungspfad(posten) + jahrAbfrage(uebersicht),
        'PUT',
        {
          typ: 'verbrauch',
          verbrauch: {
            masseinheit,
            dezimalstellen,
            mengen: [...mengen].map(([einheitId, menge]) => ({ einheitId, menge })),
          },
        },
      ),
    )
    if (gelungen) schliessen()
  }

  async function jahresbetragErhaltungsruecklageSpeichern(nettoZugefuehrtCent: number): Promise<void> {
    const gelungen = await aendere(() =>
      sendeAnfrage(
        '/api/jahresbetrag-erhaltungsruecklage' + jahrAbfrage(uebersicht),
        'PUT',
        { nettoZugefuehrtCent },
      ),
    )
    if (gelungen) schliessen()
  }

  async function personenzahlAenderungSpeichern(
    aenderung: PersonenzahlAenderung,
    formularSchliessen: boolean,
  ): Promise<void> {
    const gelungen = await aendere(() =>
      sendeAnfrage(`/api/personenzahlen${jahrAbfrage(uebersicht)}`, 'POST', aenderung),
    )
    if (gelungen && formularSchliessen) schliessen()
  }

  function personenzahlVorschlagUebernehmen(einheitId: number, anzahl: number): void {
    if (uebersicht?.jahr === null || uebersicht?.jahr === undefined) return
    // Ein Mietvorschlag ist nur nach ausdrücklichem Klick eine Angabe der
    // Gemeinschaft. Der Jahresbeginn ist sichtbar festgelegt; vorhandene
    // manuelle Stichtagswerte werden sonst nie verändert.
    void personenzahlAenderungSpeichern(
      { einheitId, gueltigAb: `${uebersicht.jahr}-01-01`, anzahl },
      false,
    )
  }

  const kopf = (
    <Seitenkopf
      titel="Verteilung"
      erklaerung="Wie die Posten einer Wirtschaftsperiode auf die Einheiten verteilt werden — und was danach auf jede entfällt."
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
            verbrauchAendern={(posten) => bearbeite({ art: 'verbrauch', posten })}
            jahresbetragErhaltungsruecklageAendern={(posten) => bearbeite({ art: 'jahresbetragErhaltungsruecklage', posten })}
          />
          <Anteile uebersicht={uebersicht} />
          <Personenzahlen
            uebersicht={uebersicht}
            vorschlaege={vorschlaege}
            aendern={() => bearbeite({ art: 'personenzahlen' })}
            uebernehmen={personenzahlVorschlagUebernehmen}
          />
        </>
      )}

      {bearbeitung?.art === 'personenzahlen' && (
        <section className="karte">
          <h2>Personenzahl mit Stichtag erfassen</h2>
          <PersonenzahlFormular
            einheiten={uebersicht.einheiten}
            jahr={uebersicht.jahr ?? new Date().getFullYear()}
            speichern={(aenderung) => personenzahlAenderungSpeichern(aenderung, true)}
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </section>
      )}

      {bearbeitung !== null && bearbeitung.art !== 'personenzahlen' && (
        <Dialog titel={fenstertitel(bearbeitung)} hinweis={hinweis} schliessen={schliessen}>
          {bearbeitung.art === 'periode' && (
            <PeriodeFormular
              vorschlag={naechstesJahr(uebersicht)}
              speichern={periodeAnlegen}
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
          {bearbeitung.art === 'jahresbetragErhaltungsruecklage' && (
            <JahresbetragErhaltungsruecklageFormular
              wert={
                bearbeitung.posten.herkunft === 'jahresbetrag'
                  ? bearbeitung.posten.nettoZugefuehrtCent ?? null
                  : null
              }
              speichern={jahresbetragErhaltungsruecklageSpeichern}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'verbrauch' && (
            <Verbrauchsformular
              einheiten={uebersicht.einheiten}
              masseinheit={bearbeitung.posten.verbrauch?.masseinheit ?? ''}
              dezimalstellen={bearbeitung.posten.verbrauch?.dezimalstellen ?? 2}
              werte={new Map(
                bearbeitung.posten.anteile.map((anteil) => [
                  anteil.einheitId,
                  anteil.verbrauch?.menge ?? null,
                ]),
              )}
              speichern={(masseinheit, dezimalstellen, mengen) =>
                verbrauchSpeichern(bearbeitung.posten, masseinheit, dezimalstellen, mengen)
              }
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
  waehlen: (posten: Verteilungsposten, typ: Schluesseltyp) => void
  anteileAendern: (posten: Verteilungsposten) => void
  eurobetraegeAendern: (posten: Verteilungsposten) => void
  verbrauchAendern: (posten: Verteilungsposten) => void
  jahresbetragErhaltungsruecklageAendern: (posten: Verteilungsposten) => void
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
            const istZufuehrung = istZufuehrungZurErhaltungsruecklage(posten)

            return (
            <tr key={postenschluessel(posten)}>
              <td>{posten.bezeichnung}</td>
              <td>
                <select
                  aria-label={'Umlageschlüssel für ' + posten.bezeichnung}
                  value={posten.schluessel ?? ''}
                  disabled={uebersicht.abgeschlossen}
                  onChange={(ereignis) => {
                    if (ereignis.target.value !== '') {
                      eigenschaften.waehlen(posten, ereignis.target.value as Schluesseltyp)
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
                {istZufuehrung && (
                  <span className="nebenbei">
                    {posten.herkunft === 'jahresbetrag'
                      ? 'Manuell erfasster Nettobetrag: ' +
                        alsEuro(posten.nettoZugefuehrtCent ?? 0) +
                        '. Historische Umbuchungen werden nicht zusätzlich angesetzt.'
                      : 'Bisher aus den historischen Umbuchungen abgeleitet.'}
                  </span>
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
                {posten.schluessel === 'verbrauch' && posten.verbrauch !== null && posten.verbrauch !== undefined && (
                  <span className="nebenbei">
                    Gesamtverbrauch: {posten.verbrauch.gesamtmenge ?? 'unvollständig'}{' '}
                    {posten.verbrauch.masseinheit}
                  </span>
                )}
                {!posten.verteilbar && posten.schluessel !== null && posten.schluessel !== 'festeEurobetraege' && (
                  <span className="nebenbei">
                    {posten.schluessel === 'personenzahl'
                      ? 'Personentage fehlen oder ergeben keinen positiven Maßstab — der Betrag bleibt unverteilt.'
                      : unverteiltNachSchluessel(posten.schluessel)}
                  </span>
                )}
              </td>
              <td className="zahl">{alsEuro(posten.betragCent)}</td>
              <td>
                {istZufuehrung && (
                  <button
                    type="button"
                    className="leise"
                    disabled={uebersicht.abgeschlossen}
                    onClick={() => eigenschaften.jahresbetragErhaltungsruecklageAendern(posten)}
                  >
                    {posten.herkunft === 'jahresbetrag' ? 'Jahresbetrag ändern' : 'Jahresbetrag erfassen'}
                  </button>
                )}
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
                {posten.schluessel === 'verbrauch' && (
                  <button
                    type="button"
                    className="leise"
                    disabled={uebersicht.abgeschlossen}
                    onClick={() => eigenschaften.verbrauchAendern(posten)}
                  >
                    Verbrauchsmengen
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
    zellen: posten.map((eintrag) => {
      const anteil = eintrag.anteile[stelle]
      return {
        schluessel: postenschluessel(eintrag),
        betragCent: anteil?.betragCent ?? 0,
        betragErfasst: anteil?.betragErfasst ?? false,
        verbrauch:
          anteil?.verbrauch === null || anteil?.verbrauch === undefined
            ? null
            : alsVerbrauchsmenge(anteil.verbrauch.menge, anteil.verbrauch.masseinheit),
      }
    }),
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
                  {zelle.verbrauch !== null && <span className="nebenbei">{zelle.verbrauch}</span>}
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

/** Die zeitliche Angabe je Einheit und der daraus berechnete Maßstab der Periode. */
function Personenzahlen(eigenschaften: {
  uebersicht: Verteilungsuebersicht
  vorschlaege: readonly Personenzahlvorschlag[]
  aendern: () => void
  uebernehmen: (einheitId: number, anzahl: number) => void
}) {
  const { einheiten, jahr, personenzeiten } = eigenschaften.uebersicht
  if (einheiten.length === 0 || jahr === null) return null

  const personenzeitZu = new Map(personenzeiten.map((eintrag) => [eintrag.einheitId, eintrag]))
  const vorschlagZu = new Map(
    eigenschaften.vorschlaege.map((vorschlag) => [vorschlag.einheitId, vorschlag]),
  )

  return (
    <div className="karte">
      <table>
        <caption>Personenzahlen und Personentage {jahr}</caption>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            <th scope="col">Zeiträume im Kalenderjahr</th>
            <th scope="col" className="zahl">Personentage</th>
            <th scope="col">Aus den Mietverhältnissen</th>
            <th scope="col"><span className="nur-fuer-vorleser">Aktion</span></th>
          </tr>
        </thead>
        <tbody>
          {einheiten.map((einheit) => {
            const personenzeit = personenzeitZu.get(einheit.id)
            const vorschlag = vorschlagZu.get(einheit.id)
            const durchgehendGleicheZahl =
              personenzeit?.zeitraeume.length === 1 &&
              personenzeit.zeitraeume[0]?.anzahl !== null
            const bekannteJahreszahl = durchgehendGleicheZahl
              ? (personenzeit.zeitraeume[0]?.anzahl ?? null)
              : null
            const abweichend = vorschlag?.anzahl != null && bekannteJahreszahl !== null && vorschlag.anzahl !== bekannteJahreszahl
            const hatManuelleAngabe =
              personenzeit?.zeitraeume.some((zeitraum) => zeitraum.herkunft !== 'fehlend') ?? false
            const uebernahmeMoeglich =
              vorschlag?.anzahl != null &&
              personenzeit?.personentage === null &&
              !hatManuelleAngabe

            return (
              <tr key={einheit.id}>
                <td>{einheit.bezeichnung}</td>
                <td>
                  <Personenzeitraeume gewicht={personenzeit} jahr={jahr} />
                </td>
                <td className={personenzeit?.personentage === null ? 'zahl abweichung' : 'zahl'}>
                  {personenzeit?.personentage === null
                    ? `Unvollständig — ${personenzeit.fehlendeTage} Tage ohne Angabe`
                    : `${personenzeit?.personentage ?? 0}`}
                </td>
                <td>
                  <Vorschlagszelle vorschlag={vorschlag} />
                  {abweichend && (
                    <span className="nebenbei">
                      Weicht von der durchgehend geltenden Personenzahl ab. Ein Mietervorschlag ändert die
                      manuelle Angabe nicht von selbst.
                    </span>
                  )}
                </td>
                <td>
                  {uebernahmeMoeglich && (
                    <button
                      type="button"
                      className="leise"
                      disabled={eigenschaften.uebersicht.abgeschlossen}
                      onClick={() => eigenschaften.uebernehmen(einheit.id, vorschlag?.anzahl ?? 0)}
                    >
                      Ab 1. Januar übernehmen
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
                Personenzahl mit Stichtag erfassen
              </button>
            </td>
            <td colSpan={4} className="nebenbei">
              Der Wert gilt ab dem Stichtag bis zur nächsten Änderung. Eine fehlende Ausgangsangabe
              wird nicht aus einem späteren Wert ergänzt; <code>0</code> bleibt eine gültige Angabe.
              Mieterdaten werden nur durch die sichtbare Übernahme ab 1. Januar gespeichert.
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function Personenzeitraeume(eigenschaften: {
  gewicht: PersonenzahlGewicht | undefined
  jahr: number
}) {
  if (eigenschaften.gewicht === undefined) return 'Keine Angaben'

  return (
    <ul>
      {eigenschaften.gewicht.zeitraeume.map((zeitraum) => (
        <li key={`${zeitraum.von}-${zeitraum.bis}`}>
          {alsTag(zeitraum.von)} bis {alsTag(zeitraum.bis)}:{' '}
          {zeitraum.anzahl === null
            ? `keine Angabe für ${zeitraum.tage} Tage`
            : `${zeitraum.anzahl} × ${zeitraum.tage} Tage = ${zeitraum.personentage} Personentage`}
          <span className="nebenbei">
            {zeitraum.herkunft === 'zeitpunkt' && zeitraum.gueltigAb !== null
              ? `Gültig ab ${alsTag(zeitraum.gueltigAb)}`
              : zeitraum.herkunft === 'jahreswert'
                ? `Übernommener Jahreswert ${eigenschaften.jahr}`
                : zeitraum.herkunft === 'fehlend'
                  ? 'Kein Wert zurückgeschrieben'
                  : undefined}
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Was die Vermietung zu einer Einheit sagt.
 *
 * Bei mehreren Mietverhältnissen oder einer fehlenden Personenzahl schlägt sie
 * nichts vor. Welche Zahl fürs Jahr gilt, kann von einem Beschluss abhängen,
 * den diese Software ausdrücklich nicht kennt (ADR-0012). Wo gar keines
 * besteht, steht ein Strich — die selbstgenutzte Einheit ist kein Fehler.
 */
function Vorschlagszelle(eigenschaften: { vorschlag: Personenzahlvorschlag | undefined }) {
  const { vorschlag } = eigenschaften
  if (vorschlag === undefined || vorschlag.zeitraeume.length === 0) {
    return <span className="nebenbei">nicht vermietet</span>
  }
  if (vorschlag.anzahl !== null) return <>{vorschlag.anzahl}</>
  if (vorschlag.zeitraeume.length === 1) {
    return <span className="nebenbei">Keine Personenzahl im Mietverhältnis erfasst</span>
  }

  return (
    <>
      <span className="nebenbei">
        Mehrere Mietverhältnisse — kein Vorschlag. Welche Zahl fürs Jahr gilt, entscheiden Sie.
      </span>
      <ul>
        {vorschlag.zeitraeume.map((zeitraum) => (
          <li key={zeitraum.von}>
            {alsTag(zeitraum.von)} bis {alsTag(zeitraum.bis)} ({zeitraum.tage} Tage):{' '}
            {zeitraum.personenzahl === null ? 'keine Angabe' : zeitraum.personenzahl}
          </li>
        ))}
      </ul>
    </>
  )
}

function verteilungspfad(posten: Verteilungsposten): string {
  return istZufuehrungZurErhaltungsruecklage(posten)
    ? '/api/verteilung/ruecklage'
    : '/api/verteilung/' + String(posten.kostenart?.id)
}

function fenstertitel(bearbeitung: Bearbeitung): string {
  if (bearbeitung.art === 'periode') return 'Neue Wirtschaftsperiode'
  if (bearbeitung.art === 'personenzahlen') return 'Personenzahlen erfassen'
  if (bearbeitung.art === 'festeAnteile') return `Relative Anteile: ${bearbeitung.posten.bezeichnung}`
  if (bearbeitung.art === 'festeEurobetraege') return `Feste Eurobeträge: ${bearbeitung.posten.bezeichnung}`
  if (bearbeitung.art === 'jahresbetragErhaltungsruecklage') return 'Jahresbetrag zur Erhaltungsrücklage'
  return `Direktverbrauch: ${bearbeitung.posten.bezeichnung}`
}

/** Ein Vorschlag, der meistens stimmt: das Jahr nach der jüngsten Periode. */
function naechstesJahr(uebersicht: Verteilungsuebersicht): number {
  const juengste = uebersicht.jahre[0]
  return juengste === undefined ? new Date().getFullYear() : juengste + 1
}
