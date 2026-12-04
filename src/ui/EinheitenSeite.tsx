import { useEffect, useState } from 'react'

import type {
  Eigentuemer,
  EigentuemerEingabe,
  EigentuemerwechselEingabe,
  Einheit,
  EinheitEingabe,
  Einheitenuebersicht,
  PersonenzahlAenderung,
  Verteilungsuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { alsQuadratmeter, alsTag, alsZeile } from './anzeige.ts'
import { sendeAnfrage, type Uebersichtsantwort, type Verteilungsantwort } from './api.ts'
import { Dialog } from './Dialog.tsx'
import { EigentuemerFormular } from './EigentuemerFormular.tsx'
import { EigentuemerwechselFormular } from './EigentuemerwechselFormular.tsx'
import { EinheitFormular } from './EinheitFormular.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { PersonenzahlFormular } from './PersonenzahlFormular.tsx'
import { TabellenAktionsknopf } from './TabellenAktionsknopf.tsx'
import { useJahreskontext } from './Jahreskontext.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

type Bearbeitung =
  | { readonly art: 'einheit'; readonly einheit: Einheit | null }
  | { readonly art: 'eigentuemer'; readonly eigentuemer: Eigentuemer }
  | { readonly art: 'wechsel'; readonly einheit: Einheit }

type PersonenzahlBearbeitung = {
  readonly einheitId: number
  readonly gueltigAb: string
  readonly anzahl: number | null
}

export function EinheitenSeite() {
  const [uebersicht, setUebersicht] = useState<Einheitenuebersicht | null>(null)
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null)
  const [hinweis, setHinweis] = useState('')
  const [personen, setPersonen] = useState<Verteilungsuebersicht | null>(null)
  const [personenBearbeitung, setPersonenBearbeitung] = useState<PersonenzahlBearbeitung | true | null>(null)
  const { jahr } = useJahreskontext()
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  useEffect(() => {
    void sendeAnfrage<Uebersichtsantwort>('/api/einheiten')
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Einheiten konnten nicht geladen werden.'))
  }, [])

  useEffect(() => {
    if (!jahr) { setPersonen(null); return }
    let aktuell = true
    void sendeAnfrage<Verteilungsantwort>(`/api/verteilung?jahr=${jahr}`)
      .then(({ uebersicht: neu }) => { if (aktuell) setPersonen(neu) })
      .catch(() => { if (aktuell) setPersonen(null) })
    return () => { aktuell = false }
  }, [jahr])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Ob danach ein Formular schließt, entscheidet der Aufrufer — beim Anlegen
   * aus dem Einheitenformular bleibt dieses bis zum Speichern der Einheit offen.
   */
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

  async function einheitSpeichern(id: number | null, eingabe: EinheitEingabe): Promise<void> {
    const pfad = id === null ? '/api/einheiten' : `/api/einheiten/${id}`
    await aendere(() => sendeAnfrage<Uebersichtsantwort>(pfad, id === null ? 'POST' : 'PUT', eingabe))
    schliessen()
  }

  async function eigentuemerAnlegen(eingabe: EigentuemerEingabe): Promise<number> {
    const antwort = await aendere(() =>
      sendeAnfrage<Uebersichtsantwort & { id: number }>('/api/eigentuemer', 'POST', eingabe),
    )
    return antwort.id
  }

  async function eigentuemerSpeichern(id: number, eingabe: EigentuemerEingabe): Promise<void> {
    await aendere(() => sendeAnfrage<Uebersichtsantwort>(`/api/eigentuemer/${id}`, 'PUT', eingabe))
    schliessen()
  }

  /**
   * Der Wechsel schließt sein Fenster nicht: die Folge daneben ist der Beleg
   * dafür, dass er angekommen ist, und wer sich im Stichtag vertan hat, nimmt
   * ihn im selben Zug zurück.
   */
  async function wechselErfassen(eingabe: EigentuemerwechselEingabe): Promise<void> {
    await aendere(() => sendeAnfrage<Uebersichtsantwort>('/api/eigentuemerwechsel', 'POST', eingabe))
  }

  async function personenzahlSpeichern(eingabe: PersonenzahlAenderung): Promise<void> {
    if (!jahr) return
    const gespeichert = await geschuetzt(async () => {
      try {
        const antwort = await sendeAnfrage<Verteilungsantwort>(`/api/personenzahlen?jahr=${jahr}`, 'POST', eingabe)
        setPersonen(antwort.uebersicht)
        setHinweis('')
        return true
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Die Personenzahl konnte nicht gespeichert werden.')
        return false
      }
    })
    if (gespeichert) setPersonenBearbeitung(null)
  }

  async function personenzahlLoeschen(einheit: Einheit, gueltigAb: string | null): Promise<void> {
    if (!jahr) return
    const ab = gueltigAb === null ? `den Jahreswert ${jahr}` : `die Angabe ab ${alsTag(gueltigAb)}`
    if (!confirm(`Personenzahl für ${einheit.bezeichnung} (${ab}) löschen?`)) return

    await geschuetzt(async () => {
      setHinweis('')
      try {
        const parameter = new URLSearchParams({ jahr, einheitId: String(einheit.id) })
        if (gueltigAb !== null) parameter.set('gueltigAb', gueltigAb)
        const antwort = await sendeAnfrage<Verteilungsantwort>(`/api/personenzahlen?${parameter}`, 'DELETE')
        setPersonen(antwort.uebersicht)
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Die Personenzahl konnte nicht gelöscht werden.')
      }
    })
  }

  async function wechselZuruecknehmen(einheitId: number, ab: string): Promise<void> {
    await aendere(() =>
      sendeAnfrage<Uebersichtsantwort>(`/api/eigentuemerwechsel/${einheitId}?ab=${ab}`, 'DELETE'),
    )
  }

  function einheitLoeschen(einheit: Einheit): void {
    if (!confirm(`Die Einheit „${einheit.bezeichnung}" löschen?`)) return
    void aendere(() => sendeAnfrage<Uebersichtsantwort>(`/api/einheiten/${einheit.id}`, 'DELETE'))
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
          <h2>Einheiten im Haus</h2>
          <button
            type="button"
            className="haupt"
            onClick={() => setBearbeitung({ art: 'einheit', einheit: null })}
          >
            Einheit anlegen
          </button>
        </div>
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
                  <div className="tabellenaktionen">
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
                    <button
                      type="button"
                      className="leise"
                      onClick={() => setBearbeitung({ art: 'wechsel', einheit })}
                    >
                      Wechsel
                    </button>
                    <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Einheit ändern" ausfuehren={() => setBearbeitung({ art: 'einheit', einheit })} />
                    <TabellenAktionsknopf symbol="loeschen" beschriftung="Einheit löschen" ausfuehren={() => einheitLoeschen(einheit)} />
                  </div>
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
          <tfoot>
            <tr>
              <td>Summe</td>
              <td className={`zahl ${uebersicht.miteigentumsanteileWeichenAb ? 'betrag-achtung' : ''}`}>
                {uebersicht.miteigentumsanteileSumme}
                {uebersicht.miteigentumsanteileGesamt !== null &&
                  ` von ${uebersicht.miteigentumsanteileGesamt}`}
              </td>
              <td className="zahl">
                {alsQuadratmeter(
                  uebersicht.einheiten.reduce(
                    (summe, einheit) => summe + einheit.wohnflaecheQuadratdezimeter,
                    0,
                  ),
                )}
              </td>
              <td colSpan={2} className={uebersicht.miteigentumsanteileWeichenAb ? 'betrag-achtung' : 'nebenbei'}>
                {uebersicht.miteigentumsanteileGesamt === null
                  ? 'Ein Gesamtwert zum Vergleich ist noch nicht erfasst.'
                  : uebersicht.miteigentumsanteileWeichenAb
                    ? 'Die Summe weicht vom hinterlegten Gesamtwert ab.'
                    : ''}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <section className="karte einheiten-personen" aria-labelledby="einheiten-personen-titel">
        <div className="knopfreihe tabellenaktion einheiten-personen-kopf">
          <div className="einheiten-personen-titel">
            <h2 id="einheiten-personen-titel">Personenzahlen {jahr || ''}</h2>
            <span className="einheiten-personen-info">
              <span tabIndex={0} aria-label="Informationen zu den Personenzahlen" aria-describedby="personenzahlen-hinweis">i</span>
              <p id="personenzahlen-hinweis" role="tooltip">
                Gültigkeitszeiträume und daraus berechnete Personentage für die ausgewählte Wirtschaftsperiode.
              </p>
            </span>
          </div>
          <button type="button" className="haupt" disabled={!jahr || uebersicht.einheiten.length === 0} onClick={() => setPersonenBearbeitung(true)}>Personenzahl erfassen</button>
        </div>
        {!jahr ? <p role="status">Wählen Sie ein angelegtes Abrechnungsjahr aus.</p> : personen ? <div className="konto-tabelle"><table>
          <thead><tr><th>Einheit</th><th>Gültigkeitszeiträume</th><th className="zahl">Personentage</th><th><span className="nur-fuer-vorleser">Aktionen</span></th></tr></thead>
          <tbody>{uebersicht.einheiten.map((einheit) => {
            const gewicht = personen.personenzeiten.find((eintrag) => eintrag.einheitId === einheit.id)
            return <tr key={einheit.id}><th scope="row">{einheit.bezeichnung}</th>
              <td>{gewicht?.zeitraeume.map((zeitraum) => (
                <div className="zeitraum-eintrag" key={`${zeitraum.von}-${zeitraum.bis}`}>
                  {zeitraum.anzahl === null ? 'keine Angabe' : `${zeitraum.anzahl} Pers.`} · {alsTag(zeitraum.von)}–{alsTag(zeitraum.bis)}
                </div>
              )) || 'Keine Angabe'}</td>
              <td className={gewicht?.personentage === null ? 'abweichung' : 'zahl'}>{gewicht?.personentage === null ? `Für ${gewicht.fehlendeTage} ${gewicht.fehlendeTage === 1 ? 'Tag' : 'Tage'} fehlt eine Personenzahl. Bitte oben „Personenzahl erfassen“ öffnen und mit Stichtag ergänzen.` : gewicht?.personentage ?? '—'}</td>
              <td>
                <div className="zeitraum-aktionen">
                  {gewicht?.zeitraeume.map((zeitraum) => (
                    <div className="tabellenaktionen" key={`${zeitraum.von}-${zeitraum.bis}`}>
                      <TabellenAktionsknopf
                        symbol="bearbeiten"
                        beschriftung={`Personenzahl für ${einheit.bezeichnung} ab ${alsTag(zeitraum.gueltigAb ?? zeitraum.von)} ändern`}
                        ausfuehren={() => setPersonenBearbeitung({
                          einheitId: einheit.id,
                          gueltigAb: zeitraum.gueltigAb ?? zeitraum.von,
                          anzahl: zeitraum.anzahl,
                        })}
                      />
                      {zeitraum.herkunft !== 'fehlend' && (
                        <TabellenAktionsknopf
                          symbol="loeschen"
                          beschriftung={`Personenzahl für ${einheit.bezeichnung} ab ${alsTag(zeitraum.gueltigAb ?? zeitraum.von)} löschen`}
                          ausfuehren={() => void personenzahlLoeschen(einheit, zeitraum.gueltigAb)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </td>
            </tr>
          })}</tbody>
        </table></div> : <p role="status">Personenzahlen werden geladen …</p>}
      </section>

      {bearbeitung !== null && (
        <Dialog titel={fenstertitel(bearbeitung)} hinweis={hinweis} schliessen={schliessen}>
          {bearbeitung.art === 'einheit' && (
            <EinheitFormular
              einheit={bearbeitung.einheit}
              ersterEigentuemer={
                bearbeitung.einheit === null
                  ? null
                  : ersteZuordnung(uebersicht, bearbeitung.einheit.id)
              }
              eigentuemer={uebersicht.eigentuemer}
              eigentuemerAnlegen={eigentuemerAnlegen}
              speichern={(eingabe) => einheitSpeichern(bearbeitung.einheit?.id ?? null, eingabe)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'eigentuemer' && (
            <EigentuemerFormular
              eigentuemer={bearbeitung.eigentuemer}
              speichern={(_id, eingabe) => eigentuemerSpeichern(bearbeitung.eigentuemer.id, eingabe)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'wechsel' && (
            <EigentuemerwechselFormular
              einheit={bearbeitung.einheit}
              zuordnungen={uebersicht.zuordnungen.filter(
                (zuordnung) => zuordnung.einheitId === bearbeitung.einheit.id,
              )}
              eigentuemer={uebersicht.eigentuemer}
              eigentuemerAnlegen={eigentuemerAnlegen}
              erfassen={wechselErfassen}
              zuruecknehmen={(ab) => wechselZuruecknehmen(bearbeitung.einheit.id, ab)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
        </Dialog>
      )}

      {personenBearbeitung !== null && personen && jahr !== '' && <Dialog titel={personenBearbeitung === true ? 'Personenzahl mit Stichtag erfassen' : 'Personenzahl ändern'} hinweis={hinweis} schliessen={() => setPersonenBearbeitung(null)}>
        <PersonenzahlFormular einheiten={uebersicht.einheiten} jahr={Number(jahr)} initial={personenBearbeitung === true ? undefined : personenBearbeitung} speichern={personenzahlSpeichern} abbrechen={() => setPersonenBearbeitung(null)} gesperrt={gesperrt} />
      </Dialog>}

      {bearbeitung === null && hinweis !== '' && (
        <p role="status" className="abweichung">
          {hinweis}
        </p>
      )}
    </>
  )
}

function fenstertitel(bearbeitung: Bearbeitung): string {
  if (bearbeitung.art === 'eigentuemer') {
    return `Eigentümer ändern: ${bearbeitung.eigentuemer.name}`
  }
  if (bearbeitung.art === 'wechsel') {
    return `Eigentümerwechsel: ${bearbeitung.einheit.bezeichnung}`
  }
  return bearbeitung.einheit === null
    ? 'Neue Einheit'
    : `Einheit ändern: ${bearbeitung.einheit.bezeichnung}`
}

/**
 * Der Eigentümer, mit dem die Folge einer Einheit beginnt — den das Formular
 * zum Ändern anbietet und nicht den heutigen: die Angabe dort berichtigt den
 * Anfang der Folge und ist kein Verkauf.
 */
function ersteZuordnung(uebersicht: Einheitenuebersicht, einheitId: number): Eigentuemer | null {
  return (
    uebersicht.zuordnungen.find(
      (zuordnung) => zuordnung.einheitId === einheitId && zuordnung.ab === null,
    )?.eigentuemer ?? null
  )
}

