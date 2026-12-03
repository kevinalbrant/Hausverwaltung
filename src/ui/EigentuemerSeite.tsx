import { useEffect, useState } from 'react'

import type { Eigentuemer, EigentuemerEingabe, Einheitenuebersicht } from '../gemeinschaft/anwendung.ts'
import { sendeAnfrage, type Uebersichtsantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { EigentuemerFormular } from './EigentuemerFormular.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { TabellenAktionsknopf } from './TabellenAktionsknopf.tsx'
import { alsZeile } from './anzeige.ts'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

export function EigentuemerSeite() {
  const [uebersicht, setUebersicht] = useState<Einheitenuebersicht | null>(null)
  const [bearbeitung, setBearbeitung] = useState<Eigentuemer | null | undefined>(undefined)
  const [hinweis, setHinweis] = useState('')
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  useEffect(() => {
    void sendeAnfrage<Uebersichtsantwort>('/api/einheiten')
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Eigentümer konnten nicht geladen werden.'))
  }, [])

  async function aendere<T extends Uebersichtsantwort>(auftrag: () => Promise<T>): Promise<T> {
    const ergebnis = await geschuetzt(async () => {
      setHinweis('')
      try {
        const antwort = await auftrag()
        setUebersicht(antwort.uebersicht)
        return antwort
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
        throw fehler
      }
    })
    if (ergebnis === undefined) throw new Error('Es läuft bereits eine Anfrage.')
    return ergebnis
  }

  function schliessen(): void {
    schliessenGesperrt(() => {
      setBearbeitung(undefined)
      setHinweis('')
    })
  }

  async function speichern(id: number | null, eingabe: EigentuemerEingabe): Promise<void> {
    const pfad = id === null ? '/api/eigentuemer' : '/api/eigentuemer/' + id
    await aendere(() => sendeAnfrage<Uebersichtsantwort>(pfad, id === null ? 'POST' : 'PUT', eingabe))
    schliessen()
  }

  function loeschen(eigentuemer: Eigentuemer): void {
    if (!confirm('Den Eigentümer „' + eigentuemer.name + '" löschen?')) return
    void aendere(() => sendeAnfrage<Uebersichtsantwort>('/api/eigentuemer/' + eigentuemer.id, 'DELETE'))
  }

  const kopf = (
    <Seitenkopf
      titel="Eigentümer"
      erklaerung="Namen und Anschriften der Eigentümer, die den Einheiten zugeordnet werden."
    />
  )

  if (uebersicht === null) {
    return <>{kopf}<p role="status" className={hinweis === '' ? undefined : 'abweichung'}>{hinweis || 'Wird geladen …'}</p></>
  }

  return (
    <>
      {kopf}
      <section className="karte" aria-labelledby="eigentuemer-liste-titel">
        <div className="knopfreihe tabellenaktion">
          <h2 id="eigentuemer-liste-titel">Eigentümer im Haus</h2>
          <button type="button" className="haupt" onClick={() => setBearbeitung(null)}>
            Eigentümer anlegen
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">Eigentümer</th>
              <th scope="col">
                <span className="nur-fuer-vorleser">Bearbeiten</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {uebersicht.eigentuemer.map((eigentuemer) => (
              <tr key={eigentuemer.id}>
                <td>
                  {eigentuemer.name}
                  <br />
                  <span className="nebenbei">{alsZeile(eigentuemer)}</span>
                </td>
                <td>
                  <div className="tabellenaktionen">
                    <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Eigentümer ändern" ausfuehren={() => setBearbeitung(eigentuemer)} />
                    <TabellenAktionsknopf symbol="loeschen" beschriftung="Eigentümer löschen" ausfuehren={() => loeschen(eigentuemer)} />
                  </div>
                </td>
              </tr>
            ))}
            {uebersicht.eigentuemer.length === 0 && (
              <tr>
                <td colSpan={2} className="leer">Noch kein Eigentümer erfasst.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {bearbeitung !== undefined && (
        <Dialog
          titel={bearbeitung === null ? 'Neuen Eigentümer anlegen' : 'Eigentümer ändern: ' + bearbeitung.name}
          hinweis={hinweis}
          schliessen={schliessen}
        >
          <EigentuemerFormular
            eigentuemer={bearbeitung}
            speichern={speichern}
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {bearbeitung === undefined && hinweis !== '' && (
        <p role="status" className="abweichung">{hinweis}</p>
      )}
    </>
  )
}
