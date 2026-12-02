import { useEffect, useState } from 'react'

import type {
  Einheitsvermietung,
  Mietverhaeltnis,
  MietverhaeltnisEingabe,
  Mietverhaeltnisuebersicht,
  Periodenmietverhaeltnis,
} from '../vermietung/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { jahrAbfrage, sendeAnfrage, type Mietverhaeltnisantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { Feld } from './Feld.tsx'
import { useFormular } from './formular.ts'
import { Ladezeichen } from './Ladezeichen.tsx'
import { MietverhaeltnisFormular } from './MietverhaeltnisFormular.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

/**
 * Die beiden Fenster dieser Seite als eine Aufzählung: nur eines ist offen, und
 * zwei getrennte Zustände könnten sich beide für offen halten.
 */
type Bearbeitung =
  | {
      readonly art: 'mietverhaeltnis'
      readonly mietverhaeltnis: Mietverhaeltnis | null
      readonly einheitId: number | null
    }
  | { readonly art: 'beendigung'; readonly mietverhaeltnis: Periodenmietverhaeltnis }

/**
 * Die Mietverhältnisse je Einheit — der Einstieg in den Kontext Vermietung.
 *
 * Hier stehen personenbezogene Daten Dritter (ADR-0003): die Mieter fremder
 * Eigentümer, nicht nur die eigenen. Das ist der Grund, aus dem diese Anwendung
 * ausschließlich auf dem Rechner der verwaltenden Person läuft.
 */
export function MietverhaeltnisseSeite(eigenschaften: {
  aktiviert: boolean | null
  fehler: string
  speichert: boolean
  aktivierungAendern: (aktiviert: boolean) => void
  erneutLaden: () => void
}) {
  if (eigenschaften.aktiviert !== true) {
    return (
      <>
        <Seitenkopf
          titel="Mieter & Zeiträume"
          erklaerung="Optionaler Bereich für Betriebskostenabrechnungen gegenüber Mietern. Die Gemeinschaftsverwaltung funktioniert vollständig ohne Mieterdaten."
        />
        {eigenschaften.aktiviert === null ? (
          <p role="status" className={eigenschaften.fehler === '' ? undefined : 'abweichung'}>
            {eigenschaften.fehler === '' ? 'Einstellung wird geladen …' : eigenschaften.fehler}
          </p>
        ) : (
          <>
            <p role="status">
              Der Vermietungsbereich ist ausgeschaltet. Vorhandene Mieterdaten bleiben gespeichert;
              die Einstellung ändert keine Gemeinschaftsabrechnung.
            </p>
            {eigenschaften.fehler !== '' && (
              <p role="status" className="abweichung">{eigenschaften.fehler}</p>
            )}
            <div className="knopfreihe">
              <button
                type="button"
                className="haupt"
                disabled={eigenschaften.speichert}
                onClick={() => eigenschaften.aktivierungAendern(true)}
              >
                {eigenschaften.speichert ? 'Speichert …' : 'Vermietungsbereich nutzen'}
              </button>
            </div>
          </>
        )}
        {eigenschaften.aktiviert === null && eigenschaften.fehler !== '' && (
          <button type="button" onClick={eigenschaften.erneutLaden}>Erneut versuchen</button>
        )}
      </>
    )
  }

  return (
    <MietverhaeltnisseBestand
      ausblenden={() => eigenschaften.aktivierungAendern(false)}
      speichert={eigenschaften.speichert}
    />
  )
}

function MietverhaeltnisseBestand(eigenschaften: { ausblenden: () => void; speichert: boolean }) {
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
  } = useFormular<Mietverhaeltnisantwort, Bearbeitung>()
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Mietverhaeltnisantwort>(`/api/mietverhaeltnisse${abfrage}`)
      .then((antwort) => uebernimm(antwort.uebersicht))
      .catch(() => melde('Die Mietverhältnisse konnten nicht geladen werden.'))
  }, [abfrage, melde, uebernimm])

  async function speichern(id: number | null, eingabe: MietverhaeltnisEingabe): Promise<void> {
    const angefragt = jahrAbfrage(uebersicht)
    const ziel =
      id === null
        ? `/api/mietverhaeltnisse${angefragt}`
        : `/api/mietverhaeltnisse/${id}${angefragt}`
    if (await aendere(() => sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function beenden(id: number, ende: string): Promise<void> {
    const ziel = `/api/mietverhaeltnisse/${id}/ende${jahrAbfrage(uebersicht)}`
    if (await aendere(() => sendeAnfrage(ziel, 'PUT', { ende }))) schliessen()
  }

  function loeschen(mietverhaeltnis: Periodenmietverhaeltnis): void {
    if (!confirm(`Das Mietverhältnis mit „${mietverhaeltnis.mieter.name}" löschen?`)) return
    void aendere(() =>
      sendeAnfrage(`/api/mietverhaeltnisse/${mietverhaeltnis.id}${jahrAbfrage(uebersicht)}`, 'DELETE'),
    )
  }

  const kopf = (
    <Seitenkopf
      titel="Mieter & Zeiträume"
      erklaerung="Je Einheit die Mieter, ihre Zeiträume und Vorauszahlungen — die Grundlage der Betriebskostenabrechnung. Nicht jede Einheit ist vermietet."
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

  const einheiten = uebersicht.jeEinheit.map((zeile) => zeile.einheit)

  return (
    <>
      {kopf}

      <div className="knopfreihe">
        <button
          type="button"
          className="leise"
          disabled={eigenschaften.speichert}
          onClick={eigenschaften.ausblenden}
        >
          Vermietungsbereich ausblenden
        </button>
      </div>

      <Periodenauswahl
        jahr={uebersicht.jahr}
        jahre={uebersicht.jahre}
        gewaehlt={jahr}
        waehlen={setJahr}
      />

      <Ueberschneidungshinweis uebersicht={uebersicht} />

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Ein Mietverhältnis wird für eine Periode
          abgerechnet — legen Sie im Bereich Verteilung zuerst eine an.
        </p>
      ) : (
        uebersicht.jeEinheit.map((zeile) => (
          <Einheitskarte
            key={zeile.einheit.id}
            zeile={zeile}
            erfassen={() =>
              bearbeite({
                art: 'mietverhaeltnis',
                mietverhaeltnis: null,
                einheitId: zeile.einheit.id,
              })
            }
            aendern={(mietverhaeltnis) =>
              bearbeite({ art: 'mietverhaeltnis', mietverhaeltnis, einheitId: null })
            }
            beenden={(mietverhaeltnis) => bearbeite({ art: 'beendigung', mietverhaeltnis })}
            loeschen={loeschen}
          />
        ))
      )}

      {uebersicht.jahr !== null && einheiten.length === 0 && (
        <p role="status">
          Ein Mietverhältnis gehört zu einer Einheit. Legen Sie im Bereich Einheiten zuerst eine an.
        </p>
      )}

      {bearbeitung?.art === 'mietverhaeltnis' && (
        <Dialog
          titel={
            bearbeitung.mietverhaeltnis === null ? 'Neues Mietverhältnis' : 'Mietverhältnis ändern'
          }
          hinweis={hinweis}
          schliessen={schliessen}
        >
          <MietverhaeltnisFormular
            mietverhaeltnis={bearbeitung.mietverhaeltnis}
            einheiten={einheiten}
            jahr={uebersicht.jahr}
            vorgabeEinheitId={bearbeitung.einheitId}
            speichern={(eingabe) => speichern(bearbeitung.mietverhaeltnis?.id ?? null, eingabe)}
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {bearbeitung?.art === 'beendigung' && (
        <Dialog titel="Mietverhältnis beenden" hinweis={hinweis} schliessen={schliessen}>
          <Beendigungsformular
            mietverhaeltnis={bearbeitung.mietverhaeltnis}
            beenden={(ende) => beenden(bearbeitung.mietverhaeltnis.id, ende)}
            abbrechen={schliessen}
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

/**
 * Was auf einer Einheit in der Periode bestand.
 *
 * Je Einheit eine Karte und nicht eine gemeinsame Tabelle: die Frage, um
 * derentwillen die Seite geöffnet wird, ist die nach einer Wohnung — und der
 * Mieterwechsel im laufenden Jahr ist nur zu sehen, wenn beide Mietverhältnisse
 * untereinanderstehen.
 */
function Einheitskarte(eigenschaften: {
  zeile: Einheitsvermietung
  erfassen: () => void
  aendern: (mietverhaeltnis: Periodenmietverhaeltnis) => void
  beenden: (mietverhaeltnis: Periodenmietverhaeltnis) => void
  loeschen: (mietverhaeltnis: Periodenmietverhaeltnis) => void
}) {
  const { einheit, mietverhaeltnisse } = eigenschaften.zeile

  return (
    <div className="karte">
      <table>
        <caption>
          {einheit.bezeichnung} — Eigentümer: {einheit.eigentuemer.name}
        </caption>
        <thead>
          <tr>
            <th scope="col">Mieter</th>
            <th scope="col">Zeitraum</th>
            <th scope="col" className="zahl">
              Tage
            </th>
            <th scope="col" className="zahl">
              Personen
            </th>
            <th scope="col" className="zahl">
              Betriebskosten je Monat
            </th>
            <th scope="col" className="zahl">
              Heizkosten je Monat
            </th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Bearbeiten</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {mietverhaeltnisse.map((eintrag) => (
            <tr key={eintrag.id}>
              <td>{eintrag.mieter.name}</td>
              <td>
                {alsTag(eintrag.beginn)} bis {eintrag.ende === null ? 'offen' : alsTag(eintrag.ende)}
              </td>
              <td className="zahl">{eintrag.nutzungszeitraum.tage}</td>
              <td className="zahl">{eintrag.personenzahl}</td>
              <td className="zahl">
                {alsEuro(eintrag.betriebskostenvorauszahlungMonatlichCent)}
              </td>
              <td className="zahl">{alsEuro(eintrag.heizkostenvorauszahlungMonatlichCent)}</td>
              <td>
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.aendern(eintrag)}
                >
                  Ändern
                </button>{' '}
                {eintrag.ende === null && (
                  <button
                    type="button"
                    className="leise"
                    onClick={() => eigenschaften.beenden(eintrag)}
                  >
                    Beenden
                  </button>
                )}{' '}
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.loeschen(eintrag)}
                >
                  Löschen
                </button>
              </td>
            </tr>
          ))}
          {mietverhaeltnisse.length === 0 && (
            <tr>
              <td colSpan={7} className="leer">
                Nicht vermietet.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="knopfreihe">
        <button type="button" onClick={eigenschaften.erfassen}>
          Mietverhältnis erfassen
        </button>
      </div>
    </div>
  )
}

/**
 * Der Hinweis auf sich überschneidende Mietverhältnisse.
 *
 * Er steht über allem und weist keine Eingabe ab: dieselbe Wohnung zweimal
 * zugleich vermietet ist ein Erfassungsfehler, den die verwaltende Person
 * berichtigen soll — und nicht einer, der ihr die zweite Eingabe wegnimmt. Er
 * gilt für den ganzen Bestand und nicht nur für die gezeigte Periode: ein
 * Fehler in einem Jahr, das niemand ansieht, fiele sonst nie auf.
 */
function Ueberschneidungshinweis(eigenschaften: { uebersicht: Mietverhaeltnisuebersicht }) {
  const { ueberschneidungen, jeEinheit } = eigenschaften.uebersicht
  if (ueberschneidungen.length === 0) return null

  // Der Rückfall auf die Kennung greift, solange keine Wirtschaftsperiode
  // angelegt ist: dann steht keine Einheit in der Aufstellung, ein erfasster
  // Fehler aber sehr wohl — und er soll auch dann zu lesen sein.
  const bezeichnung = (einheitId: number): string =>
    jeEinheit.find((zeile) => zeile.einheit.id === einheitId)?.einheit.bezeichnung ??
    `Einheit ${einheitId}`

  return (
    <div className="karte">
      <p className="abweichung" role="status">
        Zwei Mietverhältnisse bestehen gleichzeitig auf derselben Einheit. Solange das so bleibt,
        geht die Aufteilung der Kosten auf die Nutzungszeiträume nicht auf.
      </p>
      <ul>
        {ueberschneidungen.map((ueberschneidung) => (
          <li key={ueberschneidung.mietverhaeltnisIds.join('-')}>
            {bezeichnung(ueberschneidung.einheitId)}: ab {alsTag(ueberschneidung.von)}
            {ueberschneidung.bis === null ? ' (beide offen)' : ` bis ${alsTag(ueberschneidung.bis)}`}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Setzt den letzten Tag eines Mietverhältnisses — und rührt nichts sonst an. */
function Beendigungsformular(eigenschaften: {
  mietverhaeltnis: Periodenmietverhaeltnis
  beenden: (ende: string) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [ende, setEnde] = useState(eigenschaften.mietverhaeltnis.nutzungszeitraum.bis)

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          void eigenschaften.beenden(ende)
        }}
      >
        <fieldset className="blank">
          <p className="nebenbei">
            {eigenschaften.mietverhaeltnis.mieter.name}, seit dem{' '}
            {alsTag(eigenschaften.mietverhaeltnis.beginn)}.
          </p>
          <Feld
            beschriftung="Letzter Tag"
            wert={ende}
            aendern={setEnde}
            art="datum"
            breite="mittel"
          />
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={ende === '' || eigenschaften.gesperrt}
          >
            {eigenschaften.gesperrt ? 'Speichert …' : 'Beenden'}
          </button>
          <button type="button" onClick={eigenschaften.abbrechen} disabled={eigenschaften.gesperrt}>
            Abbrechen
          </button>
        </div>
      </form>
      {eigenschaften.gesperrt && <Ladezeichen />}
    </div>
  )
}
