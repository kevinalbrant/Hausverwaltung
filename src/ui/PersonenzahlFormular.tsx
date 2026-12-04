import { useState } from 'react'

import type { Einheit, PersonenzahlAenderung } from '../gemeinschaft/anwendung.ts'
import { maximalePersonenzahl, personenzahlZuGrossMeldung } from '../gemeinschaft/verteilung-begriffe.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Erfasst für eine Einheit eine Zahl mit ihrem einschließlich geltenden Stichtag. */
export function PersonenzahlFormular(eigenschaften: {
  einheiten: readonly Einheit[]
  jahr: number
  initial?: { readonly einheitId: number; readonly gueltigAb: string; readonly anzahl: number | null }
  speichern: (aenderung: PersonenzahlAenderung) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [einheitId, setEinheitId] = useState(eigenschaften.initial?.einheitId ?? eigenschaften.einheiten[0]?.id ?? null)
  const [gueltigAb, setGueltigAb] = useState(eigenschaften.initial?.gueltigAb ?? `${eigenschaften.jahr}-01-01`)
  const [anzahl, setAnzahl] = useState<number | null>(eigenschaften.initial?.anzahl ?? null)
  const anzahlGueltig =
    anzahl !== null && Number.isSafeInteger(anzahl) && anzahl <= maximalePersonenzahl
  const lesbar = einheitId !== null && gueltigAb !== '' && anzahlGueltig

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (!lesbar || anzahl === null || einheitId === null) return
          void eigenschaften.speichern({ einheitId, gueltigAb, anzahl })
        }}
      >
        <p className="nebenbei">
          Die Zahl gilt ab diesem Tag einschließlich bis zur nächsten Änderung. Eine zweite Angabe
          zum selben Tag berichtigt den vorhandenen Wert. <code>0</code> ist eine ausdrückliche
          Angabe; ein leeres Feld bleibt offen.
        </p>
        <label className="mittel">
          Einheit
          <select
            value={einheitId ?? ''}
            onChange={(ereignis) =>
              setEinheitId(ereignis.target.value === '' ? null : Number(ereignis.target.value))
            }
          >
            {eigenschaften.einheiten.map((einheit) => (
              <option key={einheit.id} value={einheit.id}>
                {einheit.bezeichnung}
              </option>
            ))}
          </select>
        </label>
        <Feld beschriftung="Gültig ab einschließlich" wert={gueltigAb} art="datum" aendern={setGueltigAb} />
        <Zahlenfeld
          beschriftung="Personenzahl"
          wert={anzahl}
          optional
          meldungFalls={(wert) =>
            wert > maximalePersonenzahl
              ? personenzahlZuGrossMeldung
              : null
          }
          aendern={setAnzahl}
        />

        <div className="knopfreihe abschluss">
          <button type="submit" className="haupt" disabled={!lesbar || eigenschaften.gesperrt}>
            {eigenschaften.gesperrt ? 'Speichert …' : 'Speichern'}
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
