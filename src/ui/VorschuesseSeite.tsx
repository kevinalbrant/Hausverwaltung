import { useEffect, useState } from 'react'

import type {
  Vorschuss,
  VorschussEingabe,
  Vorschussuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { jahrAbfrage, sendeAnfrage, type Vorschussantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { VorschussFormular } from './VorschussFormular.tsx'

export function VorschuesseSeite() {
  const [uebersicht, setUebersicht] = useState<Vorschussuebersicht | null>(null)
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')
  const [bearbeitung, setBearbeitung] = useState<{ vorschuss: Vorschuss | null } | null>(null)
  const [hinweis, setHinweis] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Vorschussantwort>(`/api/vorschuesse${abfrage}`)
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Vorschüsse konnten nicht geladen werden.'))
  }, [abfrage])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Formular offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function aendere(auftrag: Promise<Vorschussantwort>): Promise<boolean> {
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

  async function speichern(id: number | null, eingabe: VorschussEingabe): Promise<void> {
    const abgefragtesJahr = jahrAbfrage(uebersicht)
    const ziel =
      id === null
        ? `/api/vorschuesse${abgefragtesJahr}`
        : `/api/vorschuesse/${id}${abgefragtesJahr}`
    if (await aendere(sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  function loeschen(vorschuss: Vorschuss, name: string): void {
    if (
      !confirm(
        `Den Vorschuss von ${name} vom ${alsTag(vorschuss.datum)} über ${alsEuro(vorschuss.betragCent)} löschen?`,
      )
    ) {
      return
    }
    void aendere(
      sendeAnfrage(`/api/vorschuesse/${vorschuss.id}${jahrAbfrage(uebersicht)}`, 'DELETE'),
    )
  }

  const kopf = (
    <Seitenkopf
      titel="Vorschüsse"
      erklaerung="Was die Eigentümer im Lauf der Wirtschaftsperiode tatsächlich gezahlt haben — die Gegenseite der verteilten Kosten."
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

  const erfassbar = uebersicht.jahr !== null && uebersicht.jeEigentuemer.length > 0

  return (
    <>
      {kopf}

      <Periodenauswahl
        jahr={uebersicht.jahr}
        jahre={uebersicht.jahre}
        gewaehlt={jahr}
        waehlen={setJahr}
      />

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Ein Vorschuss zählt in die Periode, in die sein
          Zahlungsdatum fällt — legen Sie im Bereich Verteilung zuerst eine an.
        </p>
      ) : (
        <>
          <JeEigentuemer uebersicht={uebersicht} />
          <Einzelvorschuesse
            uebersicht={uebersicht}
            aendern={(vorschuss) => setBearbeitung({ vorschuss })}
            loeschen={loeschen}
          />
        </>
      )}

      <div className="knopfreihe">
        <button
          type="button"
          className="haupt"
          disabled={!erfassbar}
          onClick={() => setBearbeitung({ vorschuss: null })}
        >
          Vorschuss erfassen
        </button>
      </div>

      {uebersicht.jahr !== null && uebersicht.jeEigentuemer.length === 0 && (
        <p role="status">
          Ein Vorschuss wird von einem Eigentümer gezahlt. Legen Sie im Bereich Einheiten zuerst
          einen an.
        </p>
      )}

      {bearbeitung !== null && (
        <Dialog
          titel={bearbeitung.vorschuss === null ? 'Neuer Vorschuss' : 'Vorschuss ändern'}
          hinweis={hinweis}
          schliessen={schliessen}
        >
          <VorschussFormular
            vorschuss={bearbeitung.vorschuss}
            eigentuemer={uebersicht.jeEigentuemer.map((zeile) => zeile.eigentuemer)}
            jahr={uebersicht.jahr}
            speichern={(eingabe) => speichern(bearbeitung.vorschuss?.id ?? null, eingabe)}
            abbrechen={schliessen}
          />
        </Dialog>
      )}

      {bearbeitung === null && hinweis !== '' && <p role="status">{hinweis}</p>}
    </>
  )
}

/**
 * Was jeder Eigentümer in der Periode geleistet hat. Diese Aufstellung steht
 * über den einzelnen Zahlungen, weil die Frage, um derentwillen die Seite
 * geöffnet wird, an ihr hängt: von wem fehlt etwas?
 */
function JeEigentuemer(eigenschaften: { uebersicht: Vorschussuebersicht }) {
  const { jeEigentuemer, jahr, summeCent } = eigenschaften.uebersicht

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Eigentümer</th>
            <th scope="col" className="zahl">
              Gezahlt {jahr}
            </th>
          </tr>
        </thead>
        <tbody>
          {jeEigentuemer.map((zeile) => (
            <tr key={zeile.eigentuemer.id}>
              <td>{zeile.eigentuemer.name}</td>
              <td className="zahl">{alsEuro(zeile.summeCent)}</td>
            </tr>
          ))}
          {jeEigentuemer.length === 0 && (
            <tr>
              <td colSpan={2} className="leer">
                Noch kein Eigentümer angelegt.
              </td>
            </tr>
          )}
        </tbody>
        {jeEigentuemer.length > 0 && (
          <tfoot>
            <tr>
              <td>Summe der Vorschüsse</td>
              <td className="zahl">{alsEuro(summeCent)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Die einzelnen Vorschüsse der Periode, nach Zahlungsdatum geordnet.
 *
 * Die Auskunft bündelt sie je Eigentümer, weil dessen Summe daran hängt; wer
 * einen einzelnen sucht, sucht ihn nach dem Tag, an dem er einging.
 */
function Einzelvorschuesse(eigenschaften: {
  uebersicht: Vorschussuebersicht
  aendern: (vorschuss: Vorschuss) => void
  loeschen: (vorschuss: Vorschuss, name: string) => void
}) {
  const geordnet = eigenschaften.uebersicht.jeEigentuemer
    .flatMap((zeile) =>
      zeile.vorschuesse.map((vorschuss) => ({ vorschuss, name: zeile.eigentuemer.name })),
    )
    .sort(
      (einer, anderer) =>
        einer.vorschuss.datum.localeCompare(anderer.vorschuss.datum) ||
        einer.vorschuss.id - anderer.vorschuss.id,
    )

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Datum</th>
            <th scope="col">Eigentümer</th>
            <th scope="col" className="zahl">
              Betrag
            </th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Bearbeiten</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {geordnet.map(({ vorschuss, name }) => (
            <tr key={vorschuss.id}>
              <td>{alsTag(vorschuss.datum)}</td>
              <td>{name}</td>
              <td className="zahl">{alsEuro(vorschuss.betragCent)}</td>
              <td>
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.aendern(vorschuss)}
                >
                  Ändern
                </button>{' '}
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.loeschen(vorschuss, name)}
                >
                  Löschen
                </button>
              </td>
            </tr>
          ))}
          {geordnet.length === 0 && (
            <tr>
              <td colSpan={4} className="leer">
                Für {eigenschaften.uebersicht.jahr} ist noch kein Vorschuss erfasst.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

