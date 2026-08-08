import { useState } from 'react'

import type { Eigentuemer, Vorschuss, VorschussEingabe } from '../gemeinschaft/anwendung.ts'
import { heute } from './anzeige.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'

/**
 * Erfasst einen Vorschuss oder ändert ihn.
 *
 * Kein Feld für die Richtung wie beim Erfassen einer Buchung: ein Vorschuss
 * fließt der Gemeinschaft zu, und mehr ist hier nicht zu entscheiden.
 */
export function VorschussFormular(eigenschaften: {
  vorschuss: Vorschuss | null
  eigentuemer: readonly Eigentuemer[]
  /**
   * Die gezeigte Periode. Sie belegt das Datum vor, wenn ein anderes Jahr
   * abgerechnet wird als das laufende — sonst landete jede Nacherfassung
   * versehentlich im heutigen Jahr und damit in der falschen Periode.
   */
  jahr: number | null
  speichern: (eingabe: VorschussEingabe) => Promise<void>
  abbrechen: () => void
}) {
  const { vorschuss, eigentuemer } = eigenschaften

  const [datum, setDatum] = useState(vorschuss?.datum ?? erstesFeldDatum(eigenschaften.jahr))
  // Null hieße „unlesbar" und färbte das Feld rot, ehe jemand es angefasst hat.
  const [betragCent, setBetragCent] = useState<number | null>(vorschuss?.betragCent ?? 0)
  const [eigentuemerId, setEigentuemerId] = useState(
    vorschuss?.eigentuemerId ?? eigentuemer[0]?.id ?? 0,
  )

  const vollstaendig = betragCent !== null && datum !== '' && eigentuemer.length > 0

  return (
    <form
      onSubmit={(ereignis) => {
        ereignis.preventDefault()
        if (betragCent === null) return
        void eigenschaften.speichern({ datum, betragCent, eigentuemerId })
      }}
    >
      <fieldset className="blank">
        <label>
          Eigentümer
          <select
            value={eigentuemerId}
            onChange={(ereignis) => setEigentuemerId(Number(ereignis.target.value))}
          >
            {eigentuemer.map((eintrag) => (
              <option key={eintrag.id} value={eintrag.id}>
                {eintrag.name}
              </option>
            ))}
          </select>
        </label>

        <Feld
          beschriftung="Zahlungsdatum"
          wert={datum}
          aendern={setDatum}
          art="datum"
          breite="mittel"
        />

        <Zahlenfeld
          beschriftung="Betrag in €"
          wert={betragCent}
          aendern={setBetragCent}
          nachkommastellen={2}
        />

        <p className="nebenbei">
          Der Vorschuss zählt in die Wirtschaftsperiode, in die sein Zahlungsdatum fällt.
        </p>
      </fieldset>

      <div className="knopfreihe abschluss">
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

/**
 * Das vorgeschlagene Datum: heute, solange die gezeigte Periode das laufende
 * Jahr ist — sonst deren erster Tag. Wer 2025 nacherfasst, soll nicht bei jeder
 * Zahlung das Jahr zurückstellen müssen und dabei einmal vergessen, es zu tun.
 */
function erstesFeldDatum(jahr: number | null): string {
  const heutigerTag = heute()
  if (jahr === null || heutigerTag.startsWith(String(jahr))) return heutigerTag
  return `${jahr}-01-01`
}
