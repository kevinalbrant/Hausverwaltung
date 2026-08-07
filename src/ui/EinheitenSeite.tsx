import { useEffect, useState } from 'react'

import type {
  Eigentuemer,
  EigentuemerEingabe,
  Einheit,
  EinheitEingabe,
  Einheitenuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { sendeAnfrage, type Uebersichtsantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { EigentuemerFormular } from './EigentuemerFormular.tsx'
import { EinheitFormular } from './EinheitFormular.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

type Bearbeitung =
  | { readonly art: 'einheit'; readonly einheit: Einheit | null }
  | { readonly art: 'eigentuemer'; readonly eigentuemer: Eigentuemer }

export function EinheitenSeite() {
  const [uebersicht, setUebersicht] = useState<Einheitenuebersicht | null>(null)
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null)
  const [hinweis, setHinweis] = useState('')

  useEffect(() => {
    void sendeAnfrage<Uebersichtsantwort>('/api/einheiten')
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Einheiten konnten nicht geladen werden.'))
  }, [])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Ob danach ein Formular schließt, entscheidet der Aufrufer — das Anlegen
   * eines Eigentümers ist nur der erste Schritt beim Anlegen einer Einheit.
   */
  async function aendere<T extends Uebersichtsantwort>(auftrag: Promise<T>): Promise<T> {
    setHinweis('')
    try {
      const antwort = await auftrag
      setUebersicht(antwort.uebersicht)
      return antwort
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
      throw fehler
    }
  }

  /** Schließt das Fenster und nimmt den Hinweis mit, der zu ihm gehörte. */
  function schliessen(): void {
    setBearbeitung(null)
    setHinweis('')
  }

  async function einheitSpeichern(id: number | null, eingabe: EinheitEingabe): Promise<void> {
    const pfad = id === null ? '/api/einheiten' : `/api/einheiten/${id}`
    await aendere(sendeAnfrage<Uebersichtsantwort>(pfad, id === null ? 'POST' : 'PUT', eingabe))
    schliessen()
  }

  async function eigentuemerAnlegen(eingabe: EigentuemerEingabe): Promise<number> {
    const antwort = await aendere(
      sendeAnfrage<Uebersichtsantwort & { id: number }>('/api/eigentuemer', 'POST', eingabe),
    )
    return antwort.id
  }

  async function eigentuemerSpeichern(id: number, eingabe: EigentuemerEingabe): Promise<void> {
    await aendere(sendeAnfrage<Uebersichtsantwort>(`/api/eigentuemer/${id}`, 'PUT', eingabe))
    schliessen()
  }

  const kopf = (
    <Seitenkopf
      titel="Einheiten"
      erklaerung="Die Wohnungen des Hauses mit ihrem Miteigentumsanteil und ihrem Eigentümer — die Bezugsgröße jeder späteren Verteilung."
    />
  )

  if (uebersicht === null) {
    return (
      <>
        {kopf}
        <p role="status">{hinweis === '' ? 'Wird geladen …' : hinweis}</p>
      </>
    )
  }

  return (
    <>
      {kopf}

      <div className="karte">
        <table>
          <thead>
            <tr>
              <th scope="col">Bezeichnung</th>
              <th scope="col" className="zahl">
                Miteigentumsanteil
              </th>
              <th scope="col" className="zahl">
                Wohnfläche
              </th>
              <th scope="col">Eigentümer</th>
              <th scope="col">
                <span className="nur-fuer-vorleser">Bearbeiten</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {uebersicht.einheiten.map((einheit) => (
              <tr key={einheit.id}>
                <td>{einheit.bezeichnung}</td>
                <td className="zahl">{einheit.miteigentumsanteil}</td>
                <td className="zahl">{alsQuadratmeter(einheit.wohnflaecheQuadratdezimeter)}</td>
                <td>
                  {einheit.eigentuemer.name}
                  <br />
                  <span className="nebenbei">{alsZeile(einheit.eigentuemer)}</span>
                </td>
                <td>
                  <button
                    type="button"
                    className="leise"
                    onClick={() => setBearbeitung({ art: 'einheit', einheit })}
                  >
                    Ändern
                  </button>{' '}
                  <button
                    type="button"
                    className="leise"
                    onClick={() =>
                      setBearbeitung({
                        art: 'eigentuemer',
                        eigentuemer: einheit.eigentuemer,
                      })
                    }
                  >
                    Eigentümer
                  </button>
                </td>
              </tr>
            ))}
            {uebersicht.einheiten.length === 0 && (
              <tr>
                <td colSpan={5} className="leer">
                  Noch keine Einheit erfasst.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Anteilsabgleich uebersicht={uebersicht} />

      <div className="knopfreihe">
        <button
          type="button"
          className="haupt"
          onClick={() => setBearbeitung({ art: 'einheit', einheit: null })}
        >
          Einheit anlegen
        </button>
      </div>

      {bearbeitung !== null && (
        <Dialog titel={fenstertitel(bearbeitung)} hinweis={hinweis} schliessen={schliessen}>
          {bearbeitung.art === 'einheit' ? (
            <EinheitFormular
              einheit={bearbeitung.einheit}
              eigentuemer={uebersicht.eigentuemer}
              eigentuemerAnlegen={eigentuemerAnlegen}
              speichern={(eingabe) => einheitSpeichern(bearbeitung.einheit?.id ?? null, eingabe)}
              abbrechen={schliessen}
            />
          ) : (
            <EigentuemerFormular
              eigentuemer={bearbeitung.eigentuemer}
              speichern={(eingabe) => eigentuemerSpeichern(bearbeitung.eigentuemer.id, eingabe)}
              abbrechen={schliessen}
            />
          )}
        </Dialog>
      )}

      {bearbeitung === null && hinweis !== '' && <p role="status">{hinweis}</p>}
    </>
  )
}

function fenstertitel(bearbeitung: Bearbeitung): string {
  if (bearbeitung.art === 'eigentuemer') {
    return `Eigentümer ändern: ${bearbeitung.eigentuemer.name}`
  }
  return bearbeitung.einheit === null
    ? 'Neue Einheit'
    : `Einheit ändern: ${bearbeitung.einheit.bezeichnung}`
}

/**
 * Der Abgleich der Miteigentumsanteile — sichtbar, aber nie im Weg: eine
 * abweichende Summe ist ein Hinweis auf einen Tippfehler, kein Fehler der
 * Eingabe.
 */
function Anteilsabgleich(eigenschaften: { uebersicht: Einheitenuebersicht }) {
  const { miteigentumsanteileSumme, miteigentumsanteileGesamt, miteigentumsanteileWeichenAb } =
    eigenschaften.uebersicht

  if (miteigentumsanteileGesamt === null) {
    return (
      <p role="status">
        Summe der Miteigentumsanteile: {miteigentumsanteileSumme}. Ein Gesamtwert zum Vergleich
        steht erst fest, wenn die Stammdaten der Gemeinschaft erfasst sind.
      </p>
    )
  }

  return (
    <p role="status" className={miteigentumsanteileWeichenAb ? 'abweichung' : undefined}>
      Summe der Miteigentumsanteile: {miteigentumsanteileSumme} von {miteigentumsanteileGesamt}
      {miteigentumsanteileWeichenAb && ' — die Summe weicht vom hinterlegten Gesamtwert ab.'}
    </p>
  )
}

const quadratmeter = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function alsQuadratmeter(quadratdezimeter: number): string {
  return `${quadratmeter.format(quadratdezimeter / 100)} m²`
}

function alsZeile({ anschrift }: Eigentuemer): string {
  return `${anschrift.strasse}, ${anschrift.plz} ${anschrift.ort}`
}
