import { useEffect, useState } from 'react'

import type {
  Vorschuss,
  VorschussEingabe,
  VorschussStapelEingabe,
  Vorschussuebersicht,
  Wirtschaftsplan,
  WirtschaftsplanEinheitswerteEingabe,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import {
  jahrAbfrage,
  sendeAnfrage,
  type Vorschussantwort,
  type VorschussStapelantwort,
  type Wirtschaftsplanantwort,
} from './api.ts'
import { Dialog } from './Dialog.tsx'
import { useFormular } from './formular.ts'
import { useJahreskontext } from './Jahreskontext.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { TabellenAktionsknopf } from './TabellenAktionsknopf.tsx'
import { VorschussFormular } from './VorschussFormular.tsx'
import { VorschussStapelFormular } from './VorschussStapelFormular.tsx'
import { WirtschaftsplanMonatswerteFormular } from './WirtschaftsplanMonatswerteFormular.tsx'
import { monatsname } from './monate.ts'

export function VorschuesseSeite() {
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
  } = useFormular<Vorschussantwort, { readonly vorschuss: Vorschuss | null }>()
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const { jahr } = useJahreskontext()
  const [stapelDialog, setStapelDialog] = useState(false)
  const [wirtschaftsplan, setWirtschaftsplan] = useState<Wirtschaftsplan | null>(null)
  const [planHinweis, setPlanHinweis] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Vorschussantwort>(`/api/vorschuesse${abfrage}`)
      .then((antwort) => uebernimm(antwort.uebersicht))
      .catch(() => melde('Die Vorschüsse konnten nicht geladen werden.'))
  }, [abfrage, melde, uebernimm])

  useEffect(() => {
    setWirtschaftsplan(null)
    setPlanHinweis('')
    void sendeAnfrage<Wirtschaftsplanantwort>(`/api/wirtschaftsplan${abfrage}`)
      .then((antwort) => setWirtschaftsplan(antwort.plan))
      .catch(() => setPlanHinweis('Die Planwerte konnten nicht geladen werden.'))
  }, [abfrage])

  async function monatswerteSpeichern(
    werte: readonly WirtschaftsplanEinheitswerteEingabe[],
  ): Promise<void> {
    if (wirtschaftsplan?.jahr === null || wirtschaftsplan === null) {
      throw new Error('Für die Monatswerte ist kein Wirtschaftsplan geladen.')
    }
    const antwort = await sendeAnfrage<Wirtschaftsplanantwort>(
      `/api/wirtschaftsplan/einheitswerte?jahr=${wirtschaftsplan.jahr}`,
      'PUT',
      werte,
    )
    setWirtschaftsplan(antwort.plan)
  }

  async function speichern(id: number | null, eingabe: VorschussEingabe): Promise<void> {
    const abgefragtesJahr = jahrAbfrage(uebersicht)
    const ziel =
      id === null
        ? `/api/vorschuesse${abgefragtesJahr}`
        : `/api/vorschuesse/${id}${abgefragtesJahr}`
    if (await aendere(() => sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function speichernStapel(eingabe: VorschussStapelEingabe): Promise<boolean> {
    const abfrage = `?jahr=${eingabe.zuordnungsjahr}`
    const erfolgreich = await aendere(() =>
      sendeAnfrage<VorschussStapelantwort>(
        `/api/vorschuesse/stapel${abfrage}`,
        'POST',
        eingabe,
      ),
    )
    if (erfolgreich) {
      setStapelDialog(false)
    }
    return erfolgreich
  }

  function loeschen(vorschuss: Vorschuss, name: string): void {
    const tag =
      vorschuss.datum === null ? 'ohne bekannten Zahlungstag' : `vom ${alsTag(vorschuss.datum)}`
    if (
      !confirm(
        `Den Vorschuss von ${name} ${tag} über ${alsEuro(vorschuss.betragCent)} löschen?`,
      )
    ) {
      return
    }
    void aendere(() =>
      sendeAnfrage(`/api/vorschuesse/${vorschuss.id}${jahrAbfrage(uebersicht)}`, 'DELETE'),
    )
  }

  const kopf = (
    <Seitenkopf
      titel="Vorschüsse"
      erklaerung="Tatsächlich geleistete Zahlungen der Eigentümer. Das Zuordnungsjahr bestimmt, zu welcher Jahresabrechnung sie zählen; ein bekannter Zahlungstag bleibt zusätzliche Information."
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

  const erfassbar =
    uebersicht.jahr !== null &&
    uebersicht.jeEigentuemer.length > 0 &&
    uebersicht.bankkonten.length > 0

  return (
    <>
      {kopf}

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Legen Sie im Bereich Verteilung zuerst ein
            Zuordnungsjahr an.
        </p>
      ) : (
        <>
          {wirtschaftsplan?.jahr === uebersicht.jahr ? (
            <WirtschaftsplanMonatswerteFormular
              plan={wirtschaftsplan}
              speichern={monatswerteSpeichern}
            />
          ) : (
            <p role="status" className={planHinweis === '' ? undefined : 'abweichung'}>
              {planHinweis || 'Monatswerte werden geladen …'}
            </p>
          )}
          <JeEigentuemer uebersicht={uebersicht} />
          <Einzelvorschuesse
            uebersicht={uebersicht}
            aendern={(vorschuss) => bearbeite({ vorschuss })}
            loeschen={loeschen}
          />
        </>
      )}

      <div className="knopfreihe">
        <button
          type="button"
          className="haupt"
          disabled={!erfassbar}
          onClick={() => bearbeite({ vorschuss: null })}
        >
          Vorschuss erfassen
        </button>
        <button
          type="button"
          disabled={!erfassbar}
          onClick={() => setStapelDialog(true)}
        >
          Monatsvorschüsse gemeinsam erfassen
        </button>
      </div>

      {uebersicht.jahr !== null && uebersicht.jeEigentuemer.length === 0 && (
        <p role="status">
          Ein Vorschuss wird von einem Eigentümer gezahlt. Legen Sie im Bereich Einheiten zuerst
          einen an.
        </p>
      )}

      {uebersicht.jahr !== null && uebersicht.bankkonten.length === 0 && (
        <p role="status">
          Ein Vorschuss geht auf einem Bankkonto ein und erhöht dessen Stand. Legen Sie im Bereich
          Konto zuerst eines an.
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
            bankkonten={uebersicht.bankkonten}
            jahre={uebersicht.jahre}
            jahr={uebersicht.jahr}
            speichern={(eingabe) => speichern(bearbeitung.vorschuss?.id ?? null, eingabe)}
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {stapelDialog && uebersicht.jahr !== null && (
        <Dialog
          titel={`Monatsvorschüsse ${uebersicht.jahr}`}
          hinweis={hinweis}
          schliessen={() => {
            setStapelDialog(false)
            schliessen()
          }}
        >
          <VorschussStapelFormular
            jahr={uebersicht.jahr}
            zeilen={uebersicht.jeEigentuemer}
            eigentuemer={uebersicht.jeEigentuemer.map((zeile) => zeile.eigentuemer)}
            bankkonten={uebersicht.bankkonten}
            speichern={speichernStapel}
            abbrechen={() => {
              setStapelDialog(false)
              schliessen()
            }}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {bearbeitung === null && !stapelDialog && hinweis !== '' && (
        <p role="status" className="abweichung">
          {hinweis}
        </p>
      )}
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
              Nettozahlungen {jahr}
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
              <td>Nettozahlungen insgesamt</td>
              <td className="zahl">{alsEuro(summeCent)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Die einzelnen Vorschüsse des Zuordnungsjahrs, nach bekanntem Zahlungstag geordnet.
 *
 * Die Auskunft bündelt sie je Eigentümer, weil dessen Summe daran hängt; wer
 * einen einzelnen sucht, sucht ihn nach dem Tag, an dem er einging — sofern er
 * bekannt ist.
 */
function Einzelvorschuesse(eigenschaften: {
  uebersicht: Vorschussuebersicht
  aendern: (vorschuss: Vorschuss) => void
  loeschen: (vorschuss: Vorschuss, name: string) => void
}) {
  const kontoname = new Map(
    eigenschaften.uebersicht.bankkonten.map((konto) => [konto.id, konto.bezeichnung]),
  )
  const geordnet = eigenschaften.uebersicht.jeEigentuemer
    .flatMap((zeile) =>
      zeile.vorschuesse.map((vorschuss) => ({ vorschuss, name: zeile.eigentuemer.name })),
    )
    .sort(
      (einer, anderer) =>
        (einer.vorschuss.datum ?? '9999-12-31').localeCompare(
          anderer.vorschuss.datum ?? '9999-12-31',
        ) ||
        einer.vorschuss.id - anderer.vorschuss.id,
    )

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Zuordnungsjahr</th>
            <th scope="col">Monat</th>
            <th scope="col">Zahlungstag</th>
            <th scope="col">Eigentümer</th>
            <th scope="col">Bankkonto</th>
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
              <td>{vorschuss.zuordnungsjahr}</td>
              <td>{monatsname(vorschuss.zuordnungsmonat)}</td>
              <td>{vorschuss.datum === null ? '—' : alsTag(vorschuss.datum)}</td>
              <td>{name}</td>
              <td>{kontoname.get(vorschuss.bankkontoId) ?? '—'}</td>
              <td className="zahl">{alsEuro(vorschuss.betragCent)}</td>
              <td>
                <div className="tabellenaktionen">
                  <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Vorschuss ändern" ausfuehren={() => eigenschaften.aendern(vorschuss)} />
                  <TabellenAktionsknopf symbol="loeschen" beschriftung="Vorschuss löschen" ausfuehren={() => eigenschaften.loeschen(vorschuss, name)} />
                </div>
              </td>
            </tr>
          ))}
          {geordnet.length === 0 && (
            <tr>
              <td colSpan={7} className="leer">
                Für {eigenschaften.uebersicht.jahr} ist noch kein Vorschuss erfasst.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

