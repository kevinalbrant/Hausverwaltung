import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Ein Formular in einem Fenster über der Seite.
 *
 * Gebaut auf dem `dialog`-Element des Browsers und nicht auf einem
 * nachgebauten Überlagerungs-Geflecht: Fokusfalle, Escape, das Stilllegen des
 * Hintergrunds und die Abdunklung bringt es selbst mit. Nachbauen hieße, diese
 * vier Dinge schlechter noch einmal zu schreiben.
 *
 * Der Titel steht hier und nicht mehr im Formular — sonst stünde er zweimal.
 *
 * `hinweis` gehört in dieses Fenster und nicht auf die Seite darunter: eine
 * abgewiesene Eingabe muss dort zu lesen sein, wo sie gemacht wurde, sonst
 * meldet die Seite hinter dem Fenster einen Fehler, den niemand sieht.
 */
export function Dialog(eigenschaften: {
  titel: string
  hinweis?: string
  schliessen: () => void
  children: ReactNode
}) {
  const bezug = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const fenster = bezug.current
    if (fenster !== null && !fenster.open) fenster.showModal()
  }, [])

  return (
    <dialog
      ref={bezug}
      aria-label={eigenschaften.titel}
      onCancel={(ereignis) => {
        // Escape schließt über den Zustand der Seite, damit nicht ein
        // geschlossenes Fenster zurückbleibt, das die Seite für offen hält.
        ereignis.preventDefault()
        eigenschaften.schliessen()
      }}
      onClick={(ereignis) => {
        if (ereignis.target === bezug.current) eigenschaften.schliessen()
      }}
    >
      <header className="dialogkopf">
        <h2>{eigenschaften.titel}</h2>
        <button type="button" className="leise" onClick={eigenschaften.schliessen}>
          Schließen
        </button>
      </header>

      <div className="dialoginhalt">
        {eigenschaften.children}
        {eigenschaften.hinweis !== undefined && eigenschaften.hinweis !== '' && (
          <p role="status" className="abweichung">
            {eigenschaften.hinweis}
          </p>
        )}
      </div>
    </dialog>
  )
}
