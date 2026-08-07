import { useState } from 'react'

import type {
  Eigentuemer,
  EigentuemerEingabe,
  Einheit,
  EinheitEingabe,
} from '../gemeinschaft/anwendung.ts'
import { EigentuemerFelder, leererEigentuemer } from './EigentuemerFormular.tsx'
import { Feld, Zahlenfeld } from './Feld.tsx'

const neuerEigentuemer = 'neu'

/**
 * Legt eine Einheit an oder ändert sie. Der Eigentümer wird ausgewählt oder in
 * denselben Arbeitsschritt hinein neu angelegt — getrennte Wege dafür wären in
 * einem Haus mit acht Einheiten mehr Weg als Nutzen.
 */
export function EinheitFormular(eigenschaften: {
  einheit: Einheit | null
  eigentuemer: readonly Eigentuemer[]
  eigentuemerAnlegen: (eingabe: EigentuemerEingabe) => Promise<number>
  speichern: (eingabe: EinheitEingabe) => Promise<void>
  abbrechen: () => void
}) {
  const { einheit, eigentuemer } = eigenschaften

  const [bezeichnung, setBezeichnung] = useState(einheit?.bezeichnung ?? '')
  const [miteigentumsanteil, setMiteigentumsanteil] = useState<number | null>(
    einheit?.miteigentumsanteil ?? 0,
  )
  const [wohnflaeche, setWohnflaeche] = useState<number | null>(
    einheit?.wohnflaecheQuadratdezimeter ?? 0,
  )
  const [auswahl, setAuswahl] = useState<string>(
    einheit === null
      ? (eigentuemer[0]?.id.toString() ?? neuerEigentuemer)
      : einheit.eigentuemer.id.toString(),
  )
  const [entwurf, setEntwurf] = useState<EigentuemerEingabe>(leererEigentuemer)

  const vollstaendig = miteigentumsanteil !== null && wohnflaeche !== null

  async function absenden(ereignis: React.FormEvent) {
    ereignis.preventDefault()
    if (miteigentumsanteil === null || wohnflaeche === null) return

    const eigentuemerId =
      auswahl === neuerEigentuemer
        ? await eigenschaften.eigentuemerAnlegen(entwurf)
        : Number(auswahl)

    await eigenschaften.speichern({
      bezeichnung,
      miteigentumsanteil,
      wohnflaecheQuadratdezimeter: wohnflaeche,
      eigentuemerId,
    })
  }

  return (
    <form onSubmit={(ereignis) => void absenden(ereignis)}>
      <fieldset>
        <legend>
          {einheit === null ? 'Neue Einheit' : `Einheit ändern: ${einheit.bezeichnung}`}
        </legend>
        <Feld beschriftung="Bezeichnung" wert={bezeichnung} aendern={setBezeichnung} />
        <Zahlenfeld
          beschriftung="Miteigentumsanteil"
          wert={miteigentumsanteil}
          aendern={setMiteigentumsanteil}
        />
        <Zahlenfeld
          beschriftung="Wohnfläche in m²"
          wert={wohnflaeche}
          aendern={setWohnflaeche}
          nachkommastellen={2}
        />
      </fieldset>

      <fieldset>
        <legend>Eigentümer</legend>
        <label>
          Gehört
          <select value={auswahl} onChange={(ereignis) => setAuswahl(ereignis.target.value)}>
            {eigentuemer.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
            <option value={neuerEigentuemer}>— neuer Eigentümer —</option>
          </select>
        </label>
        {auswahl === neuerEigentuemer && (
          <EigentuemerFelder eigentuemer={entwurf} aendern={setEntwurf} />
        )}
      </fieldset>

      <div className="knopfreihe">
        <button type="submit" className="haupt" disabled={!vollstaendig}>
          Speichern
        </button>
        <button type="button" onClick={eigenschaften.abbrechen}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
