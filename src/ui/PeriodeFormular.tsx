import { useState } from 'react'

import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/**
 * Legt eine Wirtschaftsperiode an. Sie ist ein Kalenderjahr — mehr als das Jahr
 * gibt es nicht einzutragen.
 */
export function PeriodeFormular(eigenschaften: {
  vorschlag: number
  speichern: (jahr: number) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [jahr, setJahr] = useState<number | null>(eigenschaften.vorschlag)

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (jahr !== null) void eigenschaften.speichern(jahr)
        }}
      >
        <fieldset className="blank">
          <Zahlenfeld beschriftung="Kalenderjahr" wert={jahr} aendern={setJahr} />
          <p className="nebenbei">
            Über eine Wirtschaftsperiode wird abgerechnet. Sie bestimmt, welche Rechnungen in die
            Verteilung eingehen — und hält die Umlageschlüssel fest, die in ihr galten.
          </p>
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={jahr === null || eigenschaften.gesperrt}
          >
            {eigenschaften.gesperrt ? 'Legt an …' : 'Anlegen'}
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
