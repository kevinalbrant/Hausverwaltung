import { useState } from 'react'

import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Erfasst den Ist-Nettozufluss des Jahres unabhängig von den Kontoständen. */
export function JahresbetragErhaltungsruecklageFormular(eigenschaften: {
  wert: number | null
  speichern: (nettoZugefuehrtCent: number) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [nettoZugefuehrtCent, setNettoZugefuehrtCent] = useState<number | null>(eigenschaften.wert)

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (nettoZugefuehrtCent !== null) void eigenschaften.speichern(nettoZugefuehrtCent)
        }}
      >
        <p className="nebenbei">
          Einzahlungen sind positiv. Rückübertragungen mindern den Nettobetrag und können ihn
          negativ machen. In der Abrechnung erscheint die Zuführung mit umgekehrtem Vorzeichen.
          Ein hier erfasster Ist-Betrag ersetzt die aus Umbuchungen abgeleitete Summe.
        </p>
        <fieldset className="blank">
          <Zahlenfeld
            beschriftung="Ist-Nettozuführung zur Erhaltungsrücklage (€)"
            wert={nettoZugefuehrtCent}
            nachkommastellen={2}
            breite="mittel"
            darfNegativ
            aendern={setNettoZugefuehrtCent}
          />
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={nettoZugefuehrtCent === null || eigenschaften.gesperrt}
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
