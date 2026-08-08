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
import { alsEuro } from './anzeige.ts'
import { sendeAnfrage, type Verteilungsantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { GewichteFormular } from './GewichteFormular.tsx'
import { PeriodeFormular } from './PeriodeFormular.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

type Bearbeitung =
  | { readonly art: 'periode' }
  | { readonly art: 'personenzahlen' }
  | { readonly art: 'festeAnteile'; readonly posten: Verteilungsposten }

/** Die Schlüssel in den Worten, in denen die verwaltende Person sie kennt. */
export const schluesselwort: Record<Schluesseltyp, string> = {
  miteigentumsanteil: 'Miteigentumsanteil',
  wohnflaeche: 'Wohnfläche',
  einheitenzahl: 'Einheitenzahl',
  personenzahl: 'Personenzahl',
  festeAnteile: 'Feste Anteile',
}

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

  function schluesselWaehlen(posten: Verteilungsposten, typ: Schluesseltyp): void {
    void aendere(
      sendeAnfrage(`/api/verteilung/${posten.kostenart.id}${jahrAbfrage(uebersicht)}`, 'PUT', {
        typ,
      }),
    )
  }

  async function festeAnteileSpeichern(
    posten: Verteilungsposten,
    gewichte: ReadonlyMap<number, number>,
  ): Promise<void> {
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

      <div className="karte filter">
        <label className="kurz">
          Wirtschaftsperiode
          <select
            value={jahr === '' ? String(uebersicht.jahr ?? '') : jahr}
            onChange={(ereignis) => setJahr(ereignis.target.value)}
          >
            {uebersicht.jahre.length === 0 && <option value="">— keine —</option>}
            {uebersicht.jahre.map((angelegt) => (
              <option key={angelegt} value={angelegt}>
                {angelegt}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => setBearbeitung({ art: 'periode' })}>
          Wirtschaftsperiode anlegen
        </button>
      </div>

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
  waehlen: (posten: Verteilungsposten, typ: Schluesseltyp) => void
  anteileAendern: (posten: Verteilungsposten) => void
}) {
  const { uebersicht } = eigenschaften

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Kostenart</th>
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
          {uebersicht.posten.map((posten) => (
            <tr key={posten.kostenart.id}>
              <td>{posten.kostenart.bezeichnung}</td>
              <td>
                <select
                  aria-label={`Umlageschlüssel für ${posten.kostenart.bezeichnung}`}
                  value={posten.schluessel}
                  onChange={(ereignis) =>
                    eigenschaften.waehlen(posten, ereignis.target.value as Schluesseltyp)
                  }
                >
                  {schluesseltypen.map((typ) => (
                    <option key={typ} value={typ}>
                      {schluesselwort[typ]}
                    </option>
                  ))}
                </select>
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
          ))}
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

  const jeEinheit = einheiten.map((einheit, stelle) => ({
    einheit,
    betraege: posten.map((eintrag) => eintrag.anteile[stelle]?.betragCent ?? 0),
  }))

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            {posten.map((eintrag) => (
              <th key={eintrag.kostenart.id} scope="col" className="zahl">
                {eintrag.kostenart.bezeichnung}
              </th>
            ))}
            <th scope="col" className="zahl">
              Summe
            </th>
          </tr>
        </thead>
        <tbody>
          {jeEinheit.map(({ einheit, betraege }) => (
            <tr key={einheit.id}>
              <td>{einheit.bezeichnung}</td>
              {betraege.map((betrag, stelle) => (
                <td key={posten[stelle]?.kostenart.id} className="zahl">
                  {alsEuro(betrag)}
                </td>
              ))}
              <td className="zahl">{alsEuro(summe(betraege))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Summe</td>
            {posten.map((eintrag) => (
              <td key={eintrag.kostenart.id} className="zahl">
                {alsEuro(summe(eintrag.anteile.map((anteil) => anteil.betragCent)))}
              </td>
            ))}
            <td className="zahl">
              {alsEuro(summe(jeEinheit.map(({ betraege }) => summe(betraege))))}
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
  return `Feste Anteile: ${bearbeitung.posten.kostenart.bezeichnung}`
}

/**
 * Die Periode, für die gerade gezeigt wird — als Abfrage. Beim ersten Aufruf
 * steht im Formular kein Jahr, weil die Anwendung die jüngste Periode gewählt
 * hat; eine Änderung muss trotzdem sagen, welche Periode sie meint.
 */
function jahrAbfrage(uebersicht: Verteilungsuebersicht | null): string {
  return uebersicht?.jahr === null || uebersicht === null ? '' : `?jahr=${uebersicht.jahr}`
}

/** Ein Vorschlag, der meistens stimmt: das Jahr nach der jüngsten Periode. */
function naechstesJahr(uebersicht: Verteilungsuebersicht): number {
  const juengste = uebersicht.jahre[0]
  return juengste === undefined ? new Date().getFullYear() : juengste + 1
}

function summe(betraege: readonly number[]): number {
  return betraege.reduce((bisher, betrag) => bisher + betrag, 0)
}
