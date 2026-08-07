import { useState } from 'react'

import { EinheitenSeite } from './EinheitenSeite.tsx'
import { GemeinschaftFormular } from './GemeinschaftFormular.tsx'

const seiten = {
  gemeinschaft: { beschriftung: 'Gemeinschaft', inhalt: GemeinschaftFormular },
  einheiten: { beschriftung: 'Einheiten', inhalt: EinheitenSeite },
} as const

type Seite = keyof typeof seiten

export function Anwendung() {
  const [seite, setSeite] = useState<Seite>('gemeinschaft')
  const Inhalt = seiten[seite].inhalt

  return (
    <>
      <nav>
        {(Object.keys(seiten) as Seite[]).map((kennung) => (
          <button
            key={kennung}
            type="button"
            aria-current={kennung === seite ? 'page' : undefined}
            onClick={() => setSeite(kennung)}
          >
            {seiten[kennung].beschriftung}
          </button>
        ))}
      </nav>
      <main>
        <Inhalt />
      </main>
    </>
  )
}
