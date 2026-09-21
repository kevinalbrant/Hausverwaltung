import { useState } from 'react'

import type { Katalogeintrag, Kostenart, KostenartEingabe } from '../gemeinschaft/anwendung.ts'
import { istGueltigerPflichtname } from '../eingaben/pruefung.ts'
import { Feld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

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
  gesperrt: boolean
}) {
  const { kostenart, betriebskostenkatalog } = eigenschaften
  const neu = kostenart === null

  const [bezeichnung, setBezeichnung] = useState(kostenart?.bezeichnung ?? '')
  const [auswahl, setAuswahl] = useState(freiBenannt)

  /**
   * Das Häkchen führt sich selbst, sobald die verwaltende Person es einmal
   * angefasst hat. Bis dahin folgt es dem Katalog — auch dann, wenn die
   * Bezeichnung nicht ausgewählt, sondern getippt wurde. Sonst stünde unter dem
   * Feld „der Katalog sieht umlagefähig vor", während das leere Häkchen
   * daneben das Gegenteil speichern würde.
   */
  const [eigeneAngabe, setEigeneAngabe] = useState<boolean | null>(
    kostenart === null ? null : kostenart.umlagefaehig,
  )

  const katalogeintrag = betriebskostenkatalog.find((eintrag) => eintrag.bezeichnung === bezeichnung)
  const umlagefaehig = eigeneAngabe ?? katalogeintrag?.umlagefaehig ?? false

  function ausKatalog(gewaehlt: string): void {
    setAuswahl(gewaehlt)
    const eintrag = betriebskostenkatalog.find((kandidat) => kandidat.bezeichnung === gewaehlt)
    if (eintrag !== undefined) setBezeichnung(eintrag.bezeichnung)
  }

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          void eigenschaften.speichern({ bezeichnung, umlagefaehig })
        }}
      >
        <fieldset className="blank">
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

          <Feld
            beschriftung="Bezeichnung"
            wert={bezeichnung}
            aendern={setBezeichnung}
            art="name"
            platzhalter="z. B. Verwaltungskosten"
            neu={neu}
          />

          <label>
            <span>
              <input
                type="checkbox"
                checked={umlagefaehig}
                onChange={(ereignis) => setEigeneAngabe(ereignis.target.checked)}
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

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={!istGueltigerPflichtname(bezeichnung) || eigenschaften.gesperrt}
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
