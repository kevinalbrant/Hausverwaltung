import { useEffect, useState } from 'react'

import type {
  Schluesseltyp,
  Wirtschaftsplan,
  WirtschaftsplanPlanwerteEingabe,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro } from './anzeige.ts'
import { sendeAnfrage, type Wirtschaftsplanantwort } from './api.ts'
import { useJahreskontext } from './Jahreskontext.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { WirtschaftsplanMonatswerteFormular } from './WirtschaftsplanMonatswerteFormular.tsx'

export function RuecklagenSeite() {
  const { jahr } = useJahreskontext()
  const [plan, setPlan] = useState<Wirtschaftsplan | null>(null)
  const [hinweis, setHinweis] = useState('')
  const [bearbeitet, setBearbeitet] = useState(false)
  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    let aktuell = true
    setPlan(null)
    setHinweis('')
    void sendeAnfrage<Wirtschaftsplanantwort>(`/api/wirtschaftsplan${abfrage}`)
      .then((antwort) => {
        if (aktuell) setPlan(antwort.plan)
      })
      .catch(() => {
        if (aktuell) setHinweis('Die Rücklagenwerte konnten nicht geladen werden.')
      })
    return () => {
      aktuell = false
    }
  }, [abfrage])

  async function planwerteSpeichern(eingabe: WirtschaftsplanPlanwerteEingabe): Promise<void> {
    if (plan === null || plan.jahr === null) {
      throw new Error('Für die Rücklagenplanung ist kein Wirtschaftsplan geladen.')
    }
    const antwort = await sendeAnfrage<Wirtschaftsplanantwort>(
      `/api/wirtschaftsplan/planwerte?jahr=${plan.jahr}`,
      'PUT',
      eingabe,
    )
    setPlan(antwort.plan)
    setBearbeitet(false)
  }

  async function ruecklagenschluesselWaehlen(typ: Schluesseltyp): Promise<void> {
    if (plan === null || plan.jahr === null) return
    await sendeAnfrage(
      `/api/verteilung/ruecklage?jahr=${plan.jahr}`,
      'PUT',
      { typ },
    )
    const antwort = await sendeAnfrage<Wirtschaftsplanantwort>(
      `/api/wirtschaftsplan?jahr=${plan.jahr}`,
    )
    setPlan(antwort.plan)
  }

  const kopf = (
    <Seitenkopf
      titel="Rücklagen"
      erklaerung="Eine Jahressumme wird nach dem Umlageschlüssel auf die Einheiten verteilt. Beim Anlegen eines Folgejahres werden Summe und Schlüssel übernommen."
    />
  )

  if (plan === null) {
    return (
      <>
        {kopf}
        <p role="status" className={hinweis === '' ? undefined : 'abweichung'}>
          {hinweis || 'Wird geladen …'}
        </p>
      </>
    )
  }

  if (plan.jahr === null) {
    return (
      <>
        {kopf}
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Legen Sie zuerst ein Kalenderjahr an.
        </p>
      </>
    )
  }

  if (plan.jeEinheit.length === 0) {
    return (
      <>
        {kopf}
        <p role="status">
          Es gibt noch keine Einheiten. Legen Sie diese zuerst im Bereich Einheiten an.
        </p>
      </>
    )
  }

  return (
    <>
      {kopf}
      <div className="karte">
        <div className="knopfreihe tabellenaktion">
          <h2 id="ruecklagen-monatswerte-titel">Jahresrücklage je Einheit</h2>
          <button
            type="button"
            className="haupt"
            disabled={plan.abgeschlossen}
            onClick={() => setBearbeitet(true)}
          >
            Werte bearbeiten
          </button>
        </div>
        <table aria-labelledby="ruecklagen-monatswerte-titel">
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col">Eigentümer</th>
              <th scope="col" className="zahl">Rücklagenanteil im Vorjahr</th>
              <th scope="col" className="zahl">Rücklagenanteil im Jahr</th>
            </tr>
          </thead>
          <tbody>
            {plan.jeEinheit.map((eintrag) => (
              <tr key={eintrag.einheit.id}>
                <th scope="row">{eintrag.einheit.bezeichnung}</th>
                <td>{eintrag.einheit.eigentuemer.name}</td>
                <td className="zahl">{plan.ruecklagenVorjahrGesamtCent === null
                  ? '—'
                  : plan.ruecklagenVorjahrVerteilungVollstaendig
                    ? betragAnzeigen(eintrag.ruecklagenVorjahrCent)
                    : 'Noch offen'}</td>
                <td className="zahl">
                  {plan.ruecklagenVerteilungVollstaendig
                    ? betragAnzeigen(eintrag.ruecklagenJahrCent)
                    : 'Noch offen'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Rücklagen gesamt im Vorjahr</td>
              <td className="zahl">{betragAnzeigen(plan.ruecklagenVorjahrGesamtCent)}</td>
              <td></td>
            </tr>
            <tr>
              <td colSpan={3}>Rücklagen gesamt im Jahr</td>
              <td className="zahl">{betragAnzeigen(plan.ruecklagenGesamtCent)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="nebenbei">
          — bedeutet noch nicht erfasst. Der Umlageschlüssel wird auch im Bereich Verteilung
          verwendet.
        </p>
        {plan.ruecklagenGesamtCent !== null && !plan.ruecklagenVerteilungVollstaendig && (
          <p role="status" className="abweichung">
            Rücklagenbetrag oder Umlageschlüssel ist noch nicht vollständig auf die Einheiten verteilt.
          </p>
        )}
        {!plan.ruecklagenVorjahrVerteilungVollstaendig && (
          <p role="status" className="abweichung">
            Rücklagenbetrag oder Umlageschlüssel des Vorjahres ist noch nicht vollständig erfasst.
          </p>
        )}
      </div>
      {bearbeitet && (
        <WirtschaftsplanMonatswerteFormular
          plan={plan}
          speichern={planwerteSpeichern}
          ruecklagenschluesselWaehlen={ruecklagenschluesselWaehlen}
          abbrechen={() => setBearbeitet(false)}
        />
      )}
    </>
  )
}

function betragAnzeigen(betragCent: number | null): string {
  return betragCent === null ? '—' : alsEuro(betragCent)
}
