import { useEffect, useState } from 'react'

import type {
  Jahresabrechnung,
  Schluesseltyp,
  Wirtschaftsplan,
  WirtschaftsplanPlanwerteEingabe,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro } from './anzeige.ts'
import {
  sendeAnfrage,
  type Jahresabrechnungsantwort,
  type Wirtschaftsplanantwort,
} from './api.ts'
import { useJahreskontext } from './Jahreskontext.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { RuecklagenSollIstFormular } from './RuecklagenSollIstFormular.tsx'

export function RuecklagenSeite() {
  const { jahr } = useJahreskontext()
  const [plan, setPlan] = useState<Wirtschaftsplan | null>(null)
  const [abrechnung, setAbrechnung] = useState<Jahresabrechnung | null>(null)
  const [hinweis, setHinweis] = useState('')
  const [bearbeitung, setBearbeitung] = useState<'soll' | 'ist' | null>(null)
  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    let aktuell = true
    setPlan(null)
    setAbrechnung(null)
    setHinweis('')
    setBearbeitung(null)
    void Promise.all([
      sendeAnfrage<Wirtschaftsplanantwort>(`/api/wirtschaftsplan${abfrage}`),
      sendeAnfrage<Jahresabrechnungsantwort>(`/api/jahresabrechnung${abfrage}`),
    ])
      .then(([planAntwort, abrechnungsAntwort]) => {
        if (!aktuell) return
        setPlan(planAntwort.plan)
        setAbrechnung(abrechnungsAntwort.abrechnung)
      })
      .catch(() => {
        if (aktuell) setHinweis('Die Rücklagenwerte konnten nicht geladen werden.')
      })
    return () => {
      aktuell = false
    }
  }, [abfrage])

  async function sollSpeichern(sollCent: number): Promise<void> {
    if (plan === null || plan.jahr === null) {
      throw new Error('Für die Rücklagenplanung ist kein Wirtschaftsplan geladen.')
    }
    const antwort = await sendeAnfrage<Wirtschaftsplanantwort>(
      `/api/wirtschaftsplan/planwerte?jahr=${plan.jahr}`,
      'PUT',
      {
        ruecklagenGesamtCent: sollCent,
        // Der bisherige Vorjahres-Soll-Vergleich bleibt erhalten; geändert wird
        // hier nur der Sollbetrag des ausgewählten Jahres.
        ruecklagenVorjahrGesamtCent: plan.ruecklagenVorjahrGesamtCent,
        ruecklagenVorjahrSchluessel: plan.ruecklagenVorjahrSchluessel,
      } satisfies WirtschaftsplanPlanwerteEingabe,
    )
    setPlan(antwort.plan)
    setBearbeitung(null)
  }

  async function istSpeichern(nettoZugefuehrtCent: number | null): Promise<void> {
    if (plan === null || plan.jahr === null) {
      throw new Error('Für die Rücklagenplanung ist kein Wirtschaftsplan geladen.')
    }
    const pfad = `/api/jahresbetrag-erhaltungsruecklage?jahr=${plan.jahr}`
    if (nettoZugefuehrtCent === null) {
      await sendeAnfrage(pfad, 'DELETE')
    } else {
      await sendeAnfrage(pfad, 'PUT', { nettoZugefuehrtCent })
    }
    const antwort = await sendeAnfrage<Jahresabrechnungsantwort>(
      `/api/jahresabrechnung?jahr=${plan.jahr}`,
    )
    setAbrechnung(antwort.abrechnung)
    setBearbeitung(null)
  }

  async function ruecklagenschluesselWaehlen(typ: Schluesseltyp): Promise<void> {
    if (plan === null || plan.jahr === null) return
    await sendeAnfrage(
      `/api/verteilung/ruecklage?jahr=${plan.jahr}`,
      'PUT',
      { typ },
    )
    const [planAntwort, abrechnungsAntwort] = await Promise.all([
      sendeAnfrage<Wirtschaftsplanantwort>(`/api/wirtschaftsplan?jahr=${plan.jahr}`),
      sendeAnfrage<Jahresabrechnungsantwort>(`/api/jahresabrechnung?jahr=${plan.jahr}`),
    ])
    setPlan(planAntwort.plan)
    setAbrechnung(abrechnungsAntwort.abrechnung)
  }

  const kopf = (
    <Seitenkopf
      titel="Rücklagen"
      erklaerung="Soll und Ist gehören zur gleichen Wirtschaftsperiode: Das Soll steht im Wirtschaftsplan, das Ist in der Jahresabrechnung."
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

  const ruecklagenIst = abrechnung?.gesamtaufstellung.find((posten) => posten.kostenart === null)
  const istManuellCent =
    ruecklagenIst?.nachweis?.herkunft === 'jahresbetrag'
      ? ruecklagenIst.nachweis.nettoZugefuehrtCent ?? null
      : null

  return (
    <>
      {kopf}
      <div className="karte">
        <div className="knopfreihe tabellenaktion">
          <h2 id="ruecklagen-soll-ist-titel">Rücklagen Soll und Ist je Einheit</h2>
        </div>
        <table aria-labelledby="ruecklagen-soll-ist-titel">
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col">Eigentümer</th>
              <th scope="col" className="zahl">Rücklagenanteil Soll</th>
              <th scope="col" className="zahl">Rücklagenanteil Ist</th>
              <th scope="col"><span className="nur-fuer-vorleser">Aktionen</span></th>
            </tr>
          </thead>
          <tbody>
            {plan.jeEinheit.map((eintrag) => (
              <tr key={eintrag.einheit.id}>
                <th scope="row">{eintrag.einheit.bezeichnung}</th>
                <td>{eintrag.einheit.eigentuemer.name}</td>
                <td className="zahl">
                  {plan.ruecklagenVerteilungVollstaendig
                    ? betragAnzeigen(eintrag.ruecklagenJahrCent)
                    : 'Noch offen'}
                </td>
                <td className="zahl">
                  {ruecklagenIst === undefined
                    ? '—'
                    : !ruecklagenIst.verteilbar
                      ? 'Noch offen'
                      : betragAnzeigen(-(
                          abrechnung?.einzelabrechnungen
                            .find((abrechnung) => abrechnung.einheit.id === eintrag.einheit.id)
                            ?.anteile.find((anteil) => anteil.kostenart === null)?.betragCent ?? 0
                        ))}
                </td>
                <td></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Rücklagen gesamt (Soll)</td>
              <td className="zahl">{betragAnzeigen(plan.ruecklagenGesamtCent)}</td>
              <td></td>
              <td>
                <div className="tabellenaktionen">
                  <button
                    type="button"
                    className="leise tabellen-aktionsknopf"
                    aria-label="Soll bearbeiten"
                    title="Soll bearbeiten"
                    onClick={() => setBearbeitung('soll')}
                  >
                    Soll
                  </button>
                </div>
              </td>
            </tr>
            <tr>
              <td colSpan={2}>Rücklagen gesamt (Ist)</td>
              <td></td>
              <td className="zahl">
                {ruecklagenIst === undefined ? '—' : betragAnzeigen(-ruecklagenIst.betragCent)}
              </td>
              <td>
                <div className="tabellenaktionen">
                  <button
                    type="button"
                    className="leise tabellen-aktionsknopf"
                    aria-label="Ist bearbeiten"
                    title="Ist bearbeiten"
                    onClick={() => setBearbeitung('ist')}
                  >
                    Ist
                  </button>
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
        <p className="nebenbei">
          Das Soll folgt dem im Bereich Verteilung gewählten Umlageschlüssel. Das Ist wird aus den
          tatsächlichen Umbuchungen berechnet; ein manuell erfasster Ist-Betrag ersetzt diese
          Berechnung.
        </p>
        {plan.ruecklagenGesamtCent !== null && !plan.ruecklagenVerteilungVollstaendig && (
          <p role="status" className="abweichung">
            Rücklagenbetrag oder Umlageschlüssel ist noch nicht vollständig auf die Einheiten verteilt.
          </p>
        )}
        {ruecklagenIst !== undefined && !ruecklagenIst.verteilbar && (
          <p role="status" className="abweichung">
            Der Ist-Betrag oder sein Umlageschlüssel ist noch nicht vollständig auf die Einheiten verteilt.
          </p>
        )}
      </div>
      {bearbeitung !== null && (
        <RuecklagenSollIstFormular
          art={bearbeitung}
          plan={plan}
          istManuellCent={istManuellCent}
          istVerfuegbar={ruecklagenIst !== undefined}
          sollSpeichern={sollSpeichern}
          istSpeichern={istSpeichern}
          ruecklagenschluesselWaehlen={ruecklagenschluesselWaehlen}
          abbrechen={() => setBearbeitung(null)}
        />
      )}
    </>
  )
}

function betragAnzeigen(betragCent: number | null): string {
  return betragCent === null ? '—' : alsEuro(betragCent)
}
