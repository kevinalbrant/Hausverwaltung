import { useState } from 'react'

import type { Einheit } from '../gemeinschaft/anwendung.ts'
import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Erfasst vorzeichenrichtige Centbeträge; ein leeres Feld bleibt offen. */
export function EurobetraegeFormular(eigenschaften: {
  einheiten: readonly Einheit[]
  werte: ReadonlyMap<number, number | null>
  speichern: (werte: ReadonlyMap<number, number | null>) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [eingaben, setEingaben] = useState(
    () => new Map(eigenschaften.einheiten.map((einheit) => [einheit.id, eigenschaften.werte.get(einheit.id) ?? null])),
  )
  const [ungueltige, setUngueltige] = useState<ReadonlySet<number>>(() => new Set())
  const lesbar = ungueltige.size === 0

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (!lesbar) return
          void eigenschaften.speichern(eingaben)
        }}
      >
        <p className="nebenbei">
          Die Beträge bleiben unverändert. Ausgaben sind negativ, Gutschriften positiv; ein leeres
          Feld ist noch nicht erfasst.
        </p>
        <fieldset className="blank">
          {eigenschaften.einheiten.map((einheit) => (
            <Zahlenfeld
              key={einheit.id}
              beschriftung={`${einheit.bezeichnung} — Eurobetrag`}
              wert={eingaben.get(einheit.id) ?? null}
              nachkommastellen={2}
              optional
              darfNegativ
              gueltigkeitAendern={(gueltig) =>
                setUngueltige((bisher) => {
                  const neu = new Set(bisher)
                  if (gueltig) neu.delete(einheit.id)
                  else neu.add(einheit.id)
                  return neu
                })
              }
              aendern={(betragCent) => setEingaben(new Map(eingaben).set(einheit.id, betragCent))}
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
