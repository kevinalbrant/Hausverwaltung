import { useState } from 'react'

import type { Bankkonto, BankkontoEingabe, Bankkontozweck } from '../gemeinschaft/anwendung.ts'
import { istGueltigerPflichtname } from '../eingaben/pruefung.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Die Zwecke mit dem Satz, der sagt, was ihre Wahl für die Buchungen bedeutet. */
export const zwecke: ReadonlyArray<{
  readonly wert: Bankkontozweck
  readonly beschriftung: string
  readonly folge: string
}> = [
  {
    wert: 'bewirtschaftung',
    beschriftung: 'Bewirtschaftung',
    folge: 'Buchungen auf diesem Konto gehen im Regelfall in die Verteilung auf die Einheiten ein.',
  },
  {
    wert: 'erhaltungsruecklage',
    beschriftung: 'Erhaltungsrücklage',
    folge:
      'Buchungen auf diesem Konto gehen im Regelfall nicht in die Verteilung ein — was aus der Rücklage bezahlt wird, ist bereits aufgebracht.',
  },
]

/**
 * Wie ein Zweck heißt, wo er nur benannt und nicht gewählt wird — in der Liste
 * der Bankkonten und im Buchungsformular. Ein zweites Wort für dasselbe wäre
 * die Art Unterschied, die man für einen Unterschied hält.
 */
export function zweckwort(zweck: Bankkontozweck): string {
  return zwecke.find((eintrag) => eintrag.wert === zweck)?.beschriftung ?? zweck
}

/**
 * Legt ein Bankkonto an oder ändert es.
 *
 * Der Zweck steht mit seiner Folge da, weil er nicht nur benennt, sondern wirkt:
 * er belegt die Umlagerelevanz jeder neuen Rechnung vor. Für bereits erfasste
 * Rechnungen ändert ein Wechsel nichts — auch das sagt das Formular, damit
 * niemand ihn für eine Korrektur hält.
 */
export function BankkontoFormular(eigenschaften: {
  bankkonto: Bankkonto | null
  jahr: number
  speichern: (eingabe: BankkontoEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { bankkonto } = eigenschaften
  const neu = bankkonto === null

  const [bezeichnung, setBezeichnung] = useState(bankkonto?.bezeichnung ?? '')
  const [zweck, setZweck] = useState<Bankkontozweck>(bankkonto?.zweck ?? 'bewirtschaftung')
  const [anfangsbestandCent, setAnfangsbestandCent] = useState<number | null>(bankkonto?.anfangsbestandCent ?? null)
  const [bestandGueltig, setBestandGueltig] = useState(anfangsbestandCent !== null)
  const [bestandBeruehrt, setBestandBeruehrt] = useState(false)
  const bestandPflicht = neu || bankkonto?.anfangsbestandCent !== null || bestandBeruehrt
  const anfangsjahr = bankkonto?.anfangsjahr ?? eigenschaften.jahr

  const gewaehlt = zwecke.find((eintrag) => eintrag.wert === zweck)

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (bestandPflicht && (anfangsbestandCent === null || !bestandGueltig)) return
          void eigenschaften.speichern({
            bezeichnung,
            zweck,
            ...(anfangsbestandCent !== null && bestandGueltig
              ? { anfangsbestandCent, anfangsjahr }
              : {}),
          })
        }}
      >
        <fieldset className="blank">
          <Feld
            beschriftung="Bezeichnung"
            wert={bezeichnung}
            aendern={setBezeichnung}
            art="name"
            platzhalter="z. B. Girokonto WEG"
            neu={neu}
          />

          <div>
            <Zahlenfeld
              beschriftung={`Anfangsbestand zu Beginn von ${anfangsjahr} (€)`}
              wert={anfangsbestandCent}
              aendern={(wert) => {
                setBestandBeruehrt(true)
                setAnfangsbestandCent(wert)
              }}
              nachkommastellen={2}
              darfNegativ
              gueltigkeitAendern={setBestandGueltig}
              neu={neu}
            />
            <p className="nebenbei">Folgejahre übernehmen den berechneten Endbestand automatisch als Anfang.</p>
          </div>

          <label>
            Zweck
            <select
              value={zweck}
              onChange={(ereignis) => setZweck(ereignis.target.value as Bankkontozweck)}
            >
              {zwecke.map((eintrag) => (
                <option key={eintrag.wert} value={eintrag.wert}>
                  {eintrag.beschriftung}
                </option>
              ))}
            </select>
            <span className="nebenbei">{gewaehlt?.folge}</span>
          </label>

          {bankkonto !== null && (
            <p className="nebenbei">
              Ein anderer Zweck wirkt auf künftige Buchungen. Bereits erfasste behalten ihr
              Umlage-Merkmal.
            </p>
          )}
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={
              !istGueltigerPflichtname(bezeichnung) ||
              (bestandPflicht && (anfangsbestandCent === null || !bestandGueltig)) ||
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
