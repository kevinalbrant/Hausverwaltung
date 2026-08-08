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
import { alsEuro, postenschluessel, schluesselwort, summe } from './anzeige.ts'
import { jahrAbfrage, sendeAnfrage, type Verteilungsantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { GewichteFormular } from './GewichteFormular.tsx'
import { PeriodeFormular } from './PeriodeFormular.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

type Bearbeitung =
  | { readonly art: 'periode' }
  | { readonly art: 'personenzahlen' }
  | { readonly art: 'festeAnteile'; readonly posten: Verteilungsposten }

export function VerteilungSeite() {
  const [uebersicht, setUebersicht] = useState<Verteilungsuebersicht | null>(null)
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null)
  const [hinweis, setHinweis] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Verteilungsantwort>(`/api/verteilung${abfrage}`)
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Verteilung konnte nicht geladen werden.'))
  }, [abfrage])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Formular offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function aendere(auftrag: Promise<Verteilungsantwort>): Promise<boolean> {
    setHinweis('')
    try {
      setUebersicht((await auftrag).uebersicht)
      return true
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
      return false
    }
  }

  /** Schließt das Fenster und nimmt den Hinweis mit, der zu ihm gehörte. */
  function schliessen(): void {
    setBearbeitung(null)
    setHinweis('')
  }

  async function periodeAnlegen(neuesJahr: number): Promise<void> {
    if (await aendere(sendeAnfrage('/api/verteilung', 'POST', { jahr: neuesJahr }))) {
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
    void aendere(
      sendeAnfrage(`/api/verteilung/${kostenartId}${jahrAbfrage(uebersicht)}`, 'PUT', { typ }),
    )
  }

  async function festeAnteileSpeichern(
    posten: Verteilungsposten,
    gewichte: ReadonlyMap<number, number>,
  ): Promise<void> {
    if (posten.kostenart === null) return

    const gelungen = await aendere(
      sendeAnfrage(`/api/verteilung/${posten.kostenart.id}${jahrAbfrage(uebersicht)}`, 'PUT', {
        typ: 'festeAnteile',
        festeAnteile: [...gewichte].map(([einheitId, gewicht]) => ({ einheitId, gewicht })),
      }),
    )
    if (gelungen) schliessen()
  }

  async function personenzahlenSpeichern(anzahlen: ReadonlyMap<number, number>): Promise<void> {
    const koerper: readonly Personenzahl[] = [...anzahlen].map(([einheitId, anzahl]) => ({
      einheitId,
      anzahl,
    }))
    const gelungen = await aendere(
      sendeAnfrage(`/api/personenzahlen${jahrAbfrage(uebersicht)}`, 'PUT', koerper),
    )
    if (gelungen) schliessen()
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
        <p role="status">{hinweis === '' ? 'Wird geladen …' : hinweis}</p>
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
        <button type="button" onClick={() => setBearbeitung({ art: 'periode' })}>
          Wirtschaftsperiode anlegen
        </button>
      </Periodenauswahl>

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Eine Periode ist ein Kalenderjahr und bestimmt,
          welche Buchungen in die Verteilung eingehen.
        </p>
      ) : (
        <>
          <Umlageschluessel
            uebersicht={uebersicht}
            waehlen={schluesselWaehlen}
            anteileAendern={(posten) => setBearbeitung({ art: 'festeAnteile', posten })}
          />
          <Anteile uebersicht={uebersicht} />
          <Personenzahlen
            uebersicht={uebersicht}
            personenzahlen={personenzahlen}
            aendern={() => setBearbeitung({ art: 'personenzahlen' })}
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
            />
          )}
          {bearbeitung.art === 'personenzahlen' && (
            <GewichteFormular
              einheiten={uebersicht.einheiten}
              werte={personenzahlen}
              beschriftung="Personen"
              speichern={personenzahlenSpeichern}
              abbrechen={schliessen}
            />
          )}
          {bearbeitung.art === 'festeAnteile' && (
            <GewichteFormular
              einheiten={uebersicht.einheiten}
              werte={
                new Map(
                  bearbeitung.posten.anteile.map((anteil) => [anteil.einheitId, anteil.gewicht]),
                )
              }
              beschriftung="Anteil"
              speichern={(gewichte) => festeAnteileSpeichern(bearbeitung.posten, gewichte)}
              abbrechen={schliessen}
            />
          )}
        </Dialog>
      )}

      {bearbeitung === null && hinweis !== '' && <p role="status">{hinweis}</p>}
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
              <span className="nur-fuer-vorleser">Feste Anteile</span>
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
                    {schluesselwort[posten.schluessel]}
                    <span className="nebenbei">
                      Aus den Umbuchungen auf das Rücklagenkonto — nicht änderbar.
                    </span>
                  </>
                ) : (
                  <select
                    aria-label={`Umlageschlüssel für ${posten.bezeichnung}`}
                    value={posten.schluessel}
                    onChange={(ereignis) =>
                      eigenschaften.waehlen(kostenart.id, ereignis.target.value as Schluesseltyp)
                    }
                  >
                    {schluesseltypen.map((typ) => (
                      <option key={typ} value={typ}>
                        {schluesselwort[typ]}
                      </option>
                    ))}
                  </select>
                )}
                {!posten.verteilbar && (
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
                    onClick={() => eigenschaften.anteileAendern(posten)}
                  >
                    Anteile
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
                  {alsEuro(zelle.betragCent)}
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
                {alsEuro(summe(eintrag.anteile.map((anteil) => anteil.betragCent)))}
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
  aendern: () => void
}) {
  const { einheiten } = eigenschaften.uebersicht
  if (einheiten.length === 0) return null

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            <th scope="col" className="zahl">
              Personen {eigenschaften.uebersicht.jahr}
            </th>
          </tr>
        </thead>
        <tbody>
          {einheiten.map((einheit) => (
            <tr key={einheit.id}>
              <td>{einheit.bezeichnung}</td>
              <td className="zahl">{eigenschaften.personenzahlen.get(einheit.id) ?? '—'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>
              <button type="button" className="leise" onClick={eigenschaften.aendern}>
                Personenzahlen erfassen
              </button>
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function fenstertitel(bearbeitung: Bearbeitung): string {
  if (bearbeitung.art === 'periode') return 'Neue Wirtschaftsperiode'
  if (bearbeitung.art === 'personenzahlen') return 'Personenzahlen erfassen'
  return `Feste Anteile: ${bearbeitung.posten.bezeichnung}`
}

/** Ein Vorschlag, der meistens stimmt: das Jahr nach der jüngsten Periode. */
function naechstesJahr(uebersicht: Verteilungsuebersicht): number {
  const juengste = uebersicht.jahre[0]
  return juengste === undefined ? new Date().getFullYear() : juengste + 1
}
