import type { ReactNode } from 'react'

/**
 * Die Auswahl der Wirtschaftsperiode, über der eine Seite steht.
 *
 * Einmal formuliert und nicht je Seite: Verteilung und Vorschüsse zeigen
 * dieselben Zahlen derselben Periode, und zwei Fassungen dieser Auswahl wären
 * zwei Gelegenheiten, dass sie verschieden aussieht oder verschieden vorbelegt.
 *
 * `gewaehlt` ist leer, solange niemand gewählt hat — dann gilt die Periode, die
 * die Anwendung von sich aus gezeigt hat. `children` nimmt auf, was neben der
 * Auswahl zu tun ist; nicht jede Seite legt von hier aus eine Periode an.
 */
export function Periodenauswahl(eigenschaften: {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  jahr: number | null
  jahre: readonly number[]
  gewaehlt: string
  waehlen: (jahr: string) => void
  children?: ReactNode
}) {
  return (
    <div className="karte filter">
      <label className="kurz">
        Wirtschaftsperiode
        <select
          value={eigenschaften.gewaehlt === '' ? String(eigenschaften.jahr ?? '') : eigenschaften.gewaehlt}
          onChange={(ereignis) => eigenschaften.waehlen(ereignis.target.value)}
        >
          {eigenschaften.jahre.length === 0 && <option value="">— keine —</option>}
          {eigenschaften.jahre.map((angelegt) => (
            <option key={angelegt} value={angelegt}>
              {angelegt}
            </option>
          ))}
        </select>
      </label>
      {eigenschaften.children}
    </div>
  )
}
