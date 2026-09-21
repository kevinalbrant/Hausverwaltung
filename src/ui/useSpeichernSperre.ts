import { useRef, useState } from 'react'

/**
 * Verhindert, dass ein Doppelklick (oder zweimal Enter) auf „Speichern" eine
 * zweite, überlappende Anfrage auslöst — die eigentliche Ursache doppelter
 * Datensätze, siehe ADR-0016. `geschuetzt` lässt nur einen Versuch gleichzeitig
 * durch und hebt die Sperre danach in jedem Fall wieder auf (Erfolg wie
 * Ablehnung), damit ein abgelehnter Versuch sich sofort wiederholen lässt.
 * `schliessenGesperrt` macht denselben Zustand für „Abbrechen"/„Schließen"
 * nutzbar, ohne dass `Dialog` selbst etwas von einer laufenden Anfrage wissen
 * müsste.
 *
 * Die Sperre selbst liegt in einem Ref und nicht nur im zurückgegebenen
 * `laeuft`-Zustand: zwei Klicks, die noch vor dem nächsten Rendern eintreffen
 * (ein echter Doppelklick, schnell genug ausgeführt), läsen sonst beide noch
 * den alten Stand „läuft nicht" — der Rückfall genau auf den Fehler, den dieser
 * Haken beheben soll. Das Ref wird synchron geprüft und gesetzt, bevor der
 * erste `await` greift.
 */
export function useSpeichernSperre() {
  const [laeuft, setLaeuft] = useState(false)
  const gesperrt = useRef(false)

  async function geschuetzt<T>(versuch: () => Promise<T>): Promise<T | undefined> {
    if (gesperrt.current) return undefined
    gesperrt.current = true
    setLaeuft(true)
    try {
      return await versuch()
    } finally {
      gesperrt.current = false
      setLaeuft(false)
    }
  }

  function schliessenGesperrt(schliessen: () => void): void {
    if (!gesperrt.current) schliessen()
  }

  return { laeuft, geschuetzt, schliessenGesperrt }
}
