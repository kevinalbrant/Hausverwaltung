import { useState } from 'react'

import type { Eigentuemer, EigentuemerEingabe } from '../gemeinschaft/anwendung.ts'
import { Feld } from './Feld.tsx'

export const leererEigentuemer: EigentuemerEingabe = {
  name: '',
  anschrift: { strasse: '', plz: '', ort: '' },
}

/**
 * Nur die Felder, ohne Formular drumherum — sie erscheinen auch innerhalb des
 * Einheitenformulars, wenn dort ein neuer Eigentümer angelegt wird.
 */
export function EigentuemerFelder(eigenschaften: {
  eigentuemer: EigentuemerEingabe
  aendern: (eigentuemer: EigentuemerEingabe) => void
}) {
  const { eigentuemer, aendern } = eigenschaften
  const anschrift = (feld: keyof EigentuemerEingabe['anschrift']) => ({
    wert: eigentuemer.anschrift[feld],
    aendern: (wert: string) =>
      aendern({ ...eigentuemer, anschrift: { ...eigentuemer.anschrift, [feld]: wert } }),
  })

  return (
    <>
      <Feld
        beschriftung="Name"
        wert={eigentuemer.name}
        aendern={(name) => aendern({ ...eigentuemer, name })}
      />
      <Feld beschriftung="Straße und Hausnummer" {...anschrift('strasse')} />
      <Feld beschriftung="Postleitzahl" breite="kurz" {...anschrift('plz')} />
      <Feld beschriftung="Ort" breite="mittel" {...anschrift('ort')} />
    </>
  )
}

/** Ändert die Anschrift eines Eigentümers — an einer Stelle für alle seine Einheiten. */
export function EigentuemerFormular(eigenschaften: {
  eigentuemer: Eigentuemer
  speichern: (eingabe: EigentuemerEingabe) => Promise<void>
  abbrechen: () => void
}) {
  const [entwurf, setEntwurf] = useState<EigentuemerEingabe>(eigenschaften.eigentuemer)

  return (
    <form
      onSubmit={(ereignis) => {
        ereignis.preventDefault()
        void eigenschaften.speichern(entwurf)
      }}
    >
      <fieldset>
        <legend>Eigentümer ändern</legend>
        <EigentuemerFelder eigentuemer={entwurf} aendern={setEntwurf} />
      </fieldset>
      <div className="knopfreihe">
        <button type="submit" className="haupt">
          Speichern
        </button>
        <button type="button" onClick={eigenschaften.abbrechen}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
