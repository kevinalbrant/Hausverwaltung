import { useState } from 'react'

import { istSichereDezimalsumme, leseDezimalmenge } from '../eingaben/dezimal.ts'
import type { Einheit } from '../gemeinschaft/anwendung.ts'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Erfasst dieselbe Maßeinheit und Dezimalgenauigkeit für alle Einheiten. */
export function Verbrauchsformular(eigenschaften: {
  einheiten: readonly Einheit[]
  masseinheit: string
  dezimalstellen: number
  werte: ReadonlyMap<number, string | null>
  speichern: (
    masseinheit: string,
    dezimalstellen: number,
    werte: ReadonlyMap<number, string | null>,
  ) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [masseinheit, setMasseinheit] = useState(eigenschaften.masseinheit)
  const [dezimalstellen, setDezimalstellen] = useState(eigenschaften.dezimalstellen)
  const [mengen, setMengen] = useState(
    () => new Map(eigenschaften.einheiten.map((einheit) => [einheit.id, eigenschaften.werte.get(einheit.id) ?? ''])),
  )

  const leseergebnisse = [...mengen].map(([einheitId, text]) => ({
    einheitId,
    text,
    ergebnis: text.trim() === '' ? null : leseDezimalmenge(text, dezimalstellen),
  }))
  const ungueltigeEinheiten = new Set(
    leseergebnisse.flatMap(({ einheitId, ergebnis }) =>
      ergebnis === null || ergebnis.fehler === null ? [] : [einheitId],
    ),
  )
  const mengenSummeSicher = istSichereDezimalsumme(
    leseergebnisse.map(({ ergebnis }) =>
      ergebnis === null || ergebnis.fehler !== null ? null : ergebnis.menge,
    ),
  )
  const masseinheitGueltig = masseinheit.trim() !== '' && masseinheit.trim().length <= 40
  const gueltig = masseinheitGueltig && ungueltigeEinheiten.size === 0 && mengenSummeSicher
  const schritt = dezimalstellen === 0 ? '1' : `0,${'0'.repeat(dezimalstellen - 1)}1`

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (!gueltig) return
          void eigenschaften.speichern(
            masseinheit.trim(),
            dezimalstellen,
            new Map([...mengen].map(([einheitId, menge]) => [einheitId, menge.trim() === '' ? null : menge.trim()])),
          )
        }}
      >
        <p className="nebenbei">
          Direkt verbrauchte Mengen je Einheit. Das sind keine Zählerstände. Für diese Kostenart
          gilt eine gemeinsame Maßeinheit und Dezimalgenauigkeit.
        </p>
        <label className="mittel">
          Maßeinheit
          <input
            type="text"
            maxLength={40}
            value={masseinheit}
            aria-invalid={!masseinheitGueltig}
            placeholder="z. B. m³ oder kWh"
            onChange={(ereignis) => setMasseinheit(ereignis.target.value)}
          />
          {!masseinheitGueltig && <span className="feldmeldung">Bitte eine Maßeinheit mit höchstens 40 Zeichen eintragen.</span>}
        </label>
        <label className="kurz">
          Dezimalstellen
          <select
            value={dezimalstellen}
            onChange={(ereignis) => setDezimalstellen(Number(ereignis.target.value))}
          >
            {[0, 1, 2, 3, 4, 5, 6].map((stellen) => (
              <option key={stellen} value={stellen}>
                {stellen}
              </option>
            ))}
          </select>
        </label>
        <p className="nebenbei">
          Einheitliche Genauigkeit: höchstens {dezimalstellen} Nachkommastellen; Eingabeschritt {schritt}.
          Ein leeres Feld bleibt nicht erfasst, <code>0</code> ist eine ausdrücklich erfasste Menge.
        </p>
        {ungueltigeEinheiten.size === 0 && !mengenSummeSicher && (
          <p className="feldmeldung" role="status">
            Die Summe der Mengen ist zu groß, um sie zuverlässig zu verteilen.
          </p>
        )}
        <fieldset className="blank">
          {eigenschaften.einheiten.map((einheit) => {
            const menge = mengen.get(einheit.id) ?? ''
            const ergebnis = menge.trim() === '' ? null : leseDezimalmenge(menge, dezimalstellen)
            const ungueltig = ergebnis !== null && ergebnis.fehler !== null
            return (
              <label key={einheit.id} className="kurz">
                {einheit.bezeichnung} — direkt verbrauchte Menge ({masseinheit.trim() || 'Einheit'})
                <input
                  type="text"
                  inputMode="decimal"
                  value={menge}
                  aria-invalid={ungueltig}
                  placeholder={dezimalstellen === 0 ? '0' : `0,${'0'.repeat(dezimalstellen - 1)}1`}
                  onChange={(ereignis) =>
                    setMengen(new Map(mengen).set(einheit.id, ereignis.target.value))
                  }
                />
                {ergebnis !== null && ergebnis.fehler !== null && (
                  <span className="feldmeldung">
                    {meldetDezimalfehler(ergebnis.fehler, dezimalstellen)}
                  </span>
                )}
              </label>
            )
          })}
        </fieldset>

        <div className="knopfreihe abschluss">
          <button type="submit" className="haupt" disabled={!gueltig || eigenschaften.gesperrt}>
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

function meldetDezimalfehler(
  fehler: 'ungueltig' | 'zu-genau' | 'zu-gross',
  dezimalstellen: number,
): string {
  if (fehler === 'zu-genau') {
    return `Höchstens ${dezimalstellen} Nachkommastellen eingeben.`
  }
  if (fehler === 'zu-gross') return 'Die Menge ist zu groß, um sie zuverlässig zu verteilen.'
  return 'Nicht negative Dezimalzahl ohne Tausendertrennzeichen eingeben.'
}
