import { useState } from 'react'

import type {
  Eigentuemer,
  EigentuemerEingabe,
  EigentuemerwechselEingabe,
  Eigentumszuordnung,
  Einheit,
} from '../gemeinschaft/anwendung.ts'
import { alsTag } from './anzeige.ts'
import { EigentuemerFelder, leererEigentuemer } from './EigentuemerFormular.tsx'
import { Feld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

const neuerEigentuemer = 'neu'

/**
 * Die Eigentümerfolge einer Einheit: was bisher gilt, und der Wechsel, der
 * hinzukommt.
 *
 * Beides in einem Fenster, weil das eine ohne das andere nicht zu beurteilen
 * ist — ob ein Stichtag stimmt, sieht nur, wer den davorliegenden Abschnitt
 * daneben hat.
 */
export function EigentuemerwechselFormular(eigenschaften: {
  einheit: Einheit
  zuordnungen: readonly Eigentumszuordnung[]
  eigentuemer: readonly Eigentuemer[]
  eigentuemerAnlegen: (eingabe: EigentuemerEingabe) => Promise<number>
  erfassen: (eingabe: EigentuemerwechselEingabe) => Promise<void>
  zuruecknehmen: (ab: string) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { einheit, zuordnungen, eigentuemer } = eigenschaften

  const [ab, setAb] = useState('')
  const [auswahl, setAuswahl] = useState<string>(
    eigentuemer[0]?.id.toString() ?? neuerEigentuemer,
  )
  const [entwurf, setEntwurf] = useState<EigentuemerEingabe>(leererEigentuemer)

  async function absenden(ereignis: React.FormEvent) {
    ereignis.preventDefault()

    const eigentuemerId =
      auswahl === neuerEigentuemer
        ? await eigenschaften.eigentuemerAnlegen(entwurf)
        : Number(auswahl)

    await eigenschaften.erfassen({ einheitId: einheit.id, eigentuemerId, ab })
  }

  return (
    <div className="speicherflaeche">
      <form onSubmit={(ereignis) => void absenden(ereignis)}>
        <table>
          <thead>
            <tr>
              <th scope="col">Gehört ab</th>
              <th scope="col">Eigentümer</th>
              <th scope="col">
                <span className="nur-fuer-vorleser">Zurücknehmen</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {zuordnungen.map(({ ab, eigentuemer: person }) => (
              <tr key={ab ?? 'seit-jeher'}>
                <td>{ab === null ? 'seit jeher' : alsTag(ab)}</td>
                <td>{person.name}</td>
                <td>
                  {/* Die erste Zuordnung bleibt: ohne sie gehörte die Einheit
                      niemandem. Sie wird über „Ändern" berichtigt. */}
                  {ab !== null && (
                    <button
                      type="button"
                      className="leise"
                      onClick={() => void eigenschaften.zuruecknehmen(ab)}
                    >
                      Zurücknehmen
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <fieldset>
          <legend>Wechsel erfassen</legend>
          <Feld beschriftung="Stichtag" wert={ab} aendern={setAb} art="datum" breite="kurz" />
          <label>
            Gehört ab dann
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
          <p className="nebenbei">
            Ab diesem Tag geht die Abrechnung an den neuen Eigentümer. Bereits abgeschlossene
            Fassungen bleiben an den gerichtet, dem die Einheit damals gehörte.
          </p>
        </fieldset>

        <div className="knopfreihe abschluss">
          <button type="submit" className="haupt" disabled={ab === '' || eigenschaften.gesperrt}>
            {eigenschaften.gesperrt ? 'Erfasst …' : 'Wechsel erfassen'}
          </button>
          <button type="button" onClick={eigenschaften.abbrechen} disabled={eigenschaften.gesperrt}>
            Schließen
          </button>
        </div>
      </form>
      {eigenschaften.gesperrt && <Ladezeichen />}
    </div>
  )
}
