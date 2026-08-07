import { useEffect, useState } from 'react'

import type {
  Kostenart,
  KostenartEingabe,
  Kostenartenuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { sendeAnfrage, type Kostenartenantwort } from './api.ts'
import { KostenartFormular } from './KostenartFormular.tsx'

export function KostenartenSeite() {
  const [uebersicht, setUebersicht] = useState<Kostenartenuebersicht | null>(null)
  const [bearbeitung, setBearbeitung] = useState<{ kostenart: Kostenart | null } | null>(null)
  const [hinweis, setHinweis] = useState('')

  useEffect(() => {
    void sendeAnfrage<Kostenartenantwort>('/api/kostenarten')
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Kostenarten konnten nicht geladen werden.'))
  }, [])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Formular offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function aendere(auftrag: Promise<Kostenartenantwort>): Promise<boolean> {
    setHinweis('')
    try {
      setUebersicht((await auftrag).uebersicht)
      return true
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
      return false
    }
  }

  async function speichern(id: number | null, eingabe: KostenartEingabe): Promise<void> {
    const pfad = id === null ? '/api/kostenarten' : `/api/kostenarten/${id}`
    const gelungen = await aendere(sendeAnfrage(pfad, id === null ? 'POST' : 'PUT', eingabe))
    if (gelungen) setBearbeitung(null)
  }

  function loeschen(kostenart: Kostenart): void {
    if (!confirm(`Die Kostenart „${kostenart.bezeichnung}" löschen?`)) return
    void aendere(sendeAnfrage(`/api/kostenarten/${kostenart.id}`, 'DELETE'))
  }

  if (uebersicht === null) {
    return (
      <>
        <h1>Kostenarten</h1>
        <p role="status">{hinweis === '' ? 'Wird geladen …' : hinweis}</p>
      </>
    )
  }

  return (
    <>
      <h1>Kostenarten</h1>

      <table>
        <thead>
          <tr>
            <th scope="col">Bezeichnung</th>
            <th scope="col">Auf Mieter umlagefähig</th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Bearbeiten</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {uebersicht.kostenarten.map((kostenart) => (
            <tr key={kostenart.id}>
              <td>{kostenart.bezeichnung}</td>
              <td>{kostenart.umlagefaehig ? 'ja' : 'nein'}</td>
              <td>
                <button type="button" onClick={() => setBearbeitung({ kostenart })}>
                  Ändern
                </button>{' '}
                <button type="button" onClick={() => loeschen(kostenart)}>
                  Löschen
                </button>
              </td>
            </tr>
          ))}
          {uebersicht.kostenarten.length === 0 && (
            <tr>
              <td colSpan={3}>Noch keine Kostenart erfasst.</td>
            </tr>
          )}
        </tbody>
      </table>

      {bearbeitung === null ? (
        <div className="knopfreihe">
          <button type="button" onClick={() => setBearbeitung({ kostenart: null })}>
            Kostenart anlegen
          </button>
        </div>
      ) : (
        <KostenartFormular
          key={bearbeitung.kostenart?.id ?? 'neu'}
          kostenart={bearbeitung.kostenart}
          betriebskostenkatalog={uebersicht.betriebskostenkatalog}
          speichern={(eingabe) => speichern(bearbeitung.kostenart?.id ?? null, eingabe)}
          abbrechen={() => setBearbeitung(null)}
        />
      )}

      {hinweis !== '' && <p role="status">{hinweis}</p>}
    </>
  )
}
