/**
 * Ein drehendes Ladezeichen über dem umgebenden Bereich, solange eine
 * Speichern-Anfrage läuft (siehe `useSpeichernSperre`). Der umgebende Bereich
 * braucht `position: relative` (Klasse `speicherflaeche`).
 *
 * `seitenweit` legt sich stattdessen über die komplette sichtbare Seite
 * inklusive Seitenleiste — fürs Gemeinschaft-Formular, das kein
 * Bearbeitungsfenster mit eigenem Abdunkeln hat.
 */
export function Ladezeichen(eigenschaften: { seitenweit?: boolean }) {
  return (
    <div
      className={eigenschaften.seitenweit ? 'ladeflaeche seitenweit' : 'ladeflaeche'}
      aria-hidden="true"
    >
      <span className="ladekreis" />
    </div>
  )
}
