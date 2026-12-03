import { useEffect, useState } from 'react'

import type {
  Kostenart,
  KostenartEingabe,
  Kostenartenuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { sendeAnfrage, type Kostenartenantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { KostenartFormular } from './KostenartFormular.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { TabellenAktionsknopf } from './TabellenAktionsknopf.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

export function KostenartenSeite() {
  const [uebersicht, setUebersicht] = useState<Kostenartenuebersicht | null>(null)
  const [bearbeitung, setBearbeitung] = useState<{ kostenart: Kostenart | null } | null>(null)
  const [hinweis, setHinweis] = useState('')
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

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
  async function aendere(auftrag: () => Promise<Kostenartenantwort>): Promise<boolean> {
    return (
      (await geschuetzt(async () => {
        setHinweis('')
        try {
          setUebersicht((await auftrag()).uebersicht)
          return true
        } catch (fehler) {
          setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
          return false
        }
      })) ?? false
    )
  }

  async function speichern(id: number | null, eingabe: KostenartEingabe): Promise<void> {
    const pfad = id === null ? '/api/kostenarten' : `/api/kostenarten/${id}`
    const gelungen = await aendere(() => sendeAnfrage(pfad, id === null ? 'POST' : 'PUT', eingabe))
    if (gelungen) schliessen()
  }

  /**
   * Schließt das Fenster und nimmt den Hinweis mit, der zu ihm gehörte —
   * wirkungslos, solange eine Anfrage läuft (siehe useSpeichernSperre).
   */
  function schliessen(): void {
    schliessenGesperrt(() => {
      setBearbeitung(null)
      setHinweis('')
    })
  }

  function loeschen(kostenart: Kostenart): void {
    if (!confirm(`Die Kostenart „${kostenart.bezeichnung}" löschen?`)) return
    void aendere(() => sendeAnfrage(`/api/kostenarten/${kostenart.id}`, 'DELETE'))
  }

  const kopf = (
    <Seitenkopf
      titel="Kostenarten"
      erklaerung="Wonach Ausgaben eingeordnet werden — und welche davon ein vermietender Eigentümer an seinen Mieter weitergeben darf."
    />
  )

  if (uebersicht === null) {
    return (
      <>
        {kopf}
        <p role="status" className={hinweis === '' ? undefined : 'abweichung'}>
          {hinweis === '' ? 'Wird geladen …' : hinweis}
        </p>
      </>
    )
  }

  return (
    <>
      {kopf}

      <div className="karte">
        <div className="knopfreihe tabellenaktion">
          <h2>Erfasste Kostenarten</h2>
          <button type="button" className="haupt" onClick={() => setBearbeitung({ kostenart: null })}>
            Kostenart anlegen
          </button>
        </div>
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
                <td>
                  <span className={kostenart.umlagefaehig ? 'zustand ja' : 'zustand'}>
                    {kostenart.umlagefaehig ? 'ja' : 'nein'}
                  </span>
                </td>
                <td>
                  <div className="tabellenaktionen">
                    <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Kostenart ändern" ausfuehren={() => setBearbeitung({ kostenart })} />
                    <TabellenAktionsknopf symbol="loeschen" beschriftung="Kostenart löschen" ausfuehren={() => loeschen(kostenart)} />
                  </div>
                </td>
              </tr>
            ))}
            {uebersicht.kostenarten.length === 0 && (
              <tr>
                <td colSpan={3} className="leer">
                  Noch keine Kostenart erfasst.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {bearbeitung !== null && (
        <Dialog
          titel={
            bearbeitung.kostenart === null
              ? 'Neue Kostenart'
              : `Kostenart ändern: ${bearbeitung.kostenart.bezeichnung}`
          }
          hinweis={hinweis}
          schliessen={schliessen}
        >
          <KostenartFormular
            kostenart={bearbeitung.kostenart}
            betriebskostenkatalog={uebersicht.betriebskostenkatalog}
            speichern={(eingabe) => speichern(bearbeitung.kostenart?.id ?? null, eingabe)}
            abbrechen={schliessen}
            gesperrt={gesperrt}
          />
        </Dialog>
      )}

      {bearbeitung === null && hinweis !== '' && (
        <p role="status" className="abweichung">
          {hinweis}
        </p>
      )}
    </>
  )
}
