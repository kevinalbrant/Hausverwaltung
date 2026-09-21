import { useState } from 'react'

import type { Bankkonto, Umbuchung, UmbuchungEingabe } from '../gemeinschaft/anwendung.ts'
import { heute } from './anzeige.ts'
import { zweckwort } from './BankkontoFormular.tsx'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/**
 * Erfasst eine Umbuchung zwischen zwei eigenen Bankkonten oder ändert sie.
 *
 * Ein Formular und nicht zwei: die Verschiebung ist ein Vorgang, und wer sie in
 * zwei Buchungen erfassen müsste, könnte die eine Hälfte anders eintragen als
 * die andere. Der Betrag hat deshalb auch keine Richtung — die sagen Herkunft
 * und Ziel.
 */
export function UmbuchungFormular(eigenschaften: {
  umbuchung: Umbuchung | null
  bankkonten: readonly Bankkonto[]
  speichern: (eingabe: UmbuchungEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { umbuchung, bankkonten } = eigenschaften

  const [datum, setDatum] = useState(umbuchung?.datum ?? heute())
  // Null hieße „unlesbar" und färbte das Feld rot, ehe jemand es angefasst hat.
  const [betragCent, setBetragCent] = useState<number | null>(umbuchung?.betragCent ?? 0)
  const [vonBankkontoId, setVon] = useState(umbuchung?.von.id ?? bankkonten[0]?.id ?? 0)
  const [nachBankkontoId, setNach] = useState(
    umbuchung?.nach.id ?? bankkonten.find((konto) => konto.id !== bankkonten[0]?.id)?.id ?? 0,
  )
  const [text, setText] = useState(umbuchung?.text ?? '')

  const dasselbeKonto = vonBankkontoId === nachBankkontoId
  const vollstaendig =
    datum !== '' && betragCent !== null && betragCent > 0 && !dasselbeKonto

  const kontoauswahl = (
    beschriftung: string,
    wert: number,
    aendern: (id: number) => void,
  ) => (
    <label>
      {beschriftung}
      <select value={wert} onChange={(ereignis) => aendern(Number(ereignis.target.value))}>
        {bankkonten.map((bankkonto) => (
          <option key={bankkonto.id} value={bankkonto.id}>
            {bankkonto.bezeichnung} ({zweckwort(bankkonto.zweck)})
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (betragCent === null) return
          void eigenschaften.speichern({
            datum,
            betragCent,
            vonBankkontoId,
            nachBankkontoId,
            text,
          })
        }}
      >
        <fieldset className="blank">
          <Feld beschriftung="Datum" wert={datum} aendern={setDatum} art="datum" breite="mittel" />

          <Zahlenfeld
            beschriftung="Betrag in €"
            wert={betragCent}
            aendern={setBetragCent}
            nachkommastellen={2}
          />

          {kontoauswahl('Von Bankkonto', vonBankkontoId, setVon)}
          {kontoauswahl('Auf Bankkonto', nachBankkontoId, setNach)}

          {dasselbeKonto && (
            <p className="abweichung" role="status">
              Herkunft und Ziel sind dasselbe Bankkonto — so bewegt sich nichts.
            </p>
          )}

          <Feld
            beschriftung="Text"
            wert={text}
            aendern={setText}
            platzhalter="z. B. Überweisung auf das Rücklagenkonto"
          />

          <p className="nebenbei">
            Eine Umbuchung hat keine Kostenart und geht in keine Verteilung ein. Was auf ein
            Rücklagenkonto fließt, erscheint in der Jahresabrechnung als Zuführung zur
            Erhaltungsrücklage.
          </p>
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={!vollstaendig || eigenschaften.gesperrt}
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
