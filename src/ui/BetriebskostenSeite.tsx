import { useEffect, useState } from 'react'

import type { Betriebskostenabrechnung, Betriebskostenuebersicht } from '../vermietung/anwendung.ts'
import { alsAbrechnungsspitze, alsEuro, alsTag, alsZeitanteil, schluesselwort } from './anzeige.ts'
import { sendeAnfrage, type Betriebskostenantwort } from './api.ts'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

/**
 * Die Betriebskostenabrechnungen einer abgeschlossenen Wirtschaftsperiode.
 *
 * Eine Seite, die nur zeigt: gerechnet wird aus dem, was anderswo erfasst ist —
 * die Kosten in der Gemeinschaft, die Mietverhältnisse und die
 * Heizkostenbeträge in der Vermietung. Wer hier eine Zahl für falsch hält,
 * ändert sie dort, wo sie herkommt.
 *
 * Zur Auswahl stehen nur abgeschlossene Perioden: eine Betriebskostenabrechnung
 * entsteht erst nach dem Abschluss, und eine offene Periode anzubieten hieße,
 * eine Auswahl anzubieten, die als Fehlermeldung endet.
 */
export function BetriebskostenSeite() {
  const [uebersicht, setUebersicht] = useState<Betriebskostenuebersicht | null>(null)
  // Leer heißt „die jüngste abgeschlossene Periode" — welche das ist, weiß die
  // Anwendung.
  const [jahr, setJahr] = useState('')
  const [hinweis, setHinweis] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Betriebskostenantwort>(`/api/betriebskosten${abfrage}`)
      .then((antwort) => {
        setHinweis('')
        setUebersicht(antwort.uebersicht)
      })
      .catch((fehler: unknown) =>
        setHinweis(
          fehler instanceof Error
            ? fehler.message
            : 'Die Betriebskostenabrechnungen konnten nicht berechnet werden.',
        ),
      )
  }, [abfrage])

  const kopf = (
    <Seitenkopf
      titel="Betriebskosten"
      erklaerung="Was ein Mieter für eine abgeschlossene Wirtschaftsperiode schuldet oder zurückbekommt. Sein Anteil folgt aus dem Betrag, den die Gemeinschaft auf seine Einheit verteilt hat — tagesanteilig auf die Zeit, in der er dort wohnte."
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
            </p>
          </div>

          {uebersicht.abrechnungen.map((abrechnung) => (
            <Abrechnungskarte key={abrechnung.mietverhaeltnis.id} abrechnung={abrechnung} />
          ))}

          {uebersicht.abrechnungen.length === 0 && (
            <p role="status">
              In {uebersicht.jahr} war keine Einheit vermietet. Eine Betriebskostenabrechnung
              braucht ein Mietverhältnis — erfassen Sie im Bereich Mietverhältnisse eines.
            </p>
          )}
        </>
      )}

      {hinweis !== '' && <p role="status">{hinweis}</p>}
    </>
  )
}

/**
 * Die Abrechnung eines Mietverhältnisses.
 *
 * Je Position stehen Einheitsbetrag, Maßstab und Mieteranteil nebeneinander:
 * erst alle drei zusammen machen die Zeile nachvollziehbar — der Anteil folgt
 * aus dem, was auf die Einheit entfiel, nach den Tagen dieses Mieters, und
 * nicht aus der Gesamtsumme der Gemeinschaft. Es sind dieselben drei Spalten
 * wie im erzeugten Dokument: was der Mieter liest, soll hier zu sehen sein.
 */
function Abrechnungskarte(eigenschaften: { abrechnung: Betriebskostenabrechnung }) {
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
                <span className="nebenbei">{massstab}</span>
              </td>
              <td className="zahl">{alsEuro(position.betragCent)}</td>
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
            <td className="zahl">{alsEuro(abrechnung.kostenCent)}</td>
          </tr>
          <tr>
            <td colSpan={3}>
              Vorauszahlungen ({alsEuro(abrechnung.betriebskostenvorauszahlungCent)} Betriebskosten,{' '}
              {alsEuro(abrechnung.heizkostenvorauszahlungCent)} Heizkosten)
            </td>
            <td className="zahl">{alsEuro(abrechnung.vorauszahlungenCent)}</td>
          </tr>
          <tr>
            <td colSpan={3}>Saldo</td>
            <td className="zahl">{alsAbrechnungsspitze(abrechnung.saldoCent)}</td>
          </tr>
        </tfoot>
      </table>

      {/*
        Das Dokument entsteht nur vollständig: ohne Heizkostenbetrag verschwiege
        sein Saldo den halben Aufwand. Der Knopf steht deshalb gar nicht erst da
        — mit der Auskunft, was fehlt, statt einer Fehlermeldung nach dem Klick.
      */}
      {abrechnung.heizkostenCent === null ? (
        <p className="nebenbei">
          Ein Dokument entsteht erst mit dem Heizkostenbetrag dieses Nutzungszeitraums — bitte im
          Bereich Heizkosten übertragen. Wo keine Heizkosten anfallen, ist null Euro die Angabe.
        </p>
      ) : (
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
      )}
    </div>
  )
}
