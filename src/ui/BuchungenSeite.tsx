import { useCallback, useEffect, useState } from 'react'

import type { Buchung, BuchungEingabe, Buchungsuebersicht } from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { sendeAnfrage, type Buchungsantwort } from './api.ts'
import { BuchungFormular } from './BuchungFormular.tsx'
import { Dialog } from './Dialog.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { TabellenAktionsknopf } from './TabellenAktionsknopf.tsx'
import { useJahreskontext } from './Jahreskontext.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

type Filter = { von: string; bis: string; kostenartId: string; bankkontoId: string }
const ohneFilter: Filter = { von: '', bis: '', kostenartId: '', bankkontoId: '' }

export function BuchungenSeite() {
  const { jahr } = useJahreskontext()
  const [uebersicht, setUebersicht] = useState<Buchungsuebersicht | null>(null)
  const [filter, setFilter] = useState(ohneFilter)
  const [bearbeitung, setBearbeitung] = useState<Buchung | null | undefined>(undefined)
  const [hinweis, setHinweis] = useState('')
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()
  const parameter = new URLSearchParams()
  if (jahr) parameter.set('jahr', jahr)
  Object.entries(filter).forEach(([name, wert]) => {
    if (wert !== '') parameter.set(name, wert)
  })
  const abfrage = parameter.toString()
  const pfad = useCallback(
    (id?: number) => `/api/buchungen${id === undefined ? '' : `/${id}`}${abfrage ? `?${abfrage}` : ''}`,
    [abfrage],
  )

  useEffect(() => {
    void sendeAnfrage<Buchungsantwort>(pfad())
      .then(({ uebersicht: neu }) => setUebersicht(neu))
      .catch(() => setHinweis('Die Buchungen konnten nicht geladen werden.'))
  }, [abfrage, pfad])

  function schliessen(): void {
    schliessenGesperrt(() => { setBearbeitung(undefined); setHinweis('') })
  }

  async function speichern(id: number | null, eingabe: BuchungEingabe): Promise<void> {
    const gespeichert = await geschuetzt(async () => {
      setHinweis('')
      try {
        const antwort = await sendeAnfrage<Buchungsantwort>(pfad(id ?? undefined), id === null ? 'POST' : 'PUT', eingabe)
        setUebersicht(antwort.uebersicht)
        return true
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
        return false
      }
    })
    if (gespeichert) schliessen()
  }

  function loeschen(buchung: Buchung): void {
    if (!confirm(`Buchung ${buchung.kostenart.bezeichnung} ${buchung.jahr} über ${alsEuro(buchung.betragCent)} löschen?`)) return
    void geschuetzt(async () => {
      try {
        const antwort = await sendeAnfrage<Buchungsantwort>(pfad(buchung.id), 'DELETE')
        setUebersicht(antwort.uebersicht)
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Löschen fehlgeschlagen.')
      }
    })
  }

  const kopf = <Seitenkopf titel="Buchungen" erklaerung="Einnahmen und Ausgaben erfassen und dem Abrechnungsjahr zuordnen. Der Zahlungstag bleibt optional." />
  if (uebersicht === null) return <>{kopf}<p role="status" className={hinweis ? 'abweichung' : undefined}>{hinweis || 'Wird geladen …'}</p></>

  return <>
    {kopf}
    <section className="karte buchungen-karte" aria-labelledby="buchungen-liste-titel">
      <div className="knopfreihe tabellenaktion">
        <h2 id="buchungen-liste-titel">Erfasste Buchungen</h2>
        <button type="button" className="haupt" disabled={!uebersicht.bankkonten.length || !uebersicht.kostenarten.length} onClick={() => setBearbeitung(null)}>Buchung erfassen</button>
      </div>
      {(!uebersicht.bankkonten.length || !uebersicht.kostenarten.length) && <p className="nebenbei buchungen-voraussetzung">Zum Erfassen braucht es ein Bankkonto und mindestens eine Kostenart.</p>}
      <div className="filter buchungsfilter" aria-label="Buchungen filtern">
      <label>
        Kostenart
        <select value={filter.kostenartId} onChange={(event) => setFilter({ ...filter, kostenartId: event.target.value })}>
          <option value="">Alle Kostenarten</option>
          {uebersicht.kostenarten.map((kostenart) => <option key={kostenart.id} value={kostenart.id}>{kostenart.bezeichnung}</option>)}
        </select>
      </label>
      <label>
        Bankkonto
        <select value={filter.bankkontoId} onChange={(event) => setFilter({ ...filter, bankkontoId: event.target.value })}>
          <option value="">Alle Bankkonten</option>
          {uebersicht.bankkonten.map((bankkonto) => <option key={bankkonto.id} value={bankkonto.id}>{bankkonto.bezeichnung}</option>)}
        </select>
      </label>
      <label>Zahlungstag von<input type="date" value={filter.von} onChange={(event) => setFilter({ ...filter, von: event.target.value })} /></label>
      <label>Zahlungstag bis<input type="date" value={filter.bis} onChange={(event) => setFilter({ ...filter, bis: event.target.value })} /></label>
      <button type="button" className="leise" aria-label="Filter zurücksetzen" title="Filter zurücksetzen" onClick={() => setFilter(ohneFilter)}>Zurücksetzen</button>
      </div>

      <div className="konto-tabelle">
      <table>
        <thead><tr><th>Zuordnungsjahr</th><th>Zahlungstag</th><th>Beschreibung</th><th>Kostenart</th><th>Bankkonto</th><th>Verteilung</th><th className="zahl">Betrag</th><th><span className="nur-fuer-vorleser">Aktionen</span></th></tr></thead>
        <tbody>
          {uebersicht.buchungen.map((buchung) => <tr key={buchung.id}>
            <td>{buchung.jahr}</td><td>{buchung.datum === null ? '—' : alsTag(buchung.datum)}</td>
            <td>{buchung.text.trim() || `${buchung.kostenart.bezeichnung} ${buchung.jahr}`}</td><td>{buchung.kostenart.bezeichnung}</td><td>{buchung.bankkonto.bezeichnung}</td>
            <td><span className={buchung.umlagerelevant ? 'zustand ja' : 'zustand'}>{buchung.umlagerelevant ? 'ja' : 'nein'}</span></td><td className="zahl">{alsEuro(buchung.betragCent)}</td>
            <td>
              <div className="tabellenaktionen">
                <TabellenAktionsknopf symbol="bearbeiten" beschriftung="Buchung ändern" ausfuehren={() => setBearbeitung(buchung)} />
                <TabellenAktionsknopf symbol="loeschen" beschriftung="Buchung löschen" ausfuehren={() => loeschen(buchung)} />
              </div>
            </td>
          </tr>)}
          {uebersicht.buchungen.length === 0 && <tr><td colSpan={8} className="leer">{jahr ? `Keine Buchungen für ${jahr} mit diesen Filtern.` : 'Noch keine Buchungen erfasst.'}</td></tr>}
        </tbody>
        {uebersicht.buchungen.length > 0 && <tfoot><tr><td colSpan={6}>Summe der angezeigten Buchungen</td><td className="zahl">{alsEuro(uebersicht.summeCent)}</td><td /></tr></tfoot>}
      </table>
      </div>
    </section>

    {hinweis && <p role="status" className="abweichung">{hinweis}</p>}
    {bearbeitung !== undefined && <Dialog titel={bearbeitung === null ? 'Buchung erfassen' : 'Buchung ändern'} hinweis={hinweis} schliessen={schliessen}>
      <BuchungFormular buchung={bearbeitung} jahr={jahr ? Number(jahr) : null} bankkonten={uebersicht.bankkonten} kostenarten={uebersicht.kostenarten} speichern={(eingabe) => speichern(bearbeitung?.id ?? null, eingabe)} abbrechen={schliessen} gesperrt={gesperrt} />
    </Dialog>}
  </>
}
