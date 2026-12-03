import { useCallback, useEffect, useState } from 'react'

import type {
  Bankkonto,
  BankkontoEingabe,
  Buchungsuebersicht,
  Jahresabrechnung,
  Jahreskontostand,
  JahreskontostandSpeicherung,
  Umbuchung,
  UmbuchungEingabe,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { sendeAnfrage, type Buchungsantwort, type Jahresabrechnungsantwort } from './api.ts'
import { BankkontoFormular } from './BankkontoFormular.tsx'
import { Dialog } from './Dialog.tsx'
import { JahreskontostaendeFormular } from './JahreskontostaendeFormular.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { TabellenAktionsknopf } from './TabellenAktionsknopf.tsx'
import { UmbuchungFormular } from './UmbuchungFormular.tsx'
import { useJahreskontext } from './Jahreskontext.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

type Bearbeitung =
  | { art: 'bankkonto'; bankkonto: Bankkonto | null }
  | { art: 'umbuchung'; umbuchung: Umbuchung | null }

export function KontoSeite() {
  const { jahr } = useJahreskontext()
  const [abrechnung, setAbrechnung] = useState<Jahresabrechnung | null>(null)
  const [staende, setStaende] = useState<readonly Jahreskontostand[]>([])
  const [uebersicht, setUebersicht] = useState<Buchungsuebersicht | null>(null)
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null)
  const [hinweis, setHinweis] = useState('')
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()
  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  const laden = useCallback(async () => {
    const [stand, bewegungen, konto] = await Promise.all([
      sendeAnfrage<Jahresabrechnungsantwort>(`/api/jahresabrechnung${abfrage}`),
      sendeAnfrage<Buchungsantwort>('/api/buchungen'),
      abfrage
        ? sendeAnfrage<{ staende: readonly Jahreskontostand[] }>(`/api/jahreskontostaende${abfrage}`)
        : Promise.resolve({ staende: [] as readonly Jahreskontostand[] }),
    ])
    setAbrechnung(stand.abrechnung)
    setUebersicht(bewegungen.uebersicht)
    setStaende(konto.staende)
  }, [abfrage])

  useEffect(() => {
    void laden().catch((fehler: unknown) =>
      setHinweis(fehler instanceof Error ? fehler.message : 'Die Kontodaten konnten nicht geladen werden.'),
    )
  }, [laden])

  async function aendere(auftrag: () => Promise<unknown>): Promise<boolean> {
    return (await geschuetzt(async () => {
      setHinweis('')
      try {
        await auftrag()
        await laden()
        return true
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
        return false
      }
    })) ?? false
  }

  function schliessen(): void {
    schliessenGesperrt(() => {
      setBearbeitung(null)
      setHinweis('')
    })
  }

  async function bankkontoSpeichern(id: number | null, eingabe: BankkontoEingabe): Promise<void> {
    if (await aendere(() => sendeAnfrage(id === null ? '/api/bankkonten' : `/api/bankkonten/${id}`, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function umbuchungSpeichern(id: number | null, eingabe: UmbuchungEingabe): Promise<void> {
    if (await aendere(() => sendeAnfrage(id === null ? '/api/umbuchungen' : `/api/umbuchungen/${id}`, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function bestaendeSpeichern(eingaben: readonly JahreskontostandSpeicherung[]): Promise<void> {
    await aendere(() => sendeAnfrage(`/api/jahreskontostaende${abfrage}`, 'PUT', eingaben))
  }

  const kopf = <Seitenkopf titel="Konto" erklaerung="Bankkonten, Jahresbewegungen und Abgleich mit den Kontoauszügen." />
  if (abrechnung === null || uebersicht === null) {
    return <>{kopf}<p role="status" className={hinweis ? 'abweichung' : undefined}>{hinweis || 'Wird geladen …'}</p></>
  }

  if (abrechnung.jahr === null) {
    return <>{kopf}<p role="status">Noch keine Wirtschaftsperiode angelegt. Legen Sie das Abrechnungsjahr oben in der Navigation an.</p></>
  }

  return (
    <>
      {kopf}
      <section className="karte konto-jahresbewegungen" aria-labelledby="konto-jahresbewegungen-titel">
        <h2 id="konto-jahresbewegungen-titel">{abrechnung.jahr}: Anfang, Bewegung, Ende</h2>
        <div className="konto-tabelle">
          <table>
            <thead><tr><th>Bankkonto</th><th className="zahl">Anfang</th><th className="zahl">Jahresbewegung</th><th className="zahl">Berechnetes Ende</th><th className="zahl">Laut Kontoauszug</th></tr></thead>
            <tbody>
              {staende.map((stand) => <tr key={stand.bankkonto.id}>
                <th scope="row">{stand.bankkonto.bezeichnung}</th>
                <td className="zahl">{stand.anfangsbestandCent === null ? <span className="betrag-achtung">Anfangsbestand fehlt</span> : alsEuro(stand.anfangsbestandCent)}</td>
                <td className="zahl">{alsEuro(stand.bewegungenCent)}</td>
                <td className="zahl">{stand.berechneterEndbestandCent === null ? '—' : alsEuro(stand.berechneterEndbestandCent)}</td>
                <td className="zahl">{stand.endbestandCent === null ? 'Noch nicht erfasst' : alsEuro(stand.endbestandCent)}</td>
              </tr>)}
              {staende.length === 0 && <tr><td className="leer" colSpan={5}>Noch kein Bankkonto angelegt.</td></tr>}
            </tbody>
          </table>
        </div>
        <p>Jahresbewegung: undatierte Buchungen zählen zum Zuordnungsjahr, datierte zum Zahlungsjahr. Umbuchungen werden je Konto gegenläufig gezählt.</p>
      </section>

      <JahreskontostaendeFormular
        key={`${abrechnung.jahr}:${JSON.stringify(staende)}`}
        jahr={abrechnung.jahr}
        staende={staende}
        bearbeitbar={!abrechnung.abgeschlossen && abrechnung.fassung === null}
        gesperrt={gesperrt}
        speichern={bestaendeSpeichern}
      />

      <section className="karte konto-bankkonten">
        <h2>Bankkonten</h2>
        <table><thead><tr><th>Bezeichnung</th><th>Zweck</th><th><span className="nur-fuer-vorleser">Aktionen</span></th></tr></thead>
          <tbody>{uebersicht.bankkonten.map((bankkonto) => <tr key={bankkonto.id}>
            <td>{bankkonto.bezeichnung}</td><td>{bankkonto.zweck === 'erhaltungsruecklage' ? 'Erhaltungsrücklage' : 'Bewirtschaftung'}</td>
            <td><div className="tabellenaktionen">
              <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Bankkonto ändern" ausfuehren={() => setBearbeitung({ art: 'bankkonto', bankkonto })} />
              <TabellenAktionsknopf symbol="loeschen" beschriftung="Bankkonto löschen" ausfuehren={() => {
                if (confirm(`Das Bankkonto „${bankkonto.bezeichnung}“ löschen?`)) void aendere(() => sendeAnfrage(`/api/bankkonten/${bankkonto.id}`, 'DELETE'))
              }} />
            </div></td>
          </tr>)}
          {uebersicht.bankkonten.length === 0 && <tr><td colSpan={3} className="leer">Noch kein Bankkonto angelegt.</td></tr>}</tbody>
        </table>
      </section>

      {uebersicht.umbuchungen.length > 0 && <section className="karte">
        <table><caption>Umbuchungen</caption><thead><tr><th>Datum</th><th>Von</th><th>Auf</th><th>Text</th><th className="zahl">Betrag</th><th><span className="nur-fuer-vorleser">Aktionen</span></th></tr></thead>
          <tbody>{uebersicht.umbuchungen.map((umbuchung) => <tr key={umbuchung.id}>
            <td>{alsTag(umbuchung.datum)}</td><td>{umbuchung.von.bezeichnung}</td><td>{umbuchung.nach.bezeichnung}</td><td>{umbuchung.text}</td><td className="zahl">{alsEuro(umbuchung.betragCent)}</td>
            <td><div className="tabellenaktionen">
              <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Umbuchung ändern" ausfuehren={() => setBearbeitung({ art: 'umbuchung', umbuchung })} />
              <TabellenAktionsknopf symbol="loeschen" beschriftung="Umbuchung löschen" ausfuehren={() => { if (confirm(`Umbuchung vom ${alsTag(umbuchung.datum)} über ${alsEuro(umbuchung.betragCent)} löschen?`)) void aendere(() => sendeAnfrage(`/api/umbuchungen/${umbuchung.id}`, 'DELETE')) }} />
            </div></td>
          </tr>)}</tbody>
        </table>
      </section>}

      <div className="knopfreihe">
        <button type="button" className="haupt" onClick={() => setBearbeitung({ art: 'bankkonto', bankkonto: null })}>Bankkonto anlegen</button>
        <button type="button" disabled={uebersicht.bankkonten.length < 2} onClick={() => setBearbeitung({ art: 'umbuchung', umbuchung: null })}>Umbuchung erfassen</button>
      </div>
      {hinweis && <p role="status" className="abweichung">{hinweis}</p>}
      {bearbeitung && <Dialog titel={bearbeitung.art === 'bankkonto' ? bearbeitung.bankkonto ? 'Bankkonto ändern' : 'Bankkonto anlegen' : bearbeitung.umbuchung ? 'Umbuchung ändern' : 'Umbuchung erfassen'} hinweis={hinweis} schliessen={schliessen}>
        {bearbeitung.art === 'bankkonto' ? <BankkontoFormular bankkonto={bearbeitung.bankkonto} speichern={(eingabe) => bankkontoSpeichern(bearbeitung.bankkonto?.id ?? null, eingabe)} abbrechen={schliessen} gesperrt={gesperrt} /> : <UmbuchungFormular umbuchung={bearbeitung.umbuchung} bankkonten={uebersicht.bankkonten} speichern={(eingabe) => umbuchungSpeichern(bearbeitung.umbuchung?.id ?? null, eingabe)} abbrechen={schliessen} gesperrt={gesperrt} />}
      </Dialog>}
    </>
  )
}
