import { useEffect, useState } from 'react'

import type {
  Betriebskostenabrechnung,
  BetriebskostenAusgabestand,
  Betriebskostenuebersicht,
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
import { jahrAbfrage, sendeAnfrage, type Betriebskostenantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { Zahlenfeld } from './Feld.tsx'
import { useFormular } from './formular.ts'
import { Ladezeichen } from './Ladezeichen.tsx'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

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
  // Leer heißt „die jüngste abgeschlossene Periode" — welche das ist, weiß die
  // Anwendung.
  const [jahr, setJahr] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Betriebskostenantwort>(`/api/betriebskosten${abfrage}`)
      .then((antwort) => {
        melde('')
        uebernimm(antwort.uebersicht)
      })
      .catch((fehler: unknown) =>
        melde(
          fehler instanceof Error
            ? fehler.message
            : 'Die Betriebskostenabrechnungen konnten nicht berechnet werden.',
        ),
      )
  }, [abfrage, melde, uebernimm])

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

  const kopf = (
    <Seitenkopf
      titel="Betriebskosten"
      erklaerung="Was ein Mieter für eine abgeschlossene Wirtschaftsperiode schuldet oder zurückbekommt. Nicht verbrauchsabhängige Kosten werden nach Tagen geteilt; Verbrauchskosten nach den direkt erfassten Mengen aller Nutzungen der Einheit."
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
          Noch keine Wirtschaftsperiode abgeschlossen. Eine Betriebskostenabrechnung entsteht erst
          danach — sonst beruhte sie auf vorläufigen Zahlen.
        </p>
      ) : (
        <>
          <div className="karte">
            <p className="nebenbei">
              Gerechnet aus Fassung {uebersicht.fassung} der Jahresabrechnung {uebersicht.jahr}.
              {uebersicht.offeneHeizkosten > 0 &&
                ` ${uebersicht.offeneHeizkosten} Abrechnungen warten noch auf einen Heizkostenbetrag — bis dahin fehlt in ihnen die Hälfte.`}
              {uebersicht.offeneVerbrauchsabrechnungen > 0 &&
                ` ${uebersicht.offeneVerbrauchsabrechnungen} Abrechnungen bleiben wegen fehlender oder abweichender Nutzungsmengen Entwürfe.`}
              {' '}
              {geleisteteWerte(uebersicht.abrechnungen)} von{' '}
              {uebersicht.abrechnungen.length * 2} Vorauszahlungen sind als geleistete erfasst; für
              die übrigen gilt die vereinbarte aus dem Mietvertrag.
            </p>
          </div>

          <Ueberschneidungshinweis uebersicht={uebersicht} />

          <Verwaistenhinweis
            betraege={uebersicht.verwaisteVorauszahlungen}
            entfernen={(eintrag) => void entfernen(eintrag.mietverhaeltnisId, eintrag.art)}
          />

          {uebersicht.abrechnungen.map((abrechnung) => (
            <Abrechnungskarte
              key={abrechnung.mietverhaeltnis.id}
              abrechnung={abrechnung}
              ausgabestaende={uebersicht.ausgabestaende.filter(
                (stand) => stand.mietverhaeltnisId === abrechnung.mietverhaeltnis.id,
              )}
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

function verbrauchsstatusText(status: Betriebskostenabrechnung['positionen'][number]['verbrauchsstatus']): string {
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
  ausgabestaende: readonly BetriebskostenAusgabestand[]
  dokumentGesperrt: boolean
  erfassen: (art: Vorauszahlungsart) => void
}) {
  const { abrechnung } = eigenschaften
  const { mietverhaeltnis, einheit } = abrechnung
  const { nutzungszeitraum } = mietverhaeltnis
  const massstab = alsZeitanteil(nutzungszeitraum.tage, abrechnung.periodentage)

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
                {position.schluessel !== 'verbrauch' && <span className="nebenbei">{massstab}</span>}
                {position.betragCent === null && (
                  <span className="nebenbei abweichung">
                    {verbrauchsstatusText(position.verbrauchsstatus)}
                  </span>
                )}
              </td>
              <td className="zahl">
                {position.betragCent === null ? 'Entwurf' : alsEuro(position.betragCent)}
              </td>
            </tr>
          ))}
          <tr>
            <td>Heizkosten</td>
            <td className="zahl nebenbei">nach Ablesedienst</td>
            <td className="nebenbei">für den Nutzungszeitraum abgelesen</td>
            <td className="zahl">
              {abrechnung.heizkostenCent === null ? (
                <span className="abweichung">nicht erfasst</span>
              ) : (
                alsEuro(abrechnung.heizkostenCent)
              )}
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Kosten insgesamt</td>
            <td className="zahl">
              {abrechnung.positionen.some((position) => position.betragCent === null)
                ? 'Entwurf'
                : alsEuro(abrechnung.kostenCent)}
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
              className={`zahl ${abrechnung.positionen.some((position) => position.betragCent === null) ? '' : betragsklasse(abrechnung.saldoCent)}`}
            >
              {abrechnung.positionen.some((position) => position.betragCent === null)
                ? 'Entwurf'
                : alsAbrechnungsspitze(abrechnung.saldoCent)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/*
        Das Dokument entsteht nur vollständig: ohne Heizkostenbetrag oder
        Verbrauchsanteil verschwiege sein Saldo Aufwand. Der Knopf steht deshalb
        gar nicht erst da — mit der Auskunft, was fehlt, statt einer Fehlermeldung.
      */}
      {abrechnung.positionen.some((position) => position.betragCent === null) ? (
        <p role="status" className="abweichung">
          Das Dokument bleibt ein Entwurf, bis die Verbrauchsmengen stimmen. Prüfen Sie die Mengen
          im Bereich „Mieter &amp; Zeiträume“.
        </p>
      ) : abrechnung.heizkostenCent === null ? (
        <p className="nebenbei">
          Ein Dokument entsteht erst mit dem Heizkostenbetrag dieses Nutzungszeitraums — bitte im
          Bereich Heizkosten übertragen. Wo keine Heizkosten anfallen, ist null Euro die Angabe.
        </p>
      ) : eigenschaften.dokumentGesperrt ? (
        <p className="nebenbei abweichung">
          Wegen einer überschneidenden Nutzung ist kein endgültiges Dokument möglich. Korrigieren Sie
          den Zeitraum im Bereich „Mieter &amp; Zeiträume“.
        </p>
      ) : (
        <>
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
          {eigenschaften.ausgabestaende.length > 0 && (
            <details>
              <summary>Gespeicherte Ausgabestände ({eigenschaften.ausgabestaende.length})</summary>
              <ul>
                {eigenschaften.ausgabestaende.map((stand) => (
                  <li key={stand.nummer}>
                    <a
                      href={`/api/dokumente/betriebskostenabrechnung/${mietverhaeltnis.id}?jahr=${abrechnung.jahr}&ausgabestand=${stand.nummer}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      PDF · Ausgabestand {stand.nummer}
                    </a>
                    <span className="nebenbei">
                      {' '}
                      · Fassung {stand.fassung} · erstellt am {alsTag(stand.erstelltAm.slice(0, 10))}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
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
