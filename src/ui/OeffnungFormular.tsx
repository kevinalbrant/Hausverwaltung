import { useState } from 'react'

/**
 * Der Kommentar, mit dem eine abgeschlossene Wirtschaftsperiode wieder geöffnet
 * wird.
 *
 * Ein eigenes Fenster für ein einziges Feld, und keine Rückfrage mit `confirm`:
 * der Kommentar ist nicht die Bestätigung einer Absicht, sondern die Antwort
 * auf die Frage, warum es von dieser Periode später zwei Stände geben wird.
 * Wer ihn eintippt, soll dabei lesen können, was das Öffnen bewirkt.
 *
 * Der Knopf bleibt gesperrt, solange nichts dasteht — die Anwendung weist
 * Leeres ohnehin ab, und eine Abweisung, die sich vorher ankündigt, ist die
 * bessere.
 */
export function OeffnungFormular(eigenschaften: {
  jahr: number
  fassung: number
  oeffnen: (kommentar: string) => Promise<void>
  abbrechen: () => void
}) {
  const [kommentar, setKommentar] = useState('')

  return (
    <form
      onSubmit={(ereignis) => {
        ereignis.preventDefault()
        void eigenschaften.oeffnen(kommentar)
      }}
    >
      <fieldset className="blank">
        <p className="nebenbei">
          Fassung {eigenschaften.fassung} der Wirtschaftsperiode {eigenschaften.jahr} bleibt
          erhalten und lesbar. Nach der Korrektur erzeugt der erneute Abschluss Fassung{' '}
          {eigenschaften.fassung + 1}.
        </p>

        <label>
          Grund der Korrektur
          <textarea
            value={kommentar}
            rows={3}
            onChange={(ereignis) => setKommentar(ereignis.target.value)}
          />
        </label>
      </fieldset>

      <div className="knopfreihe abschluss">
        <button type="submit" className="haupt" disabled={kommentar.trim() === ''}>
          Periode öffnen
        </button>
        <button type="button" onClick={eigenschaften.abbrechen}>
          Abbrechen
        </button>
      </div>
    </form>
  )
}
