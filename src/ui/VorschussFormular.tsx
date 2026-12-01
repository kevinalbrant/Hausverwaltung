import { useState } from 'react'

import type {
  Bankkonto,
  Eigentuemer,
  Vorschuss,
  VorschussEingabe,
} from '../gemeinschaft/anwendung.ts'
import { heute } from './anzeige.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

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
  /**
   * Die gezeigte Periode. Sie belegt das Datum vor, wenn ein anderes Jahr
   * abgerechnet wird als das laufende — sonst landete jede Nacherfassung
   * versehentlich im heutigen Jahr und damit in der falschen Periode.
   */
  jahr: number | null
  speichern: (eingabe: VorschussEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { vorschuss, eigentuemer, bankkonten } = eigenschaften

  const [datum, setDatum] = useState(vorschuss?.datum ?? erstesFeldDatum(eigenschaften.jahr))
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
    betragCent !== null && datum !== '' && eigentuemer.length > 0 && bankkonten.length > 0

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (betragCent === null) return
          void eigenschaften.speichern({
            datum,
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

          <Feld
            beschriftung="Zahlungsdatum"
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
            Der Vorschuss zählt in die Wirtschaftsperiode, in die sein Zahlungsdatum fällt, und ändert
            den Stand des gewählten Bankkontos — eine zusätzliche Buchung braucht es dafür nicht. Eine
            Erstattung ist die Rückzahlung eines Guthabens: sie mindert den Kontostand und das, was in
            ihrer Periode von diesem Eigentümer eingegangen ist. Die Rückstandsanzeige des
            Wirtschaftsplans lässt sie aus.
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
