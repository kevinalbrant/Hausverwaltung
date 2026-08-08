import { useState } from 'react'

import type { Verteilungsposten } from '../gemeinschaft/anwendung.ts'
import { Zahlenfeld } from './Feld.tsx'

/** Ein Betrag je Kostenart, wie das Formular ihn führt: `null` heißt „unlesbar". */
type Eingaben = ReadonlyMap<number, number | null>

/**
 * Die geplanten Kosten der Periode, je Kostenart ein Betrag.
 *
 * Als ein Formular über alle Kostenarten und nicht als Feld je Zeile: der Plan
 * wird in einem Zug aufgestellt, und die Kostenart, für die nichts geplant ist,
 * gehört genauso dazu wie die anderen — sie soll beim Ausfüllen auffallen und
 * nicht erst am Jahresende.
 *
 * Ein Posten ohne Kostenart kommt hier nicht an: geplant wird je Kostenart, und
 * die Aufstellung des Plans zeigt gar keinen anderen.
 */
export function GeplanteKostenFormular(eigenschaften: {
  posten: readonly Verteilungsposten[]
  speichern: (betraege: ReadonlyMap<number, number>) => Promise<void>
  abbrechen: () => void
}) {
  const kostenarten = eigenschaften.posten.flatMap((posten) =>
    posten.kostenart === null ? [] : [{ id: posten.kostenart.id, posten }],
  )

  const [eingaben, setEingaben] = useState<Eingaben>(
    () => new Map(kostenarten.map(({ id, posten }) => [id, posten.betragCent])),
  )

  const lesbar = [...eingaben.values()].every((wert) => wert !== null)

  return (
    <form
      onSubmit={(ereignis) => {
        ereignis.preventDefault()
        if (!lesbar) return
        void eigenschaften.speichern(
          new Map([...eingaben].map(([kostenartId, wert]) => [kostenartId, wert ?? 0])),
        )
      }}
    >
      <fieldset className="blank">
        {kostenarten.map(({ id, posten }) => (
          <Zahlenfeld
            key={id}
            beschriftung={`${posten.bezeichnung} — geplant in €`}
            wert={eingaben.get(id) ?? 0}
            nachkommastellen={2}
            breite="mittel"
            aendern={(wert) => setEingaben(new Map(eingaben).set(id, wert))}
          />
        ))}
      </fieldset>

      <div className="knopfreihe abschluss">
        <button type="submit" className="haupt" disabled={!lesbar}>
          Speichern
        </button>
        <button type="button" onClick={eigenschaften.abbrechen}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
