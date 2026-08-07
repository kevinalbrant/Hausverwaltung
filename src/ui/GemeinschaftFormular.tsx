import { useEffect, useState } from 'react'

import type { GemeinschaftStammdaten } from '../gemeinschaft/anwendung.ts'
import { sendeAnfrage } from './api.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'

const leer: GemeinschaftStammdaten = {
  name: '',
  anschrift: { strasse: '', plz: '', ort: '' },
  bankverbindung: { kreditinstitut: '', iban: '', bic: '' },
  miteigentumsanteileGesamt: 1000,
}

export function GemeinschaftFormular() {
  const [stammdaten, setStammdaten] = useState<GemeinschaftStammdaten>(leer)
  const [gesamt, setGesamt] = useState<number | null>(leer.miteigentumsanteileGesamt)
  const [geladen, setGeladen] = useState(false)
  const [hinweis, setHinweis] = useState('')

  useEffect(() => {
    void sendeAnfrage<{ stammdaten: GemeinschaftStammdaten | null }>('/api/gemeinschaft')
      .then((koerper) => {
        if (koerper.stammdaten === null) return
        setStammdaten(koerper.stammdaten)
        setGesamt(koerper.stammdaten.miteigentumsanteileGesamt)
      })
      .catch(() => setHinweis('Die Stammdaten konnten nicht geladen werden.'))
      .finally(() => setGeladen(true))
  }, [])

  async function speichern(ereignis: React.FormEvent) {
    ereignis.preventDefault()
    setHinweis('')
    if (gesamt === null) return
    try {
      await sendeAnfrage('/api/gemeinschaft', 'PUT', {
        ...stammdaten,
        miteigentumsanteileGesamt: gesamt,
      })
      setHinweis('Gespeichert.')
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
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

  if (!geladen) return <p>Wird geladen …</p>

  return (
    <>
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

        <fieldset>
          <legend>Miteigentumsanteile</legend>
          <Zahlenfeld
            beschriftung="Gesamtwert, zu dem sich die Anteile ergänzen sollen"
            wert={gesamt}
            aendern={setGesamt}
          />
        </fieldset>

        <button type="submit" disabled={gesamt === null}>
          Speichern
        </button>
        {hinweis !== '' && <p role="status">{hinweis}</p>}
      </form>
    </>
  )
}
