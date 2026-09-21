import { useEffect, useState } from 'react'

import type {
  Einheitsheizkosten,
  Heizkostenuebersicht,
  Heizkostenzeitraum,
  Heizkostenziel,
  VerwaisterHeizkostenbetrag,
} from '../vermietung/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { jahrAbfrage, sendeAnfrage, type Heizkostenantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

/**
 * Die Heizkostenbeträge je Einheit und Nutzungszeitraum.
 *
 * Die Seite ist eine Übertragung und keine Rechnung: links die Zeiträume, die
 * das System aus den Mietverhältnissen kennt, rechts die Beträge, die auf dem
 * Dokument des Ablesedienstes stehen. Was dazwischen liegt — Zähler, Ablesung,
 * Grund- und Verbrauchskosten —, findet außerhalb dieses Programms statt.
 *
 * Deshalb steht die Gesamtsumme oben: sie ist der eine Griff, mit dem sich das
 * Übertragene gegen das Dokument prüfen lässt.
 */
export function HeizkostenSeite() {
  const [uebersicht, setUebersicht] = useState<Heizkostenuebersicht | null>(null)
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')
  const [bearbeitung, setBearbeitung] = useState<Heizkostenzeitraum | null>(null)
  const [hinweis, setHinweis] = useState('')
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Heizkostenantwort>(`/api/heizkosten${abfrage}`)
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Heizkostenbeträge konnten nicht geladen werden.'))
  }, [abfrage])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Fenster offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function aendere(auftrag: () => Promise<Heizkostenantwort>): Promise<boolean> {
    return (
      (await geschuetzt(async () => {
        setHinweis('')
        try {
          setUebersicht((await auftrag()).uebersicht)
          return true
        } catch (fehler) {
          setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
          return false
        }
      })) ?? false
    )
  }

  /** Wirkungslos, solange eine Anfrage läuft (siehe useSpeichernSperre). */
  function schliessen(): void {
    schliessenGesperrt(() => {
      setBearbeitung(null)
      setHinweis('')
    })
  }

  async function speichern(zeitraum: Heizkostenzeitraum, betragCent: number): Promise<void> {
    const pfad = `/api/heizkosten${jahrAbfrage(uebersicht)}`
    if (
      await aendere(() =>
        sendeAnfrage<Heizkostenantwort>(pfad, 'PUT', { ziel: zeitraum.ziel, betragCent }),
      )
    ) {
      schliessen()
    }
  }

  async function entfernen(ziel: Heizkostenziel): Promise<void> {
    const pfad = `/api/heizkosten${jahrAbfrage(uebersicht)}`
    if (await aendere(() => sendeAnfrage<Heizkostenantwort>(pfad, 'DELETE', { ziel }))) schliessen()
  }

  const kopf = (
    <Seitenkopf
      titel="Heizkosten"
      erklaerung="Die Beträge des Ablesedienstes, je Einheit und Nutzungszeitraum von Hand übertragen. Das System rechnet die Heizkostenverordnung nicht nach — es übernimmt, was auf dem Dokument steht."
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
      />

      {uebersicht.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Ein Heizkostenbetrag gehört zu einer Periode —
          legen Sie im Bereich Verteilung zuerst eine an.
        </p>
      ) : (
        <>
          <div className="karte">
            <p className="nebenbei">
              Erfasst für {uebersicht.jahr}: <strong>{alsEuro(uebersicht.summeCent)}</strong>. Weicht
              die Zahl von der Gesamtsumme des Ablesedienstes ab, fehlt ein Betrag oder ist einer
              falsch übertragen.
              {uebersicht.offeneZeitraeume > 0 &&
                ` ${uebersicht.offeneZeitraeume} Zeiträume tragen noch keinen Betrag — ein Betrag von 0 € ist eine Angabe, ein fehlender ist keine.`}
            </p>
          </div>

          <Verwaistenhinweis
            betraege={uebersicht.verwaisteBetraege}
            entfernen={(ziel) => void entfernen(ziel)}
          />

          {uebersicht.jeEinheit.map((zeile) => (
            <Einheitskarte
              key={zeile.einheit.id}
              zeile={zeile}
              erfassen={setBearbeitung}
            />
          ))}

          {uebersicht.jeEinheit.length === 0 && (
            <p role="status">
              Ein Heizkostenbetrag gehört zu einer Einheit. Legen Sie im Bereich Einheiten zuerst
              eine an.
            </p>
          )}
        </>
      )}

      {bearbeitung !== null && (
        <Dialog titel="Heizkostenbetrag" hinweis={hinweis} schliessen={schliessen}>
          <Betragsformular
            zeitraum={bearbeitung}
            speichern={(betragCent) => speichern(bearbeitung, betragCent)}
            entfernen={() => entfernen(bearbeitung.ziel)}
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
 * Die Zeiträume einer Einheit, jeder mit seinem Betrag.
 *
 * Je Einheit eine Karte wie bei den Mietverhältnissen: bei einem Mieterwechsel
 * liefert der Ablesedienst zwei Beträge für dieselbe Wohnung, und sie gehören
 * untereinander.
 */
function Einheitskarte(eigenschaften: {
  zeile: Einheitsheizkosten
  erfassen: (zeitraum: Heizkostenzeitraum) => void
}) {
  const { einheit, zeitraeume, summeCent } = eigenschaften.zeile

  return (
    <div className="karte">
      <table>
        <caption>
          {einheit.bezeichnung} — Eigentümer: {einheit.eigentuemer.name}
        </caption>
        <thead>
          <tr>
            <th scope="col">Nutzung</th>
            <th scope="col">Zeitraum</th>
            <th scope="col" className="zahl">
              Tage
            </th>
            <th scope="col" className="zahl">
              Heizkosten
            </th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Bearbeiten</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {zeitraeume.map((zeitraum) => (
            <tr key={schluessel(zeitraum)}>
              <td>{zeitraum.mieter?.name ?? 'Ohne Mietverhältnis'}</td>
              <td>
                {alsTag(zeitraum.von)} bis {alsTag(zeitraum.bis)}
                {zeitraum.unterbrochen && (
                  <span className="nebenbei">
                    unterbrochen — nur die Tage ohne Mietverhältnis
                  </span>
                )}
              </td>
              <td className="zahl">{zeitraum.tage}</td>
              <td className="zahl">
                {zeitraum.betragCent === null ? (
                  <span className="nebenbei">nicht erfasst</span>
                ) : (
                  alsEuro(zeitraum.betragCent)
                )}
              </td>
              <td>
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.erfassen(zeitraum)}
                >
                  {zeitraum.betragCent === null ? 'Erfassen' : 'Ändern'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Summe der Einheit</td>
            <td className="zahl">{alsEuro(summeCent)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/**
 * Beträge, deren Zeitraum es in der Periode nicht mehr gibt.
 *
 * Er steht über allem, wie der Überschneidungshinweis der Mietverhältnisse:
 * eine nachträglich verschobene Mietzeit lässt einen erfassten Betrag ohne
 * Zeile zurück, und in keiner Summe zu stehen ist genau das, was an ihm
 * gefährlich ist. Entfernen ist der eine Handgriff, der ihn auflöst — den
 * Betrag neu zu erfassen ist danach die Sache der verwaltenden Person.
 */
function Verwaistenhinweis(eigenschaften: {
  betraege: readonly VerwaisterHeizkostenbetrag[]
  entfernen: (ziel: Heizkostenziel) => void
}) {
  if (eigenschaften.betraege.length === 0) return null

  return (
    <div className="karte">
      <p className="abweichung" role="status">
        Für diese Beträge gibt es in der Periode keinen Zeitraum mehr — ein Mietverhältnis wurde
        nachträglich verschoben. Sie gehen in keine Summe ein.
      </p>
      <ul>
        {eigenschaften.betraege.map((betrag) => (
          <li key={schluessel(betrag)}>
            {betrag.ziel.art === 'mietverhaeltnis'
              ? `Mietverhältnis ${betrag.ziel.mietverhaeltnisId}`
              : `Einheit ${betrag.ziel.einheitId}`}
            : {alsEuro(betrag.betragCent)}{' '}
            <button
              type="button"
              className="leise"
              onClick={() => eigenschaften.entfernen(betrag.ziel)}
            >
              Entfernen
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Ob der Ablesedienst in Rechnung stellt oder gutschreibt. */
type Art = 'betrag' | 'gutschrift'

/**
 * Der eine Betrag eines Zeitraums.
 *
 * Das Entfernen steht daneben und ist nicht dasselbe wie eine Null: null Euro
 * ist eine Angabe des Ablesedienstes, ein entfernter Betrag ist keine — und
 * nach einem Fehlgriff in die falsche Zeile ist genau das gemeint.
 *
 * Die Gutschrift ist eine Art und keine Rechenoperation, wie überall in dieser
 * Oberfläche: wer eine gutgeschriebene Summe überträgt, denkt „12 € gutgeschrieben"
 * und nicht „minus 1200".
 */
function Betragsformular(eigenschaften: {
  zeitraum: Heizkostenzeitraum
  speichern: (betragCent: number) => Promise<void>
  entfernen: () => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { zeitraum } = eigenschaften
  const [art, setArt] = useState<Art>(
    zeitraum.betragCent !== null && zeitraum.betragCent < 0 ? 'gutschrift' : 'betrag',
  )
  const [betrag, setBetrag] = useState<number | null>(Math.abs(zeitraum.betragCent ?? 0))

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (betrag === null) return
          void eigenschaften.speichern(art === 'gutschrift' ? -betrag : betrag)
        }}
      >
        <fieldset className="blank">
          <p className="nebenbei">
            {zeitraum.mieter?.name ?? 'Ohne Mietverhältnis'} — {alsTag(zeitraum.von)} bis{' '}
            {alsTag(zeitraum.bis)}, {zeitraum.tage} Tage
            {zeitraum.unterbrochen ? ' (unterbrochen)' : ''}.
          </p>

          <label className="kurz">
            Art
            <select value={art} onChange={(ereignis) => setArt(ereignis.target.value as Art)}>
              <option value="betrag">Betrag</option>
              <option value="gutschrift">Gutschrift</option>
            </select>
          </label>

          <Zahlenfeld
            beschriftung="Heizkosten in €"
            wert={betrag}
            aendern={setBetrag}
            nachkommastellen={2}
            breite="mittel"
          />

          {/*
            Ein Hinweis und keine Sperre: für eine Gutschrift von zwölf Euro acht
            berichtigte Abrechnungen zu verschicken, ist unverhältnismäßig, und
            gesetzliche Regeln sind in diesem Modell Voreinstellungen und keine
            Invarianten.
          */}
          {art === 'gutschrift' && (
            <p className="nebenbei" role="status">
              Gehört die Gutschrift in eine abgeschlossene Periode, ist deren Berichtigung der
              sauberere Weg: die Periode mit Begründung öffnen, den Betrag dort ändern, neu
              abschließen und die berichtigte Abrechnung verschicken. Hier erfasst, mindert sie die
              Kosten dieses Zeitraums — und bei einem Mieterwechsel die des falschen Mieters.
            </p>
          )}
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={betrag === null || eigenschaften.gesperrt}
          >
            {eigenschaften.gesperrt ? 'Speichert …' : 'Speichern'}
          </button>
          {zeitraum.betragCent !== null && (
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

/** Der beständige Schlüssel einer Zeile — das Ziel, dem ihr Betrag gehört. */
function schluessel(zeile: { readonly ziel: Heizkostenziel }): string {
  return zeile.ziel.art === 'mietverhaeltnis'
    ? `mietverhaeltnis-${zeile.ziel.mietverhaeltnisId}`
    : `einheit-${zeile.ziel.einheitId}`
}
