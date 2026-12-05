import { useState, type FormEvent } from 'react'

import type { Schluesseltyp, Wirtschaftsplan } from '../gemeinschaft/anwendung.ts'
import { schluesseltypen } from '../gemeinschaft/begriffe.ts'
import { schluesselwort } from './anzeige.ts'
import { Dialog } from './Dialog.tsx'
import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Das Soll des Wirtschaftsplans und der manuelle Ist-Betrag derselben Periode. */
export function RuecklagenSollIstFormular(eigenschaften: {
  art: 'soll' | 'ist'
  plan: Wirtschaftsplan
  istManuellCent: number | null
  istVerfuegbar: boolean
  sollSpeichern: (sollCent: number) => Promise<void>
  istSpeichern: (nettoZugefuehrtCent: number | null) => Promise<void>
  ruecklagenschluesselWaehlen: (typ: Schluesseltyp) => Promise<void>
  abbrechen: () => void
}) {
  const [sollCent, setSollCent] = useState(eigenschaften.plan.ruecklagenGesamtCent)
  const [istCent, setIstCent] = useState(eigenschaften.istManuellCent)
  const [gesperrt, setGesperrt] = useState(false)
  const [schluesselGesperrt, setSchluesselGesperrt] = useState(false)
  const [hinweis, setHinweis] = useState('')
  const [schluessel, setSchluessel] = useState(eigenschaften.plan.ruecklagenSchluessel)

  async function sollAbsenden(ereignis: FormEvent<HTMLFormElement>): Promise<void> {
    ereignis.preventDefault()
    if (sollCent === null || gesperrt || schluesselGesperrt) return

    setGesperrt(true)
    setHinweis('')
    try {
      await eigenschaften.sollSpeichern(sollCent)
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Das Soll konnte nicht gespeichert werden.')
    } finally {
      setGesperrt(false)
    }
  }

  async function istAbsenden(ereignis: FormEvent<HTMLFormElement>): Promise<void> {
    ereignis.preventDefault()
    if (!eigenschaften.istVerfuegbar || gesperrt || schluesselGesperrt) return

    setGesperrt(true)
    setHinweis('')
    try {
      await eigenschaften.istSpeichern(istCent)
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Das Ist konnte nicht gespeichert werden.')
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
      setHinweis(fehler instanceof Error ? fehler.message : 'Der Umlageschlüssel konnte nicht gespeichert werden.')
    } finally {
      setSchluesselGesperrt(false)
    }
  }

  if (eigenschaften.plan.jeEinheit.length === 0) return null

  return (
    <Dialog
      titel={`Rücklagen ${eigenschaften.plan.jahr}: ${eigenschaften.art === 'soll' ? 'Soll' : 'Ist'}`}
      hinweis={hinweis}
      schliessen={eigenschaften.abbrechen}
    >
      <div className="speicherflaeche">
        <p className="nebenbei">
          Soll und Ist beziehen sich auf dieselbe Wirtschaftsperiode und werden unabhängig gespeichert.
        </p>
        {eigenschaften.art === 'soll' ? (
          <form onSubmit={(ereignis) => void sollAbsenden(ereignis)}>
            <fieldset className="blank">
              <Zahlenfeld
                beschriftung="Rücklagen gesamt im Jahr (Soll, €)"
                wert={sollCent}
                aendern={setSollCent}
                nachkommastellen={2}
                optional
                breite="mittel"
                deaktiviert={gesperrt || schluesselGesperrt}
              />
              <label>
                Umlageschlüssel für das Soll
                <select
                  value={schluessel ?? ''}
                  disabled={gesperrt || schluesselGesperrt}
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
                Das Soll wird im Wirtschaftsplan verwendet. Die Schlüsselwahl wird sofort gespeichert.
              </p>
            </fieldset>
            <div className="knopfreihe abschluss">
              <button
                type="submit"
                className="haupt"
                disabled={sollCent === null || gesperrt || schluesselGesperrt}
              >
                {gesperrt ? 'Speichert …' : 'Soll speichern'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={(ereignis) => void istAbsenden(ereignis)}>
            <fieldset className="blank">
              <Zahlenfeld
                beschriftung="Ist-Betrag manuell festlegen (netto €)"
                wert={istCent}
                aendern={setIstCent}
                nachkommastellen={2}
                optional
                darfNegativ
                breite="mittel"
                deaktiviert={!eigenschaften.istVerfuegbar || gesperrt}
              />
              <p className="nebenbei">
                Leer lassen, um den Ist-Betrag aus den Umbuchungen zu berechnen. Ein erfasster Wert
                ersetzt diese Ableitung; Rückübertragungen dürfen den Nettobetrag negativ machen.
              </p>
              {!eigenschaften.istVerfuegbar && (
                <p className="nebenbei">Für einen Ist-Betrag muss zuerst ein Rücklagenkonto angelegt sein.</p>
              )}
            </fieldset>
            <div className="knopfreihe abschluss">
              <button
                type="submit"
                className="haupt"
                disabled={!eigenschaften.istVerfuegbar || gesperrt}
              >
                {gesperrt
                  ? 'Speichert …'
                  : istCent === null
                    ? 'Ist aus Umbuchungen übernehmen'
                    : 'Ist speichern'}
              </button>
            </div>
          </form>
        )}

        {gesperrt && <Ladezeichen />}
      </div>
    </Dialog>
  )
}
