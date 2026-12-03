import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { sendeAnfrage, type Verteilungsantwort } from './api.ts'

type Kontext = {
  jahr: string
  jahre: readonly number[]
  waehleJahr: (jahr: string) => void
  periodeAnlegen: (jahr: number) => Promise<void>
}

const Jahreskontext = createContext<Kontext | null>(null)
const speicherSchluessel = 'hausverwaltung.wirtschaftsperiode'

export function JahreskontextAnbieter(eigenschaften: { children: ReactNode }) {
  const [jahr, setJahr] = useState(() => {
    try {
      return localStorage.getItem(speicherSchluessel) ?? ''
    } catch {
      return ''
    }
  })
  const [jahre, setJahre] = useState<readonly number[]>([])

  useEffect(() => {
    let aktuell = true
    void sendeAnfrage<Verteilungsantwort>('/api/verteilung')
      .then(({ uebersicht }) => {
        if (!aktuell) return
        setJahre(uebersicht.jahre)
        if (jahr === '' || !uebersicht.jahre.includes(Number(jahr))) {
          const aktuellstes = uebersicht.jahr === null ? '' : String(uebersicht.jahr)
          setJahr(aktuellstes)
          try {
            if (aktuellstes) localStorage.setItem(speicherSchluessel, aktuellstes)
            else localStorage.removeItem(speicherSchluessel)
          } catch {
            // Die Auswahl bleibt für diese Sitzung erhalten, wenn Speicher gesperrt ist.
          }
        }
      })
      .catch(() => undefined)
    return () => {
      aktuell = false
    }
  }, [jahr])

  function waehleJahr(neu: string): void {
    setJahr(neu)
    try {
      if (neu) localStorage.setItem(speicherSchluessel, neu)
      else localStorage.removeItem(speicherSchluessel)
    } catch {
      // Die Auswahl bleibt für diese Sitzung erhalten, wenn Speicher gesperrt ist.
    }
  }

  async function periodeAnlegen(neu: number): Promise<void> {
    const antwort = await sendeAnfrage<Verteilungsantwort>('/api/verteilung', 'POST', { jahr: neu })
    setJahre(antwort.uebersicht.jahre)
    waehleJahr(String(neu))
  }

  return (
    <Jahreskontext.Provider value={{ jahr, jahre, waehleJahr, periodeAnlegen }}>
      {eigenschaften.children}
    </Jahreskontext.Provider>
  )
}

export function useJahreskontext(): Kontext {
  const kontext = useContext(Jahreskontext)
  if (kontext === null) throw new Error('Die Seite braucht den zentralen Jahreskontext.')
  return kontext
}
