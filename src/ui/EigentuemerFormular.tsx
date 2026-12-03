import { useState } from 'react'

import type { Eigentuemer, EigentuemerEingabe } from '../gemeinschaft/anwendung.ts'
import { istGueltigeAnschrift, istGueltigerPflichtname } from '../eingaben/pruefung.ts'
import { Feld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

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
  /** Siehe `Feld`: neu angelegt oder eine bestehende Person bearbeitet. */
  neu: boolean
}) {
  const { eigentuemer, aendern, neu } = eigenschaften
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
        neu={neu}
      />
      <Feld
        beschriftung="Straße und Hausnummer"
        art="name"
        meldungLeer="Bitte eine Straße eintragen."
        platzhalter="Musterstraße 7"
        neu={neu}
        {...anschrift('strasse')}
      />
      <Feld
        beschriftung="Postleitzahl"
        breite="kurz"
        art="plz"
        platzhalter="10115"
        {...anschrift('plz')}
      />
      <Feld
        beschriftung="Ort"
        breite="mittel"
        art="name"
        meldungLeer="Bitte einen Ort eintragen."
        platzhalter="Berlin"
        neu={neu}
        {...anschrift('ort')}
      />
    </>
  )
}

/** Ändert die Anschrift eines Eigentümers — an einer Stelle für alle seine Einheiten. */
export function EigentuemerFormular(eigenschaften: {
  eigentuemer: Eigentuemer | null
  speichern: (id: number | null, eingabe: EigentuemerEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [entwurf, setEntwurf] = useState<EigentuemerEingabe>(
    eigenschaften.eigentuemer ?? leererEigentuemer,
  )

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          void eigenschaften.speichern(eigenschaften.eigentuemer?.id ?? null, entwurf)
        }}
      >
        <fieldset className="blank">
          <EigentuemerFelder eigentuemer={entwurf} aendern={setEntwurf} neu={eigenschaften.eigentuemer === null} />
        </fieldset>
        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={
              !istGueltigerPflichtname(entwurf.name) ||
              !istGueltigeAnschrift(entwurf.anschrift) ||
              eigenschaften.gesperrt
            }
          >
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
