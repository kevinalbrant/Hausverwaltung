import { useEffect, useState } from 'react'

import type { Wirtschaftsplan } from '../gemeinschaft/anwendung.ts'
import {
  alsEuro,
  alsRueckstand,
  alsSchluesselwort,
  alsVerbrauchsmasstab,
  betragsklasse,
  postenschluessel,
  summe,
  unverteiltNachSchluessel,
} from './anzeige.ts'
import { jahrAbfrage, sendeAnfrage, type Wirtschaftsplanantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { useJahreskontext } from './Jahreskontext.tsx'
import { GeplanteKostenFormular } from './GeplanteKostenFormular.tsx'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import { Seitenkopf } from './Seitenkopf.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

/**
 * Der Wirtschaftsplan einer Wirtschaftsperiode.
 *
 * Erfasst wird hier nur eines: was je Kostenart geplant ist. Alles andere steht
 * da, weil es daraus folgt — der Vorschuss je Einheit nach den Umlageschlüsseln
 * derselben Periode und die Gegenüberstellung mit dem, was tatsächlich einging.
 *
 * Die letzte Tabelle ist der Grund, aus dem die Seite im Lauf des Jahres
 * geöffnet wird: sie sagt, wer im Rückstand ist, ohne dass dafür etwas gebucht
 * würde (ADR-0001). Verfolgt wird der Rückstand nicht — angezeigt.
 */
export function WirtschaftsplanSeite() {
  const [plan, setPlan] = useState<Wirtschaftsplan | null>(null)
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const { jahr } = useJahreskontext()
  const [bearbeitung, setBearbeitung] = useState(false)
  const [hinweis, setHinweis] = useState('')
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Wirtschaftsplanantwort>(`/api/wirtschaftsplan${abfrage}`)
      .then((antwort) => setPlan(antwort.plan))
      .catch(() => setHinweis('Der Wirtschaftsplan konnte nicht geladen werden.'))
  }, [abfrage])

  /**
   * Schließt das Fenster und nimmt den Hinweis mit, der zu ihm gehörte —
   * wirkungslos, solange eine Anfrage läuft (siehe useSpeichernSperre).
   */
  function schliessen(): void {
    schliessenGesperrt(() => {
      setBearbeitung(false)
      setHinweis('')
    })
  }

  /**
   * Die Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Formular offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function speichern(betraege: ReadonlyMap<number, number>): Promise<void> {
    await geschuetzt(async () => {
      setHinweis('')
      try {
        const antwort = await sendeAnfrage<Wirtschaftsplanantwort>(
          `/api/wirtschaftsplan${jahrAbfrage(plan)}`,
          'PUT',
          [...betraege].map(([kostenartId, betragCent]) => ({ kostenartId, betragCent })),
        )
        setPlan(antwort.plan)
        schliessen()
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
      }
    })
  }

  const kopf = (
    <Seitenkopf
      titel="Wirtschaftsplan"
      erklaerung="Was die kommende Wirtschaftsperiode kosten soll, welcher Vorschuss daraus auf jede Einheit entfällt — und wer gemessen daran im Rückstand ist."
    />
  )

  if (plan === null) {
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

      {plan.jahr !== null && !plan.vollstaendigkeit.vollstaendig && (
        <p role="status" className="abweichung">
          {vollstaendigkeitsmeldung(plan.vollstaendigkeit)}
        </p>
      )}
      {plan.jahr !== null && !plan.vorschussplanungVollstaendig && (
        <p role="status" className="abweichung">
          Rücklagen-Jahressumme, Rücklagen im Vorjahr oder deren Verteilung fehlen noch. Erfassen
          Sie die Planwerte auf der Seite „Rücklagen“, damit die Jahres- und Monatsbeträge vollständig
          berechnet werden können.
        </p>
      )}

      {plan.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Geplant wird über ein Kalenderjahr — legen Sie im
          Bereich Verteilung zuerst eines an.
        </p>
      ) : (
        <>
          <GeplanteKosten
            plan={plan}
            jahr={plan.jahr}
            erfassen={() => {
              setHinweis('')
              setBearbeitung(true)
            }}
          />
          <Vorschuesse plan={plan} jahr={plan.jahr} />
          <Rueckstaende plan={plan} jahr={plan.jahr} />
          <Dokumente plan={plan} jahr={plan.jahr} />
        </>
      )}

      {bearbeitung && (
        <Dialog
          titel={`Geplante Ausgaben und Einnahmen ${plan.jahr}`}
          hinweis={hinweis}
          schliessen={schliessen}
        >
          <GeplanteKostenFormular
            posten={plan.posten}
            speichern={speichern}
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {!bearbeitung && hinweis !== '' && (
        <p className="abweichung" role="status">
          {hinweis}
        </p>
      )}
    </>
  )
}

/**
 * Was für die Periode geplant ist, je Kostenart und mit dem Schlüssel, nach dem
 * es verteilt wird. Der Schlüssel steht daneben, aber ist hier nicht zu wählen:
 * er gehört der Verteilung, und zwei Orte, an denen dasselbe zu ändern wäre,
 * wären zwei Gelegenheiten für zwei verschiedene Stände.
 */
function GeplanteKosten(eigenschaften: {
  plan: Wirtschaftsplan
  jahr: number
  erfassen: () => void
}) {
  const { posten, kostenCent, ausgabenCent, einnahmenCent, verteiltCent, abgeschlossen } = eigenschaften.plan

  return (
    <div className="karte">
      <table>
        <caption>Geplante Ausgaben und Einnahmen {eigenschaften.jahr}</caption>
        <thead>
          <tr>
            <th scope="col">Kostenart</th>
            <th scope="col">Umlageschlüssel</th>
            <th scope="col" className="zahl">
              Geplant
            </th>
          </tr>
        </thead>
        <tbody>
          {posten.map((eintrag) => (
            <tr key={postenschluessel(eintrag)}>
              <td>{eintrag.bezeichnung}</td>
              <td>
                {alsSchluesselwort(eintrag.schluessel)}
                {eintrag.verbrauch !== null && eintrag.verbrauch !== undefined && (
                  <span className="nebenbei">{alsVerbrauchsmasstab(eintrag.verbrauch)}</span>
                )}
                {eintrag.schluessel === 'festeEurobetraege' && (
                  <span className="nebenbei">
                    {alsEuro(Math.abs(eintrag.zugeordnetCent))} zugeordnet
                    {eintrag.offenCent !== 0 &&
                      `, ${alsEuro(Math.abs(eintrag.offenCent))} offen`}
                  </span>
                )}
                {!eintrag.verteilbar &&
                  eintrag.schluessel !== null &&
                  eintrag.schluessel !== 'festeEurobetraege' &&
                  eintrag.betragCent !== 0 && (
                  <span className="nebenbei">{unverteiltNachSchluessel(eintrag.schluessel)}</span>
                )}
              </td>
              <td className="zahl">{alsEuro(eintrag.betragCent)}</td>
            </tr>
          ))}
          {posten.length === 0 && (
            <tr>
              <td colSpan={3} className="leer">
                Noch keine Kostenart erfasst. Geplant wird je Kostenart — legen Sie im Bereich
                Kostenarten zuerst eine an.
              </td>
            </tr>
          )}
        </tbody>
        {posten.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={2}>Ausgaben insgesamt</td>
              <td className="zahl">{alsEuro(ausgabenCent)}</td>
            </tr>
            <tr>
              <td colSpan={2}>Einnahmen insgesamt</td>
              <td className="zahl">{alsEuro(einnahmenCent)}</td>
            </tr>
            <tr>
              <td colSpan={2}>Nach Einnahmen aufzubringen</td>
              <td className="zahl">{alsEuro(kostenCent)}</td>
            </tr>
            {verteiltCent !== kostenCent && (
              <tr>
                <td colSpan={2}>Davon auf die Einheiten verteilt</td>
                <td className="zahl">{alsEuro(verteiltCent)}</td>
              </tr>
            )}
          </tfoot>
        )}
      </table>

      {abgeschlossen ? (
        <p className="nebenbei">
          Die Wirtschaftsperiode ist abgeschlossen — der Plan ist nur noch lesbar.
        </p>
      ) : (
        <div className="knopfreihe">
          <button
            type="button"
            className="haupt"
            disabled={posten.length === 0}
            onClick={eigenschaften.erfassen}
          >
              Planwerte erfassen
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Was jede Einheit nach dem Plan aufzubringen hat. Die Fußzeile zählt die
 * Vorschüsse zusammen: dort ist zu sehen, dass die Summe die geplanten Kosten
 * auf den Cent trifft.
 */
function Vorschuesse(eigenschaften: { plan: Wirtschaftsplan; jahr: number }) {
  const { jeEinheit, ruecklagenVerteilungVollstaendig } = eigenschaften.plan
  if (jeEinheit.length === 0) return null

  return (
    <div className="karte">
      <table aria-labelledby="wirtschaftsplan-vorschuesse-titel">
        <caption>
          <div className="einheiten-personen-titel">
            <h2 id="wirtschaftsplan-vorschuesse-titel">
              Vorschüsse je Einheit {eigenschaften.jahr}
            </h2>
            <span className="einheiten-personen-info">
              <span
                tabIndex={0}
                aria-label="Informationen zur Berechnung der Jahresvorschüsse"
                aria-describedby="wirtschaftsplan-vorschuesse-hinweis"
              >
                i
              </span>
              <p id="wirtschaftsplan-vorschuesse-hinweis" role="tooltip">
                Für jede Einheit werden die verteilten Ausgaben abzüglich der Einnahmen und der Jahresanteil an der
                Rücklage addiert. Der Rücklagenanteil folgt dem in „Verteilung“ gewählten Umlageschlüssel.
                Der Betrag ist ein Jahresvorschuss, kein Zahlungsplan.
              </p>
            </span>
          </div>
        </caption>
        <thead>
          <tr>
            <th scope="col">Einheit</th>
            <th scope="col" className="zahl">
              Vorschuss im Jahr
            </th>
          </tr>
        </thead>
        <tbody>
          {jeEinheit.map((eintrag) => (
            <tr key={eintrag.einheit.id}>
              <td>
                {eintrag.einheit.bezeichnung}
                <span className="nebenbei">{eintrag.einheit.eigentuemer.name}</span>
              </td>
              <td className="zahl">
                {!ruecklagenVerteilungVollstaendig
                  ? 'Noch offen'
                  : alsEuro(eintrag.vorschussCent)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Summe</td>
            <td className="zahl">
              {!ruecklagenVerteilungVollstaendig
                ? 'Noch offen'
                : alsEuro(summe(jeEinheit.map((eintrag) => eintrag.vorschussCent)))}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/**
 * Plan gegen Zahlungseingang, je Eigentümer — die Auskunft, um derentwillen
 * diese Seite im Lauf des Jahres geöffnet wird.
 *
 * Der Rückstand ist nichts Gebuchtes, sondern die Differenz zwischen dem
 * geplanten Vorschuss und dem, was tatsächlich einging (ADR-0001). Der Vorschuss
 * ist der des ganzen Jahres und nicht der bis heute fällige: eine zeitanteilige
 * Fälligkeit gäbe es nur mit einem Zahlungsplan, den dieses System nicht führt.
 */
function Rueckstaende(eigenschaften: { plan: Wirtschaftsplan; jahr: number }) {
  const { jeEigentuemer } = eigenschaften.plan
  const ruecklagenFehlen = !eigenschaften.plan.ruecklagenVerteilungVollstaendig

  return (
    <div className="karte">
      <table aria-labelledby="wirtschaftsplan-zahlungseingang-titel">
        <caption>
          <div className="einheiten-personen-titel">
            <h2 id="wirtschaftsplan-zahlungseingang-titel">
              Plan und Zahlungseingang {eigenschaften.jahr}
            </h2>
            <span className="einheiten-personen-info">
              <span
                tabIndex={0}
                aria-label="Informationen zu Plan und Zahlungseingang"
                aria-describedby="wirtschaftsplan-zahlungseingang-hinweis"
              >
                i
              </span>
              <p id="wirtschaftsplan-zahlungseingang-hinweis" role="tooltip">
                Verglichen wird der Vorschuss des ganzen Jahres mit allem, was bisher einging — eine
                zeitanteilige Fälligkeit kennt dieses Programm nicht. Eine Sollstellung entsteht
                daraus nicht: der Rückstand wird angezeigt, nicht verfolgt. Erstattungen zählt diese
                Aufstellung nicht mit: wer sein Guthaben zurückbekommt und danach voll zahlt, hat
                nichts versäumt. Die Zahlungssaldo zählt sie dagegen — deshalb kann die Spalte
                „Gezahlt" hier höher stehen als die Summe der Vorschüsse derselben Periode.
              </p>
            </span>
          </div>
        </caption>
        <thead>
          <tr>
            <th scope="col">Eigentümer</th>
            <th scope="col" className="zahl">
              Geplant
            </th>
            <th scope="col" className="zahl">
              Gezahlt
            </th>
            <th scope="col" className="zahl">
              Differenz
            </th>
          </tr>
        </thead>
        <tbody>
          {jeEigentuemer.map((zeile) => (
            <tr key={zeile.eigentuemer.id}>
              <td>
                {zeile.eigentuemer.name}
                {!zeile.hatEinheit && zeile.gezahltCent !== 0 && (
                  <span className="nebenbei">
                    Ihm gehört keine Einheit — dieser Zahlung steht kein Plan gegenüber.
                  </span>
                )}
              </td>
              <td className="zahl">{ruecklagenFehlen ? 'Noch offen' : alsEuro(zeile.geplantCent)}</td>
              <td className="zahl">{alsEuro(zeile.gezahltCent)}</td>
              <td className={`zahl ${ruecklagenFehlen ? '' : betragsklasse(zeile.differenzCent)}`}>
                {ruecklagenFehlen ? 'Noch offen' : alsRueckstand(zeile.differenzCent)}
              </td>
            </tr>
          ))}
          {jeEigentuemer.length === 0 && (
            <tr>
              <td colSpan={4} className="leer">
                Noch kein Eigentümer angelegt.
              </td>
            </tr>
          )}
        </tbody>
        {jeEigentuemer.length > 0 && (
          <tfoot>
            <tr>
              <td>Summe</td>
              <td className="zahl">
                {ruecklagenFehlen
                  ? 'Noch offen'
                  : alsEuro(summe(jeEigentuemer.map((zeile) => zeile.geplantCent)))}
              </td>
              <td className="zahl">
                {alsEuro(summe(jeEigentuemer.map((zeile) => zeile.gezahltCent)))}
              </td>
              <td className={`zahl ${ruecklagenFehlen ? '' : betragsklasse(summe(jeEigentuemer.map((zeile) => zeile.differenzCent)))}`}>
                {ruecklagenFehlen
                  ? 'Noch offen'
                  : alsRueckstand(summe(jeEigentuemer.map((zeile) => zeile.differenzCent)))}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Der Wirtschaftsplan je Eigentümer als PDF — der Brief, mit dem der Plan das
 * Haus verlässt.
 *
 * Anders als die Jahresabrechnung braucht er keine Fassung: er ist eine
 * Vorausschau und wird verschickt, bevor es etwas abzuschließen gäbe.
 *
 * Der Browser lädt das PDF direkt herunter; die Anwendungsoberfläche hält
 * keine eigene Kopie davon.
 */
function Dokumente(eigenschaften: { plan: Wirtschaftsplan; jahr: number }) {
  // Wem zwei Einheiten gehören, bekommt einen Brief und nicht zwei — der Plan
  // geht an ihn, mit einem Abschnitt je Einheit.
  const eigentuemer = [
    ...new Map(
      eigenschaften.plan.jeEinheit.map((eintrag) => [
        eintrag.einheit.eigentuemer.id,
        eintrag.einheit.eigentuemer,
      ]),
    ).values(),
  ]
  if (eigentuemer.length === 0) return null

  return (
    <div className="karte">
      <table aria-labelledby="wirtschaftsplan-dokumente-titel">
        <caption>
          <div className="einheiten-personen-titel">
            <h2 id="wirtschaftsplan-dokumente-titel">
              Dokumente zum Wirtschaftsplan {eigenschaften.jahr}
            </h2>
            <span className="einheiten-personen-info">
              <span
                tabIndex={0}
                aria-label="Informationen zu den Dokumenten des Wirtschaftsplans"
                aria-describedby="wirtschaftsplan-dokumente-hinweis"
              >
                i
              </span>
              <p id="wirtschaftsplan-dokumente-hinweis" role="tooltip">
                Kopfzeile, Fußzeile und Anschreiben stammen aus den Stammdaten und werden beim Druck
                aktuell gelesen.
              </p>
            </span>
          </div>
        </caption>
        <thead>
          <tr>
            <th scope="col">Dokument</th>
            <th scope="col" className="zahl">
              Ausgabe
            </th>
          </tr>
        </thead>
        <tbody>
          {eigentuemer.map((person) => (
            <tr key={person.id}>
              <td>
                Wirtschaftsplan für {person.name}
                <span className="nebenbei">
                  Ohne die Zahlen der anderen Eigentümer — so, wie er verschickt wird.
                </span>
              </td>
              <td className="zahl">
                {eigenschaften.plan.vollstaendigkeit.vollstaendig &&
                eigenschaften.plan.vorschussplanungVollstaendig ? (
                  <a
                    className="knopf"
                    href={`/api/dokumente/wirtschaftsplan/${person.id}?jahr=${eigenschaften.jahr}`}
                    download
                  >
                    PDF herunterladen
                  </a>
                ) : (
                  <span className="nebenbei">Nach Berichtigung verfügbar</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
