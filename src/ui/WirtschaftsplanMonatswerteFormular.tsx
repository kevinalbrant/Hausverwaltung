import { useState, type FormEvent } from 'react'

import type {
  Schluesseltyp,
  Wirtschaftsplan,
  WirtschaftsplanPlanwerteEingabe,
} from '../gemeinschaft/anwendung.ts'
import type { RuecklagenVorjahrSchluessel } from '../gemeinschaft/wirtschaftsplan-begriffe.ts'
import { schluesseltypen } from '../gemeinschaft/begriffe.ts'
import { ruecklagenVorjahrSchluesseltypen } from '../gemeinschaft/wirtschaftsplan-begriffe.ts'
import { schluesselwort } from './anzeige.ts'
import { Dialog } from './Dialog.tsx'
import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Die Rücklagensummen des Planjahres und des Vorjahres. */
export function WirtschaftsplanMonatswerteFormular(eigenschaften: {
  plan: Wirtschaftsplan
  speichern: (eingabe: WirtschaftsplanPlanwerteEingabe) => Promise<void>
  ruecklagenschluesselWaehlen: (typ: Schluesseltyp) => Promise<void>
  abbrechen: () => void
}) {
  const [ruecklagenGesamtCent, setRuecklagenGesamtCent] = useState(
    eigenschaften.plan.ruecklagenGesamtCent,
  )
  const [ruecklagenVorjahrGesamtCent, setRuecklagenVorjahrGesamtCent] = useState(
    eigenschaften.plan.ruecklagenVorjahrGesamtCent,
  )
  const [ruecklagenVorjahrSchluessel, setRuecklagenVorjahrSchluessel] = useState<RuecklagenVorjahrSchluessel | null>(
    eigenschaften.plan.ruecklagenVorjahrSchluessel,
  )
  const [schluessel, setSchluessel] = useState(eigenschaften.plan.ruecklagenSchluessel)
  const [gesperrt, setGesperrt] = useState(false)
  const [schluesselGesperrt, setSchluesselGesperrt] = useState(false)
  const [hinweis, setHinweis] = useState('')

  const gezeigtesJahr = eigenschaften.plan.jahr
  const vorjahrNoetig =
    gezeigtesJahr !== null && eigenschaften.plan.jahre.some((jahr) => jahr < gezeigtesJahr)
  const vorjahrVollstaendig =
    !vorjahrNoetig ||
    ruecklagenVorjahrGesamtCent === 0 ||
    (ruecklagenVorjahrGesamtCent !== null && ruecklagenVorjahrSchluessel !== null)
  const vollstaendig = ruecklagenGesamtCent !== null && vorjahrVollstaendig

  async function absenden(ereignis: FormEvent<HTMLFormElement>): Promise<void> {
    ereignis.preventDefault()
    if (!vollstaendig || gesperrt || schluesselGesperrt || eigenschaften.plan.abgeschlossen) return

    setGesperrt(true)
    setHinweis('')
    try {
      await eigenschaften.speichern(
        {
          ruecklagenGesamtCent,
          ruecklagenVorjahrGesamtCent,
          ruecklagenVorjahrSchluessel,
        },
      )
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
    } finally {
      setGesperrt(false)
    }
  }

  async function schluesselWaehlen(typ: Schluesseltyp): Promise<void> {
    if (typ === schluessel || gesperrt || schluesselGesperrt) return
    setSchluesselGesperrt(true)
    setHinweis('')
    try {
      await eigenschaften.ruecklagenschluesselWaehlen(typ)
      setSchluessel(typ)
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Umlageschlüssel konnte nicht gespeichert werden.')
    } finally {
      setSchluesselGesperrt(false)
    }
  }

  if (eigenschaften.plan.jeEinheit.length === 0) return null

  return (
    <Dialog
      titel={`Rücklagenplanung ${eigenschaften.plan.jahr}`}
      hinweis={hinweis}
      schliessen={eigenschaften.abbrechen}
    >
      <div className="speicherflaeche">
        <form onSubmit={(ereignis) => void absenden(ereignis)}>
          <p className="nebenbei">
            Rücklagen des Planjahres und des Vorjahres werden getrennt erfasst und jeweils mit
            ihrem eigenen Schlüssel auf die Einheiten verteilt.
          </p>
          <fieldset className="blank">
            <Zahlenfeld
              beschriftung="Rücklagen gesamt im Jahr (€)"
              wert={ruecklagenGesamtCent}
              aendern={setRuecklagenGesamtCent}
              nachkommastellen={2}
              optional
              breite="mittel"
              deaktiviert={gesperrt || eigenschaften.plan.abgeschlossen}
            />
            <label>
              Umlageschlüssel für Rücklagen
              <select
                value={schluessel ?? ''}
                disabled={gesperrt || schluesselGesperrt || eigenschaften.plan.abgeschlossen}
                onChange={(ereignis) => {
                  const typ = ereignis.target.value
                  if (typ !== '') void schluesselWaehlen(typ as Schluesseltyp)
                }}
              >
                <option value="">Schlüssel auswählen …</option>
                {schluesseltypen.map((typ) => (
                  <option key={typ} value={typ}>{schluesselwort[typ]}</option>
                ))}
              </select>
            </label>
            <p className="nebenbei">
              Die Schlüsselwahl wird sofort gespeichert. Einzelgewichte, feste Eurobeträge und
              Verbrauchsmengen werden im Bereich Verteilung gepflegt.
            </p>
          </fieldset>
          <fieldset className="blank">
            <Zahlenfeld
              beschriftung="Rücklagen gesamt im vergangenen Jahr (€)"
              wert={ruecklagenVorjahrGesamtCent}
              aendern={setRuecklagenVorjahrGesamtCent}
              nachkommastellen={2}
              optional
              breite="mittel"
              deaktiviert={gesperrt || eigenschaften.plan.abgeschlossen}
            />
            <label>
              Umlageschlüssel für Rücklagen im Vorjahr
              <select
                value={ruecklagenVorjahrSchluessel ?? ''}
                disabled={gesperrt || eigenschaften.plan.abgeschlossen}
                onChange={(ereignis) => {
                  const typ = ereignis.target.value
                  setRuecklagenVorjahrSchluessel(
                    typ === '' ? null : typ as RuecklagenVorjahrSchluessel,
                  )
                }}
              >
                <option value="">Schlüssel auswählen …</option>
                {ruecklagenVorjahrSchluesseltypen.map((typ) => (
                  <option key={typ} value={typ}>{schluesselwort[typ]}</option>
                ))}
              </select>
            </label>
            <p className="nebenbei">
              Beim Anlegen eines Folgejahres werden die aktuelle Jahressumme und ihr Schlüssel
              als Vorjahreswerte übernommen.
            </p>
          </fieldset>
          <div className="knopfreihe abschluss">
            <button
              type="submit"
              className="haupt"
              disabled={!vollstaendig || gesperrt || schluesselGesperrt || eigenschaften.plan.abgeschlossen}
            >
              {gesperrt ? 'Speichert …' : 'Planwerte speichern'}
            </button>
            <button type="button" onClick={eigenschaften.abbrechen} disabled={gesperrt || schluesselGesperrt}>
              Abbrechen
            </button>
          </div>
        </form>
        {gesperrt && <Ladezeichen />}
      </div>
    </Dialog>
  )
}
