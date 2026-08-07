import { useState } from 'react'

import type { Katalogeintrag, Kostenart, KostenartEingabe } from '../gemeinschaft/anwendung.ts'
import { Feld } from './Feld.tsx'

const freiBenannt = 'frei'

/**
 * Legt eine Kostenart an oder ändert sie.
 *
 * Der Betriebskostenkatalog steht zur Auswahl, damit die verwaltende Person ihn
 * nicht auswendig kennen muss; er füllt Bezeichnung und Umlagefähigkeit aus.
 * Danach ist beides gewöhnliche Eingabe — die Vorbelegung lässt sich anhaken
 * und abhaken wie jede andere Angabe auch, und nichts hält die Eingabe an, wenn
 * sie vom Katalog abweicht.
 */
export function KostenartFormular(eigenschaften: {
  kostenart: Kostenart | null
  betriebskostenkatalog: readonly Katalogeintrag[]
  speichern: (eingabe: KostenartEingabe) => Promise<void>
  abbrechen: () => void
}) {
  const { kostenart, betriebskostenkatalog } = eigenschaften

  const [bezeichnung, setBezeichnung] = useState(kostenart?.bezeichnung ?? '')
  const [umlagefaehig, setUmlagefaehig] = useState(kostenart?.umlagefaehig ?? false)
  const [auswahl, setAuswahl] = useState(freiBenannt)

  function ausKatalog(gewaehlt: string): void {
    setAuswahl(gewaehlt)
    const eintrag = betriebskostenkatalog.find((kandidat) => kandidat.bezeichnung === gewaehlt)
    if (eintrag === undefined) return

    setBezeichnung(eintrag.bezeichnung)
    setUmlagefaehig(eintrag.umlagefaehig)
  }

  const katalogeintrag = betriebskostenkatalog.find((eintrag) => eintrag.bezeichnung === bezeichnung)

  return (
    <form
      onSubmit={(ereignis) => {
        ereignis.preventDefault()
        void eigenschaften.speichern({ bezeichnung, umlagefaehig })
      }}
    >
      <fieldset>
        <legend>
          {kostenart === null ? 'Neue Kostenart' : `Kostenart ändern: ${kostenart.bezeichnung}`}
        </legend>

        {kostenart === null && (
          <label>
            Aus dem Betriebskostenkatalog
            <select value={auswahl} onChange={(ereignis) => ausKatalog(ereignis.target.value)}>
              <option value={freiBenannt}>— frei benennen —</option>
              {betriebskostenkatalog.map((eintrag) => (
                <option key={eintrag.bezeichnung} value={eintrag.bezeichnung}>
                  {eintrag.bezeichnung}
                </option>
              ))}
            </select>
          </label>
        )}

        <Feld beschriftung="Bezeichnung" wert={bezeichnung} aendern={setBezeichnung} />

        <label>
          <span>
            <input
              type="checkbox"
              checked={umlagefaehig}
              onChange={(ereignis) => setUmlagefaehig(ereignis.target.checked)}
            />{' '}
            Auf Mieter umlagefähig
          </span>
          {katalogeintrag !== undefined && (
            <span className="nebenbei">
              Der Katalog sieht {katalogeintrag.umlagefaehig ? 'umlagefähig' : 'nicht umlagefähig'} vor —{' '}
              {katalogeintrag.fundstelle}. Sie dürfen davon abweichen.
            </span>
          )}
        </label>
      </fieldset>

      <div className="knopfreihe">
        <button type="submit">Speichern</button>
        <button type="button" onClick={eigenschaften.abbrechen}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
