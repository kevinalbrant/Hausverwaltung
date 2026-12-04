import { useEffect, useState, type FormEvent } from 'react'

import type {
  Wirtschaftsplan,
  WirtschaftsplanEinheitswerteEingabe,
} from '../gemeinschaft/anwendung.ts'
import { Zahlenfeld } from './Feld.tsx'

type Monatswerte = {
  readonly bisherigerVorschussMonatlichCent: number | null
  readonly ruecklagenMonatlichCent: number | null
}

/** Die Vorjahresrate und die geplante Rücklage je Einheit — getrennt von Zahlungen. */
export function WirtschaftsplanMonatswerteFormular(eigenschaften: {
  plan: Wirtschaftsplan
  speichern: (werte: readonly WirtschaftsplanEinheitswerteEingabe[]) => Promise<void>
}) {
  const [werte, setWerte] = useState<ReadonlyMap<number, Monatswerte>>(() => werteAusPlan(eigenschaften.plan))
  const [gesperrt, setGesperrt] = useState(false)
  const [hinweis, setHinweis] = useState('')

  useEffect(() => setWerte(werteAusPlan(eigenschaften.plan)), [eigenschaften.plan])

  const vollstaendig = eigenschaften.plan.jeEinheit.every((eintrag) => {
    const wert = werte.get(eintrag.einheit.id)
    return wert !== undefined &&
      wert.bisherigerVorschussMonatlichCent !== null &&
      wert.ruecklagenMonatlichCent !== null &&
      wert.ruecklagenMonatlichCent !== undefined
  })

  async function absenden(ereignis: FormEvent<HTMLFormElement>): Promise<void> {
    ereignis.preventDefault()
    if (!vollstaendig || gesperrt || eigenschaften.plan.abgeschlossen) return

    setGesperrt(true)
    setHinweis('')
    try {
      await eigenschaften.speichern(
        eigenschaften.plan.jeEinheit.map((eintrag) => ({
          einheitId: eintrag.einheit.id,
          bisherigerVorschussMonatlichCent:
            werte.get(eintrag.einheit.id)?.bisherigerVorschussMonatlichCent ?? 0,
          ruecklagenMonatlichCent:
            werte.get(eintrag.einheit.id)?.ruecklagenMonatlichCent ?? 0,
        })),
      )
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
    } finally {
      setGesperrt(false)
    }
  }

  function aendern(
    einheitId: number,
    feld: keyof Monatswerte,
    betragCent: number | null,
  ): void {
    setWerte((bisher) => {
      const neu = new Map(bisher)
      const eintrag = neu.get(einheitId) ?? {
        bisherigerVorschussMonatlichCent: null,
        ruecklagenMonatlichCent: null,
      }
      neu.set(einheitId, { ...eintrag, [feld]: betragCent })
      return neu
    })
  }

  if (eigenschaften.plan.jeEinheit.length === 0) return null

  return (
    <section className="karte">
      <div className="knopfreihe tabellenaktion">
        <h2>Monatswerte je Einheit</h2>
      </div>
      <p>
        Bisherige Monatsrate einschließlich Rücklagen und geplante Rücklage pro Monat. Das sind
        Planwerte, keine Zahlungseingänge.
      </p>
      <form onSubmit={(ereignis) => void absenden(ereignis)}>
        <table>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col" className="zahl">Bisherige Monatsrate (€)</th>
              <th scope="col" className="zahl">Rücklagen pro Monat (€)</th>
            </tr>
          </thead>
          <tbody>
            {eigenschaften.plan.jeEinheit.map((eintrag) => {
              const wert = werte.get(eintrag.einheit.id) ?? {
                bisherigerVorschussMonatlichCent: null,
                ruecklagenMonatlichCent: null,
              }
              return (
                <tr key={eintrag.einheit.id}>
                  <th scope="row">
                    {eintrag.einheit.bezeichnung}
                    <span className="nebenbei">{eintrag.einheit.eigentuemer.name}</span>
                  </th>
                  <td className="zahl">
                    <Zahlenfeld
                      beschriftung={`Bisherige Monatsrate für ${eintrag.einheit.bezeichnung}`}
                      beschriftungVersteckt
                      wert={wert.bisherigerVorschussMonatlichCent}
                      aendern={(betragCent) =>
                        aendern(eintrag.einheit.id, 'bisherigerVorschussMonatlichCent', betragCent)
                      }
                      nachkommastellen={2}
                      optional
                      deaktiviert={gesperrt || eigenschaften.plan.abgeschlossen}
                    />
                  </td>
                  <td className="zahl">
                    <Zahlenfeld
                      beschriftung={`Rücklagen pro Monat für ${eintrag.einheit.bezeichnung}`}
                      beschriftungVersteckt
                      wert={wert.ruecklagenMonatlichCent}
                      aendern={(betragCent) =>
                        aendern(eintrag.einheit.id, 'ruecklagenMonatlichCent', betragCent)
                      }
                      nachkommastellen={2}
                      optional
                      deaktiviert={gesperrt || eigenschaften.plan.abgeschlossen}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="nebenbei">
          Leere Felder sind noch nicht erfasst; 0,00 € ist ein gültiger Wert.
        </p>
        <div className="knopfreihe">
          <button
            type="submit"
            className="haupt"
            disabled={!vollstaendig || gesperrt || eigenschaften.plan.abgeschlossen}
          >
            {gesperrt ? 'Speichert …' : 'Monatswerte speichern'}
          </button>
        </div>
      </form>
      {hinweis !== '' && <p className="abweichung" role="status">{hinweis}</p>}
    </section>
  )
}

function werteAusPlan(plan: Wirtschaftsplan): ReadonlyMap<number, Monatswerte> {
  return new Map(
    plan.jeEinheit.map((eintrag) => [
      eintrag.einheit.id,
      {
        bisherigerVorschussMonatlichCent: eintrag.bisherigerVorschussMonatlichCent,
        ruecklagenMonatlichCent: eintrag.ruecklagenMonatlichCent,
      },
    ]),
  )
}
