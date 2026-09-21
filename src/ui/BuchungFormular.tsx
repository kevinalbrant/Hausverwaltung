import { useState } from 'react'

import type { Bankkonto, Buchung, BuchungEingabe, Kostenart } from '../gemeinschaft/anwendung.ts'
// Die Vorbelegung ist eine fachliche Regel und keine Anzeige — sie kommt
// deshalb aus den Begriffen und wird hier nicht ein zweites Mal formuliert.
// `begriffe.ts` hängt an nichts und lässt sich mitbauen.
import { vorbelegungUmlagerelevanz } from '../gemeinschaft/begriffe.ts'
import { istGueltigerPflichtname } from '../eingaben/pruefung.ts'
import { heute } from './anzeige.ts'
import { zweckwort } from './BankkontoFormular.tsx'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

type Richtung = 'abfluss' | 'zufluss'

/**
 * Erfasst eine Buchung oder ändert sie.
 *
 * Das Vorzeichen ist im Feld eine Richtung und keine Rechenoperation: wer eine
 * Rechnung erfasst, denkt „125 € gezahlt" und nicht „minus 12500". Gespeichert
 * wird daraus der vorzeichenbehaftete Betrag in Cent.
 */
export function BuchungFormular(eigenschaften: {
  buchung: Buchung | null
  bankkonten: readonly Bankkonto[]
  kostenarten: readonly Kostenart[]
  speichern: (eingabe: BuchungEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { buchung, bankkonten, kostenarten } = eigenschaften
  const neu = buchung === null

  const [datum, setDatum] = useState(buchung?.datum ?? heute())
  const [richtung, setRichtung] = useState<Richtung>(
    buchung !== null && buchung.betragCent > 0 ? 'zufluss' : 'abfluss',
  )
  // Null hieße „unlesbar" und färbte das Feld rot, ehe jemand es angefasst hat.
  const [betragCent, setBetragCent] = useState<number | null>(Math.abs(buchung?.betragCent ?? 0))
  const [bankkontoId, setBankkontoId] = useState(
    buchung?.bankkonto.id ?? bankkonten[0]?.id ?? 0,
  )
  const [kostenartId, setKostenartId] = useState(buchung?.kostenart.id ?? kostenarten[0]?.id ?? 0)
  const [text, setText] = useState(buchung?.text ?? '')

  /**
   * Das Häkchen führt sich selbst, sobald die verwaltende Person es einmal
   * angefasst hat. Bis dahin folgt es dem Zweck des gewählten Kontos — auch
   * dann, wenn dieses erst nachträglich gewechselt wird. Sonst stünde unter dem
   * Feld „das Rücklagenkonto sieht nicht umlagerelevant vor", während das
   * gesetzte Häkchen daneben das Gegenteil speichern würde.
   */
  const [eigeneAngabe, setEigeneAngabe] = useState<boolean | null>(
    buchung === null ? null : buchung.umlagerelevant,
  )

  const gewaehltesBankkonto = bankkonten.find((kandidat) => kandidat.id === bankkontoId)
  const vorbelegt =
    gewaehltesBankkonto !== undefined && vorbelegungUmlagerelevanz(gewaehltesBankkonto.zweck)
  const umlagerelevant = eigeneAngabe ?? vorbelegt

  const vollstaendig =
    betragCent !== null &&
    betragCent !== 0 &&
    datum !== '' &&
    gewaehltesBankkonto !== undefined &&
    istGueltigerPflichtname(text)

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (betragCent === null) return
          void eigenschaften.speichern({
            datum,
            betragCent: richtung === 'abfluss' ? -betragCent : betragCent,
            bankkontoId,
            kostenartId,
            text,
            umlagerelevant,
          })
        }}
      >
        <fieldset className="blank">
          <Feld beschriftung="Datum" wert={datum} aendern={setDatum} art="datum" breite="mittel" />

          <label className="kurz">
            Richtung
            <select
              value={richtung}
              onChange={(ereignis) => setRichtung(ereignis.target.value as Richtung)}
            >
              <option value="abfluss">Abfluss</option>
              <option value="zufluss">Zufluss</option>
            </select>
          </label>

          <Zahlenfeld
            beschriftung="Betrag in €"
            wert={betragCent}
            aendern={setBetragCent}
            nachkommastellen={2}
            meldungFalls={(wert) =>
              wert === 0 ? 'Bitte einen Betrag ungleich 0,00 € eintragen.' : null
            }
            neu={neu}
          />

          <label>
            Bankkonto
            <select
              value={bankkontoId}
              onChange={(ereignis) => setBankkontoId(Number(ereignis.target.value))}
            >
              {bankkonten.map((bankkonto) => (
                <option key={bankkonto.id} value={bankkonto.id}>
                  {bankkonto.bezeichnung}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kostenart
            <select
              value={kostenartId}
              onChange={(ereignis) => setKostenartId(Number(ereignis.target.value))}
            >
              {kostenarten.map((kostenart) => (
                <option key={kostenart.id} value={kostenart.id}>
                  {kostenart.bezeichnung}
                </option>
              ))}
            </select>
          </label>

          <Feld
            beschriftung="Text"
            wert={text}
            aendern={setText}
            art="name"
            platzhalter="z. B. Treppenhausreinigung 2025"
            neu={neu}
          />

          <label>
            <span>
              <input
                type="checkbox"
                checked={umlagerelevant}
                onChange={(ereignis) => setEigeneAngabe(ereignis.target.checked)}
              />{' '}
              Geht in die Verteilung auf die Einheiten ein
            </span>
            {gewaehltesBankkonto !== undefined && (
              <span className="nebenbei">
                Der Zweck „{zweckwort(gewaehltesBankkonto.zweck)}" sieht {vorbelegt ? '' : 'nicht '}
                umlagerelevant vor. Sie dürfen davon abweichen.
              </span>
            )}
          </label>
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
