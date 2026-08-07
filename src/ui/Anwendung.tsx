import { useEffect, useState } from 'react'

import type { GemeinschaftStammdaten } from '../gemeinschaft/anwendung.ts'

const leer: GemeinschaftStammdaten = {
  name: '',
  anschrift: { strasse: '', plz: '', ort: '' },
  bankverbindung: { kreditinstitut: '', iban: '', bic: '' },
}

export function Anwendung() {
  const [stammdaten, setStammdaten] = useState<GemeinschaftStammdaten>(leer)
  const [geladen, setGeladen] = useState(false)
  const [hinweis, setHinweis] = useState('')

  useEffect(() => {
    void fetch('/api/gemeinschaft')
      .then((antwort) => antwort.json() as Promise<{ stammdaten: GemeinschaftStammdaten | null }>)
      .then((koerper) => {
        if (koerper.stammdaten !== null) setStammdaten(koerper.stammdaten)
        setGeladen(true)
      })
  }, [])

  async function speichern(ereignis: React.FormEvent) {
    ereignis.preventDefault()
    setHinweis('')
    const antwort = await fetch('/api/gemeinschaft', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(stammdaten),
    })
    setHinweis(antwort.ok ? 'Gespeichert.' : 'Speichern fehlgeschlagen.')
  }

  if (!geladen) return <main>Wird geladen …</main>

  return (
    <main>
      <h1>Gemeinschaft</h1>
      <form onSubmit={speichern}>
        <label>
          Name
          <input
            value={stammdaten.name}
            onChange={(e) => setStammdaten({ ...stammdaten, name: e.target.value })}
          />
        </label>

        <fieldset>
          <legend>Anschrift</legend>
          <label>
            Straße und Hausnummer
            <input
              value={stammdaten.anschrift.strasse}
              onChange={(e) =>
                setStammdaten({
                  ...stammdaten,
                  anschrift: { ...stammdaten.anschrift, strasse: e.target.value },
                })
              }
            />
          </label>
          <label>
            Postleitzahl
            <input
              value={stammdaten.anschrift.plz}
              onChange={(e) =>
                setStammdaten({
                  ...stammdaten,
                  anschrift: { ...stammdaten.anschrift, plz: e.target.value },
                })
              }
            />
          </label>
          <label>
            Ort
            <input
              value={stammdaten.anschrift.ort}
              onChange={(e) =>
                setStammdaten({
                  ...stammdaten,
                  anschrift: { ...stammdaten.anschrift, ort: e.target.value },
                })
              }
            />
          </label>
        </fieldset>

        <fieldset>
          <legend>Bankverbindung</legend>
          <label>
            Kreditinstitut
            <input
              value={stammdaten.bankverbindung.kreditinstitut}
              onChange={(e) =>
                setStammdaten({
                  ...stammdaten,
                  bankverbindung: { ...stammdaten.bankverbindung, kreditinstitut: e.target.value },
                })
              }
            />
          </label>
          <label>
            IBAN
            <input
              value={stammdaten.bankverbindung.iban}
              onChange={(e) =>
                setStammdaten({
                  ...stammdaten,
                  bankverbindung: { ...stammdaten.bankverbindung, iban: e.target.value },
                })
              }
            />
          </label>
          <label>
            BIC
            <input
              value={stammdaten.bankverbindung.bic}
              onChange={(e) =>
                setStammdaten({
                  ...stammdaten,
                  bankverbindung: { ...stammdaten.bankverbindung, bic: e.target.value },
                })
              }
            />
          </label>
        </fieldset>

        <button type="submit">Speichern</button>
        {hinweis !== '' && <p role="status">{hinweis}</p>}
      </form>
    </main>
  )
}
