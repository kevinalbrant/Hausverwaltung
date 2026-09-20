import { useState } from 'react'

import type { Eigentuemer, EigentuemerEingabe } from '../gemeinschaft/anwendung.ts'
import { istGueltigerPflichtname } from '../eingaben/pruefung.ts'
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
        art="name"
        platzhalter="z. B. Anna Beispiel"
      />
      <Feld
        beschriftung="Straße und Hausnummer"
        platzhalter="Musterstraße 7"
        {...anschrift('strasse')}
      />
      <Feld beschriftung="Postleitzahl" breite="kurz" platzhalter="10115" {...anschrift('plz')} />
      <Feld beschriftung="Ort" breite="mittel" platzhalter="Berlin" {...anschrift('ort')} />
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
      <fieldset className="blank">
        <EigentuemerFelder eigentuemer={entwurf} aendern={setEntwurf} />
      </fieldset>
      <div className="knopfreihe abschluss">
        <button type="submit" className="haupt" disabled={!istGueltigerPflichtname(entwurf.name)}>
          Speichern
        </button>
        <button type="button" onClick={eigenschaften.abbrechen}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
