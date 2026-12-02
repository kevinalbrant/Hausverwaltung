import { useState } from 'react'

import type {
  Bankkonto,
  Eigentuemer,
  Vorschuss,
  VorschussEingabe,
} from '../gemeinschaft/anwendung.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'
import { monatsnamen } from './monate.ts'

/** Wohin das Geld fließt — zur Gemeinschaft oder zurück an den Eigentümer. */
type Art = 'zahlung' | 'erstattung'

/**
 * Erfasst einen Vorschuss oder ändert ihn.
 *
 * Das Vorzeichen ist im Feld eine Art und keine Rechenoperation, wie bei der
 * Buchung: wer ein Guthaben zurücküberweist, denkt „340 € erstattet" und nicht
 * „minus 34000". Gespeichert wird daraus der vorzeichenbehaftete Betrag.
 *
 * Das Bankkonto ist Pflicht: der Vorschuss ist die Geldbewegung selbst und
 * zählt auf dessen Stand (ADR-0011). Dieselbe Zahlung daneben noch als Buchung
 * zu erfassen, wäre sie doppelt.
 */
export function VorschussFormular(eigenschaften: {
  vorschuss: Vorschuss | null
  eigentuemer: readonly Eigentuemer[]
  bankkonten: readonly Bankkonto[]
  jahre: readonly number[]
  /**
   * Das Jahr, das die Jahresübersicht gerade zeigt. Es wird für eine neue
   * Zahlung vorbelegt; das Formular lässt die Zuordnung bewusst ändern.
   */
  jahr: number | null
  speichern: (eingabe: VorschussEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { vorschuss, eigentuemer, bankkonten } = eigenschaften

  const [zuordnungsjahr, setZuordnungsjahr] = useState(
    vorschuss?.zuordnungsjahr ?? eigenschaften.jahr ?? 0,
  )
  const [datum, setDatum] = useState(vorschuss?.datum ?? '')
  const [zuordnungsmonat, setZuordnungsmonat] = useState(
    vorschuss?.zuordnungsmonat?.toString() ?? '',
  )
  const [art, setArt] = useState<Art>(
    vorschuss !== null && vorschuss.betragCent < 0 ? 'erstattung' : 'zahlung',
  )
  // Null hieße „unlesbar" und färbte das Feld rot, ehe jemand es angefasst hat.
  const [betragCent, setBetragCent] = useState<number | null>(
    Math.abs(vorschuss?.betragCent ?? 0),
  )
  const [eigentuemerId, setEigentuemerId] = useState(
    vorschuss?.eigentuemerId ?? eigentuemer[0]?.id ?? 0,
  )
  const [bankkontoId, setBankkontoId] = useState(
    vorschuss?.bankkontoId ?? bankkonten[0]?.id ?? 0,
  )

  const vollstaendig =
    betragCent !== null && zuordnungsjahr !== 0 && eigentuemer.length > 0 && bankkonten.length > 0

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (betragCent === null) return
          void eigenschaften.speichern({
            zuordnungsjahr,
            zuordnungsmonat: zuordnungsmonat === '' ? null : Number(zuordnungsmonat),
            datum: datum === '' ? null : datum,
            betragCent: art === 'erstattung' ? -betragCent : betragCent,
            eigentuemerId,
            bankkontoId,
          })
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

          <label>
            Monat im Zuordnungsjahr (optional)
            <select
              value={zuordnungsmonat}
              onChange={(ereignis) => setZuordnungsmonat(ereignis.target.value)}
            >
              <option value="">Kein Monat zugeordnet</option>
              {monatsnamen.map((monat, index) => (
                <option key={monat} value={index + 1}>
                  {monat}
                </option>
              ))}
            </select>
          </label>

          <label>
            Zuordnungsjahr
            <select
              value={zuordnungsjahr}
              onChange={(ereignis) => setZuordnungsjahr(Number(ereignis.target.value))}
            >
              {eigenschaften.jahre.map((jahr) => (
                <option key={jahr} value={jahr}>
                  {jahr}
                </option>
              ))}
            </select>
          </label>

          <Feld
            beschriftung="Tatsächlicher Zahlungstag (optional)"
            wert={datum}
            aendern={setDatum}
            art="datum"
            breite="mittel"
          />

          <label className="kurz">
            Art
            <select value={art} onChange={(ereignis) => setArt(ereignis.target.value as Art)}>
              <option value="zahlung">Zahlung</option>
              <option value="erstattung">Erstattung</option>
            </select>
          </label>

          <Zahlenfeld
            beschriftung="Betrag in €"
            wert={betragCent}
            aendern={setBetragCent}
            nachkommastellen={2}
          />

          <label>
            Bankkonto
            <select
              value={bankkontoId}
              onChange={(ereignis) => setBankkontoId(Number(ereignis.target.value))}
            >
              {bankkonten.map((konto) => (
                <option key={konto.id} value={konto.id}>
                  {konto.bezeichnung}
                </option>
              ))}
            </select>
          </label>

          <p className="nebenbei">
            Das Zuordnungsjahr bestimmt, zu welcher Jahresabrechnung die Zahlung gehört. Der optionale
            Monat ordnet sie innerhalb dieses Jahres ein; beides erfindet keinen tatsächlichen
            Zahlungstag. Ein bekannter Zahlungstag bleibt zusätzliche Information und kann in ein
            anderes Jahr fallen. Die Zahlung verändert den Stand des gewählten Bankkontos, eine
            zusätzliche Buchung braucht es nicht. Eine Erstattung mindert den Zahlungssaldo, die
            Rückstandsanzeige des Wirtschaftsplans lässt sie aus.
          </p>

          {bankkonten.length === 0 && (
            <p className="abweichung" role="status">
              Ohne Bankkonto lässt sich kein Vorschuss erfassen. Legen Sie im Bereich Rechnungen zuerst
              eines an.
            </p>
          )}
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
