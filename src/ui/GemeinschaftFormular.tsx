import { useEffect, useState } from 'react'

import type { GemeinschaftStammdaten } from '../gemeinschaft/anwendung.ts'

const leer: GemeinschaftStammdaten = {
  name: '',
  anschrift: { strasse: '', plz: '', ort: '' },
  bankverbindung: { kreditinstitut: '', iban: '', bic: '' },
}

export function GemeinschaftFormular() {
  const [stammdaten, setStammdaten] = useState<GemeinschaftStammdaten>(leer)
  const [geladen, setGeladen] = useState(false)
  const [hinweis, setHinweis] = useState('')

  useEffect(() => {
    void fetch('/api/gemeinschaft')
      .then((antwort) => antwort.json() as Promise<{ stammdaten: GemeinschaftStammdaten | null }>)
      .then((koerper) => {
        if (koerper.stammdaten !== null) setStammdaten(koerper.stammdaten)
      })
      .catch(() => setHinweis('Die Stammdaten konnten nicht geladen werden.'))
      .finally(() => setGeladen(true))
  }, [])

  async function speichern(ereignis: React.FormEvent) {
    ereignis.preventDefault()
    setHinweis('')
    try {
      const antwort = await fetch('/api/gemeinschaft', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(stammdaten),
      })
      setHinweis(antwort.ok ? 'Gespeichert.' : 'Speichern fehlgeschlagen.')
    } catch {
      setHinweis('Speichern fehlgeschlagen.')
    }
  }

  const anschrift = (feld: keyof GemeinschaftStammdaten['anschrift']) => ({
    wert: stammdaten.anschrift[feld],
    aendern: (wert: string) =>
      setStammdaten({ ...stammdaten, anschrift: { ...stammdaten.anschrift, [feld]: wert } }),
  })

  const bankverbindung = (feld: keyof GemeinschaftStammdaten['bankverbindung']) => ({
    wert: stammdaten.bankverbindung[feld],
    aendern: (wert: string) =>
      setStammdaten({
        ...stammdaten,
        bankverbindung: { ...stammdaten.bankverbindung, [feld]: wert },
      }),
  })

  if (!geladen) return <main>Wird geladen …</main>

  return (
    <main>
      <h1>Gemeinschaft</h1>
      <form onSubmit={speichern}>
        <Feld
          beschriftung="Name"
          wert={stammdaten.name}
          aendern={(name) => setStammdaten({ ...stammdaten, name })}
        />

        <fieldset>
          <legend>Anschrift</legend>
          <Feld beschriftung="Straße und Hausnummer" {...anschrift('strasse')} />
          <Feld beschriftung="Postleitzahl" {...anschrift('plz')} />
          <Feld beschriftung="Ort" {...anschrift('ort')} />
        </fieldset>

        <fieldset>
          <legend>Bankverbindung</legend>
          <Feld beschriftung="Kreditinstitut" {...bankverbindung('kreditinstitut')} />
          <Feld beschriftung="IBAN" {...bankverbindung('iban')} />
          <Feld beschriftung="BIC" {...bankverbindung('bic')} />
        </fieldset>

        <button type="submit">Speichern</button>
        {hinweis !== '' && <p role="status">{hinweis}</p>}
      </form>
    </main>
  )
}

function Feld(eigenschaften: {
  beschriftung: string
  wert: string
  aendern: (wert: string) => void
}) {
  return (
    <label>
      {eigenschaften.beschriftung}
      <input
        value={eigenschaften.wert}
        onChange={(ereignis) => eigenschaften.aendern(ereignis.target.value)}
      />
    </label>
  )
}
