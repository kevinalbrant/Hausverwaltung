import { useState } from 'react'

import type { Einheit } from '../gemeinschaft/anwendung.ts'
import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Eine Zahl je Einheit, wie das Formular sie führt: `null` heißt „unlesbar". */
type Eingaben = ReadonlyMap<number, number | null>

/**
 * Eine ganze Zahl je Einheit.
 *
 * Personenzahlen und feste Anteile sind dieselbe Eingabe in zwei Rollen — je
 * Einheit eine Zahl ab null. Zwei Formulare dafür wären zwei Gelegenheiten,
 * dass sich das eine anders verhält als das andere.
 */
export function GewichteFormular(eigenschaften: {
  einheiten: readonly Einheit[]
  /** Was bereits erfasst ist. Eine fehlende Einheit beginnt bei null. */
  werte: ReadonlyMap<number, number>
  beschriftung: string
  speichern: (werte: ReadonlyMap<number, number>) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [eingaben, setEingaben] = useState<Eingaben>(
    () => new Map(eigenschaften.einheiten.map((einheit) => [einheit.id, eigenschaften.werte.get(einheit.id) ?? 0])),
  )

  const lesbar = [...eingaben.values()].every((wert) => wert !== null)

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (!lesbar) return
          void eigenschaften.speichern(
            new Map([...eingaben].map(([einheitId, wert]) => [einheitId, wert ?? 0])),
          )
        }}
      >
        <fieldset className="blank">
          {eigenschaften.einheiten.map((einheit) => (
            <Zahlenfeld
              key={einheit.id}
              beschriftung={`${einheit.bezeichnung} — ${eigenschaften.beschriftung}`}
              wert={eingaben.get(einheit.id) ?? 0}
              aendern={(wert) => setEingaben(new Map(eingaben).set(einheit.id, wert))}
            />
          ))}
        </fieldset>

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
