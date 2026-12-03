import { useEffect, useState } from 'react'

import type {
  Einheitsverbrauchsaufteilung,
  Einheitsvermietung,
  Mietverhaeltnis,
  MietverhaeltnisEingabe,
  Mietverhaeltnisuebersicht,
  Periodenmietverhaeltnis,
  VerbrauchsmengeJeNutzungEingabe,
  VerbrauchspositionAufteilung,
} from '../vermietung/anwendung.ts'
import { istSichereDezimalsumme, leseDezimalmenge } from '../eingaben/dezimal.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import {
  jahrAbfrage,
  sendeAnfrage,
  type Mietverhaeltnisantwort,
  type Verbrauchsaufteilungsantwort,
} from './api.ts'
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
  const [verbrauch, setVerbrauch] = useState<readonly Einheitsverbrauchsaufteilung[] | null>(null)
  const [verbrauchFassung, setVerbrauchFassung] = useState<number | null>(null)
  const [verbrauchAbgeschlossen, setVerbrauchAbgeschlossen] = useState(false)
  const [verbrauchsHinweis, setVerbrauchsHinweis] = useState('')
  const [verbrauchSpeichert, setVerbrauchSpeichert] = useState(false)
  const [verbrauchLadeStand, setVerbrauchLadeStand] = useState(0)

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`
  const verbrauchJahr = jahr === '' ? uebersicht?.jahr : Number(jahr)
  const verbrauchAbfrage = verbrauchJahr === null || verbrauchJahr === undefined
    ? ''
    : `?jahr=${verbrauchJahr}`

  useEffect(() => {
    void sendeAnfrage<Mietverhaeltnisantwort>(`/api/mietverhaeltnisse${abfrage}`)
      .then((antwort) => uebernimm(antwort.uebersicht))
      .catch(() => melde('Die Mietverhältnisse konnten nicht geladen werden.'))
  }, [abfrage, melde, uebernimm])

  useEffect(() => {
    if (uebersicht === null) return
    let aktuell = true
    setVerbrauch(null)
    setVerbrauchFassung(null)
    setVerbrauchAbgeschlossen(false)
    setVerbrauchsHinweis('')
    void sendeAnfrage<Verbrauchsaufteilungsantwort>('/api/verbrauchsmengen' + verbrauchAbfrage)
      .then((antwort) => {
        if (!aktuell) return
        setVerbrauch(antwort.uebersicht.jeEinheit)
        setVerbrauchFassung(antwort.uebersicht.fassung)
        setVerbrauchAbgeschlossen(antwort.uebersicht.abgeschlossen)
        setVerbrauchsHinweis('')
      })
      .catch((fehler: unknown) => {
        if (!aktuell) return
        setVerbrauch(null)
        setVerbrauchsHinweis(
          fehler instanceof Error
            ? fehler.message
            : 'Die Verbrauchsmengen konnten nicht geladen werden.',
        )
      })
    return () => {
      aktuell = false
    }
  }, [uebersicht, verbrauchAbfrage, verbrauchLadeStand])

  async function speichern(id: number | null, eingabe: MietverhaeltnisEingabe): Promise<void> {
    const angefragt = jahrAbfrage(uebersicht)
    const ziel =
      id === null
        ? `/api/mietverhaeltnisse${angefragt}`
        : `/api/mietverhaeltnisse/${id}${angefragt}`
    if (await aendere(() => sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function verbrauchsmengenSpeichern(
    einheitId: number,
    position: VerbrauchspositionAufteilung,
    mengen: readonly VerbrauchsmengeJeNutzungEingabe[],
  ): Promise<void> {
    if (verbrauchSpeichert || verbrauchJahr === null || verbrauchJahr === undefined) return
    setVerbrauchSpeichert(true)
    setVerbrauchsHinweis('')
    try {
      const antwort = await sendeAnfrage<Verbrauchsaufteilungsantwort>(
        `/api/verbrauchsmengen?jahr=${verbrauchJahr}`,
        'PUT',
        { kostenartId: position.kostenartId, einheitId, mengen },
      )
      setVerbrauch(antwort.uebersicht.jeEinheit)
      setVerbrauchFassung(antwort.uebersicht.fassung)
      setVerbrauchAbgeschlossen(antwort.uebersicht.abgeschlossen)
    } catch (fehler) {
      setVerbrauchsHinweis(
        fehler instanceof Error ? fehler.message : 'Die Verbrauchsmengen konnten nicht gespeichert werden.',
      )
    } finally {
      setVerbrauchSpeichert(false)
    }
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

      {verbrauchsHinweis !== '' && (
        <div role="status" className="abweichung">
          <p>{verbrauchsHinweis}</p>
          <button
            type="button"
            className="leise"
            onClick={() => setVerbrauchLadeStand((stand) => stand + 1)}
          >
            Erneut laden
          </button>
        </div>
      )}

      {uebersicht.jahr !== null && verbrauch === null && verbrauchsHinweis === '' && (
        <p role="status">Verbrauchsmengen werden geladen …</p>
      )}

      {uebersicht.jahr !== null && !verbrauchAbgeschlossen && verbrauch !== null && (
        <p role="status" className="nebenbei">
          Verbrauchsmengen werden nach dem Abschluss der Gemeinschaftsabrechnung für {uebersicht.jahr}{' '}
          aus dem eingefrorenen Jahresverbrauch erfasst.
        </p>
      )}

      {verbrauchAbgeschlossen && verbrauchFassung !== null && (
        <p className="nebenbei">
          Direktverbrauch je Nutzung zur Gemeinschaftsfassung {verbrauchFassung}. Die Mengen werden
          gegen den eingefrorenen Jahresverbrauch der jeweiligen Einheit geprüft.
        </p>
      )}

      {verbrauchAbgeschlossen &&
        verbrauch !== null &&
        verbrauch.length > 0 &&
        verbrauch.every((zeile) => zeile.positionen.length === 0) && (
          <p role="status">
            In dieser Gemeinschaftsfassung gibt es keine Verbrauchskostenarten. Nicht verbrauchsabhängige
            Positionen werden weiterhin nach Tagen aufgeteilt.
          </p>
        )}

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
            verbrauch={verbrauch?.find((eintrag) => eintrag.einheit.id === zeile.einheit.id)}
            speichernVerbrauch={(position, mengen) =>
              verbrauchsmengenSpeichern(zeile.einheit.id, position, mengen)
            }
            verbrauchSpeichert={verbrauchSpeichert}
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
  verbrauch?: Einheitsverbrauchsaufteilung
  erfassen: () => void
  aendern: (mietverhaeltnis: Periodenmietverhaeltnis) => void
  beenden: (mietverhaeltnis: Periodenmietverhaeltnis) => void
  loeschen: (mietverhaeltnis: Periodenmietverhaeltnis) => void
  speichernVerbrauch: (
    position: VerbrauchspositionAufteilung,
    mengen: readonly VerbrauchsmengeJeNutzungEingabe[],
  ) => void
  verbrauchSpeichert: boolean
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
              <td colSpan={6} className="leer">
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

      {eigenschaften.verbrauch?.positionen.map((position) => (
        <Nutzungsverbrauchsformular
          key={
            position.kostenartId +
            '/' +
            position.nutzungen.map((nutzung) => zielkennung(nutzung.ziel)).join('/')
          }
          position={position}
          speichern={(mengen) => eigenschaften.speichernVerbrauch(position, mengen)}
          gesperrt={eigenschaften.verbrauchSpeichert}
        />
      ))}
    </div>
  )
}

/** Die Mengen einer Verbrauchskostenart über alle Nutzungen dieser Einheit. */
function Nutzungsverbrauchsformular(eigenschaften: {
  position: VerbrauchspositionAufteilung
  speichern: (mengen: readonly VerbrauchsmengeJeNutzungEingabe[]) => void
  gesperrt: boolean
}) {
  const { position } = eigenschaften
  const [mengen, setMengen] = useState(
    () => new Map(position.nutzungen.map((nutzung) => [zielkennung(nutzung.ziel), nutzung.menge ?? ''])),
  )
  const leseergebnisse = position.nutzungen.map((nutzung) => {
    const text = mengen.get(zielkennung(nutzung.ziel)) ?? ''
    return {
      nutzung,
      text,
      ergebnis: text.trim() === '' ? null : leseDezimalmenge(text, position.dezimalstellen),
    }
  })
  const fehlerhafte = leseergebnisse.filter(
    ({ ergebnis }) => ergebnis !== null && ergebnis.fehler !== null,
  )
  const summeSicher = istSichereDezimalsumme(
    leseergebnisse.map(({ ergebnis }) =>
      ergebnis === null || ergebnis.fehler !== null ? null : ergebnis.menge,
    ),
  )
  const einzelneJahresmenge =
    position.status === 'vollstaendig' &&
    position.nutzungen.length === 1 &&
    position.nutzungen[0]?.herkunft === 'jahresmenge'
  const keinBetragZuVerteilen =
    position.einheitsbetragCent === 0 &&
    position.status === 'vollstaendig' &&
    position.nutzungen.every((nutzung) => nutzung.herkunft === 'nicht-erforderlich')

  return (
    <section>
      <h2>{position.bezeichnung} — direkt verbrauchte Mengen</h2>
      <p className="nebenbei">
        Jahresverbrauch dieser Einheit: {position.einheitsmenge ?? 'nicht erfasst'} {position.masseinheit}.
        {' '}
        {position.summeNutzungsmengen === null
          ? 'Die Summe der Nutzungsmengen ist noch offen.'
          : 'Erfasste Nutzungssumme: ' + position.summeNutzungsmengen + ' ' + position.masseinheit + '.'}
      </p>
      {position.status !== 'vollstaendig' && (
        <p role="status" className="abweichung">
          {verbrauchsstatusText(position.status)}
        </p>
      )}
      {position.widerspruechlicheMengen.length > 0 && (
        <ul>
          {position.widerspruechlicheMengen.map((eintrag) => (
            <li key={zielkennung(eintrag.ziel) + '/' + eintrag.zugeordnetZuEinheitId}>
              {eintrag.ziel.art === 'mietverhaeltnis'
                ? 'Mietverhältnis ' + eintrag.ziel.mietverhaeltnisId
                : 'Nutzung der Einheit ' + eintrag.ziel.einheitId}
              : {eintrag.menge ?? 'keine Menge'} — gespeichert bei Einheit {eintrag.zugeordnetZuEinheitId}.
            </li>
          ))}
        </ul>
      )}
      {einzelneJahresmenge && (
        <p role="status">
          Der einzige Nutzungszeitraum umfasst das ganze Jahr. Die Jahresmenge wird als
          Nutzungsmenge übernommen: {position.nutzungen[0]?.menge} {position.masseinheit}.
          {' '}
          Anteil: {alsEuro(position.nutzungen[0]?.betragCent ?? 0)}.
        </p>
      )}
      {keinBetragZuVerteilen && (
        <p role="status">Der Einheitsbetrag beträgt 0 €. Für diese Position sind keine Nutzungsmengen nötig.</p>
      )}
      {!einzelneJahresmenge && !keinBetragZuVerteilen && (
        <form
          onSubmit={(ereignis) => {
            ereignis.preventDefault()
            if (fehlerhafte.length > 0 || !summeSicher) return
            eigenschaften.speichern(
              leseergebnisse.map(({ nutzung, text }) => ({
                ziel: nutzung.ziel,
                menge: text.trim() === '' ? null : text.trim(),
              })),
            )
          }}
        >
          <fieldset className="blank">
            <p className="nebenbei">
              Die Menge jeder Nutzung wird direkt erfasst. Bei mehreren Nutzungen werden keine
              Tagesanteile geschätzt. Die Summe muss dem eingefrorenen Jahresverbrauch entsprechen.
            </p>
            {leseergebnisse.map(({ nutzung, text, ergebnis }) => {
              const label = nutzung.mieter?.name ?? 'Eigentümer — Tage ohne Mietverhältnis'
              const lueckenhinweis = nutzung.unterbrochen ? ' · über mehrere Lücken' : ''
              const fehler = ergebnis !== null && ergebnis.fehler !== null
              const kennung = zielkennung(nutzung.ziel)
              const beschreibungsId = 'menge-' + position.kostenartId + '-' + kennung
              return (
                <label key={kennung} className="kurz">
                  {label}{lueckenhinweis} · {alsTag(nutzung.von)} bis {alsTag(nutzung.bis)} ({nutzung.tage} Tage)
                  <input
                    type="text"
                    inputMode="decimal"
                    value={text}
                    aria-invalid={fehler}
                    aria-describedby={beschreibungsId}
                    placeholder={
                      position.dezimalstellen === 0
                        ? '0'
                        : '0,' + '0'.repeat(position.dezimalstellen - 1) + '1'
                    }
                    onChange={(ereignis) =>
                      setMengen(new Map(mengen).set(kennung, ereignis.target.value))
                    }
                  />
                  <span
                    id={beschreibungsId}
                    className={fehler ? 'feldmeldung' : 'nebenbei'}
                  >
                    {fehler
                      ? dezimalfehlerText(ergebnis.fehler, position.dezimalstellen)
                      : position.masseinheit +
                        ' · Anteil ' +
                        (nutzung.betragCent === null ? 'noch offen' : alsEuro(nutzung.betragCent))}
                  </span>
                </label>
              )
            })}
          </fieldset>
          {!summeSicher && (
            <p role="status" className="feldmeldung">
              Die Nutzungssumme ist zu groß, um sie zuverlässig zu verteilen.
            </p>
          )}
          <div className="knopfreihe">
            <button
              type="submit"
              className="haupt"
              disabled={fehlerhafte.length > 0 || !summeSicher || eigenschaften.gesperrt}
            >
              {eigenschaften.gesperrt ? 'Speichert …' : 'Verbrauchsmengen speichern'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

function zielkennung(ziel: VerbrauchsmengeJeNutzungEingabe['ziel']): string {
  return ziel.art === 'mietverhaeltnis'
    ? 'mietverhaeltnis-' + ziel.mietverhaeltnisId
    : 'einheit-' + ziel.einheitId
}

function verbrauchsstatusText(status: VerbrauchspositionAufteilung['status']): string {
  if (status === 'summe-weicht-ab') return 'Die Nutzungssumme weicht vom eingefrorenen Jahresverbrauch ab.'
  if (status === 'nutzung-widerspruechlich') return 'Eine Menge fehlt, ist verwaist oder einer anderen Nutzung zugeordnet.'
  if (status === 'summe-zu-gross') return 'Die Nutzungssumme ist zu groß, um sie zuverlässig zu verteilen.'
  if (status === 'ohne-verteilbare-menge') return 'Es gibt keine positive Nutzungssumme für den Einheitsbetrag.'
  if (status === 'mengen-fehlen') return 'Für mindestens eine Nutzung fehlt eine Verbrauchsmenge.'
  return 'Die Mengen passen zum Jahresverbrauch.'
}

function dezimalfehlerText(
  fehler: 'ungueltig' | 'zu-genau' | 'zu-gross',
  dezimalstellen: number,
): string {
  if (fehler === 'zu-genau') return 'Höchstens ' + dezimalstellen + ' Nachkommastellen eingeben.'
  if (fehler === 'zu-gross') return 'Die Menge ist zu groß, um sie zuverlässig zu verteilen.'
  return 'Nicht negative Dezimalzahl ohne Tausendertrennzeichen eingeben.'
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
