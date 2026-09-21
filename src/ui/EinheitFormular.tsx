import { useState } from 'react'

import type {
  Eigentuemer,
  EigentuemerEingabe,
  Einheit,
  EinheitEingabe,
} from '../gemeinschaft/anwendung.ts'
import { istGueltigeAnschrift, istGueltigerPflichtname } from '../eingaben/pruefung.ts'
import { EigentuemerFelder, leererEigentuemer } from './EigentuemerFormular.tsx'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

const neuerEigentuemer = 'neu'

/**
 * Legt eine Einheit an oder ändert sie. Der Eigentümer wird ausgewählt oder in
 * denselben Arbeitsschritt hinein neu angelegt — getrennte Wege dafür wären in
 * einem Haus mit acht Einheiten mehr Weg als Nutzen.
 *
 * Gemeint ist dabei der **erste** Eigentümer der Einheit und nicht der heutige:
 * ein Verkauf wird als Eigentümerwechsel mit Stichtag erfasst. Wer ihn hier
 * einträgt, schriebe ihn in jede Abrechnung zurück, die es von dieser Einheit
 * gibt.
 */
export function EinheitFormular(eigenschaften: {
  einheit: Einheit | null
  /** Der Anfang der Eigentümerfolge — `null` bei einer neuen Einheit. */
  ersterEigentuemer: Eigentuemer | null
  eigentuemer: readonly Eigentuemer[]
  eigentuemerAnlegen: (eingabe: EigentuemerEingabe) => Promise<number>
  speichern: (eingabe: EinheitEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { einheit, eigentuemer } = eigenschaften
  const neu = einheit === null

  const [bezeichnung, setBezeichnung] = useState(einheit?.bezeichnung ?? '')
  const [miteigentumsanteil, setMiteigentumsanteil] = useState<number | null>(
    einheit?.miteigentumsanteil ?? 0,
  )
  const [wohnflaeche, setWohnflaeche] = useState<number | null>(
    einheit?.wohnflaecheQuadratdezimeter ?? 0,
  )
  const [auswahl, setAuswahl] = useState<string>(
    eigenschaften.ersterEigentuemer?.id.toString() ??
      eigentuemer[0]?.id.toString() ??
      neuerEigentuemer,
  )
  const [entwurf, setEntwurf] = useState<EigentuemerEingabe>(leererEigentuemer)

  const neuerEigentuemerGueltig =
    auswahl !== neuerEigentuemer ||
    (istGueltigerPflichtname(entwurf.name) && istGueltigeAnschrift(entwurf.anschrift))

  const vollstaendig =
    istGueltigerPflichtname(bezeichnung) &&
    miteigentumsanteil !== null &&
    wohnflaeche !== null &&
    neuerEigentuemerGueltig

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
    <div className="speicherflaeche">
      <form onSubmit={(ereignis) => void absenden(ereignis)}>
        <fieldset className="blank">
          <Feld
            beschriftung="Bezeichnung"
            wert={bezeichnung}
            aendern={setBezeichnung}
            art="name"
            platzhalter="z. B. Wohnung 1 EG"
            neu={neu}
          />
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
          <legend>Erster Eigentümer</legend>
          <label>
            Gehörte ursprünglich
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
            <EigentuemerFelder eigentuemer={entwurf} aendern={setEntwurf} neu />
          )}
          {einheit !== null && (
            <p className="nebenbei">
              Hier steht der Anfang der Eigentümerfolge — die Angabe wirkt bis in die erste
              Abrechnung dieser Einheit zurück. Einen Verkauf erfassen Sie über „Wechsel“.
            </p>
          )}
        </fieldset>

        <div className="knopfreihe abschluss">
          <button type="submit" className="haupt" disabled={!vollstaendig || eigenschaften.gesperrt}>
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
