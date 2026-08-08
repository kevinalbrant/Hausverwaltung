import { useEffect, useState } from 'react'

import type {
  Bankkonto,
  BankkontoEingabe,
  Buchung,
  BuchungEingabe,
  Buchungsuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { sendeAnfrage, type Buchungsantwort } from './api.ts'
import { BankkontoFormular, zweckwort } from './BankkontoFormular.tsx'
import { BuchungFormular } from './BuchungFormular.tsx'
import { Dialog } from './Dialog.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

type Bearbeitung =
  | { readonly art: 'buchung'; readonly buchung: Buchung | null }
  | { readonly art: 'bankkonto'; readonly bankkonto: Bankkonto | null }

/** Der Filter, wie er im Formular steht: leer heißt „grenzt nicht ein". */
type Filter = {
  readonly von: string
  readonly bis: string
  readonly kostenartId: string
  readonly bankkontoId: string
}

const ohneFilter: Filter = { von: '', bis: '', kostenartId: '', bankkontoId: '' }

/**
 * Der Filter reist als Abfrage an jedem Aufruf mit — auch an einer Änderung.
 * Sonst spränge die Liste nach dem Speichern auf alle Buchungen zurück, und die
 * Prüfung, um derentwillen gefiltert wurde, begänne von vorn.
 */
function pfad(bereich: string, abfrage: string): string {
  return abfrage === '' ? `/api/${bereich}` : `/api/${bereich}?${abfrage}`
}

export function BuchungenSeite() {
  const [uebersicht, setUebersicht] = useState<Buchungsuebersicht | null>(null)
  const [filter, setFilter] = useState<Filter>(ohneFilter)
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null)
  const [hinweis, setHinweis] = useState('')

  const abfrage = new URLSearchParams(
    Object.entries(filter).filter(([, wert]) => wert !== ''),
  ).toString()

  useEffect(() => {
    void sendeAnfrage<Buchungsantwort>(pfad('buchungen', abfrage))
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Buchungen konnten nicht geladen werden.'))
  }, [abfrage])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Formular offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function aendere(auftrag: Promise<Buchungsantwort>): Promise<boolean> {
    setHinweis('')
    try {
      setUebersicht((await auftrag).uebersicht)
      return true
    } catch (fehler) {
      setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
      return false
    }
  }

  /** Schließt das Fenster und nimmt den Hinweis mit, der zu ihm gehörte. */
  function schliessen(): void {
    setBearbeitung(null)
    setHinweis('')
  }

  async function buchungSpeichern(id: number | null, eingabe: BuchungEingabe): Promise<void> {
    const ziel = id === null ? pfad('buchungen', abfrage) : pfad(`buchungen/${id}`, abfrage)
    if (await aendere(sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function bankkontoSpeichern(id: number | null, eingabe: BankkontoEingabe): Promise<void> {
    const ziel = id === null ? pfad('bankkonten', abfrage) : pfad(`bankkonten/${id}`, abfrage)
    if (await aendere(sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  function loeschen(buchung: Buchung): void {
    if (!confirm(`Die Buchung vom ${alsTag(buchung.datum)} über ${alsEuro(buchung.betragCent)} löschen?`)) {
      return
    }
    void aendere(sendeAnfrage(pfad(`buchungen/${buchung.id}`, abfrage), 'DELETE'))
  }

  const kopf = (
    <Seitenkopf
      titel="Buchungen"
      erklaerung="Was auf den Konten der Gemeinschaft zu- und abgeflossen ist — die Grundlage jeder Abrechnung."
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

  const buchbar = uebersicht.bankkonten.length > 0 && uebersicht.kostenarten.length > 0

  return (
    <>
      {kopf}

      <Kontostaende
        bankkonten={uebersicht.bankkonten}
        aendern={(bankkonto) => setBearbeitung({ art: 'bankkonto', bankkonto })}
      />

      <div className="karte filter">
        <label className="mittel">
          Von
          <input
            type="date"
            value={filter.von}
            onChange={(ereignis) => setFilter({ ...filter, von: ereignis.target.value })}
          />
        </label>
        <label className="mittel">
          Bis
          <input
            type="date"
            value={filter.bis}
            onChange={(ereignis) => setFilter({ ...filter, bis: ereignis.target.value })}
          />
        </label>
        <label>
          Kostenart
          <select
            value={filter.kostenartId}
            onChange={(ereignis) => setFilter({ ...filter, kostenartId: ereignis.target.value })}
          >
            <option value="">— alle —</option>
            {uebersicht.kostenarten.map((kostenart) => (
              <option key={kostenart.id} value={kostenart.id}>
                {kostenart.bezeichnung}
              </option>
            ))}
          </select>
        </label>
        <label>
          Bankkonto
          <select
            value={filter.bankkontoId}
            onChange={(ereignis) => setFilter({ ...filter, bankkontoId: ereignis.target.value })}
          >
            <option value="">— alle —</option>
            {uebersicht.bankkonten.map((bankkonto) => (
              <option key={bankkonto.id} value={bankkonto.id}>
                {bankkonto.bezeichnung}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="leise" onClick={() => setFilter(ohneFilter)}>
          Filter zurücksetzen
        </button>
      </div>

      <div className="karte">
        <table>
          <thead>
            <tr>
              <th scope="col">Datum</th>
              <th scope="col">Text</th>
              <th scope="col">Kostenart</th>
              <th scope="col">Bankkonto</th>
              <th scope="col">In der Verteilung</th>
              <th scope="col" className="zahl">
                Betrag
              </th>
              <th scope="col">
                <span className="nur-fuer-vorleser">Bearbeiten</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {uebersicht.buchungen.map((buchung) => (
              <tr key={buchung.id}>
                <td>{alsTag(buchung.datum)}</td>
                <td>{buchung.text}</td>
                <td>{buchung.kostenart.bezeichnung}</td>
                <td>{buchung.bankkonto.bezeichnung}</td>
                <td>
                  <span className={buchung.umlagerelevant ? 'zustand ja' : 'zustand'}>
                    {buchung.umlagerelevant ? 'ja' : 'nein'}
                  </span>
                </td>
                <td className="zahl">{alsEuro(buchung.betragCent)}</td>
                <td>
                  <button
                    type="button"
                    className="leise"
                    onClick={() => setBearbeitung({ art: 'buchung', buchung })}
                  >
                    Ändern
                  </button>{' '}
                  <button type="button" className="leise" onClick={() => loeschen(buchung)}>
                    Löschen
                  </button>
                </td>
              </tr>
            ))}
            {uebersicht.buchungen.length === 0 && (
              <tr>
                <td colSpan={7} className="leer">
                  {abfrage === ''
                    ? 'Noch keine Buchung erfasst.'
                    : 'Keine Buchung passt zu diesem Filter.'}
                </td>
              </tr>
            )}
          </tbody>
          {uebersicht.buchungen.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={5}>Summe der angezeigten Buchungen</td>
                <td className="zahl">{alsEuro(uebersicht.summeCent)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="knopfreihe">
        <button
          type="button"
          className="haupt"
          disabled={!buchbar}
          onClick={() => setBearbeitung({ art: 'buchung', buchung: null })}
        >
          Buchung erfassen
        </button>
        <button
          type="button"
          onClick={() => setBearbeitung({ art: 'bankkonto', bankkonto: null })}
        >
          Bankkonto anlegen
        </button>
      </div>

      {!buchbar && (
        <p role="status">
          Eine Buchung braucht ein Bankkonto und eine Kostenart. Legen Sie zuerst
          {uebersicht.bankkonten.length === 0 ? ' ein Bankkonto' : ''}
          {uebersicht.bankkonten.length === 0 && uebersicht.kostenarten.length === 0 ? ' und' : ''}
          {uebersicht.kostenarten.length === 0 ? ' im Bereich Kostenarten eine Kostenart' : ''} an.
        </p>
      )}

      {bearbeitung !== null && (
        <Dialog titel={fenstertitel(bearbeitung)} hinweis={hinweis} schliessen={schliessen}>
          {bearbeitung.art === 'buchung' ? (
            <BuchungFormular
              buchung={bearbeitung.buchung}
              bankkonten={uebersicht.bankkonten}
              kostenarten={uebersicht.kostenarten}
              speichern={(eingabe) => buchungSpeichern(bearbeitung.buchung?.id ?? null, eingabe)}
              abbrechen={schliessen}
            />
          ) : (
            <BankkontoFormular
              bankkonto={bearbeitung.bankkonto}
              speichern={(eingabe) => bankkontoSpeichern(bearbeitung.bankkonto?.id ?? null, eingabe)}
              abbrechen={schliessen}
            />
          )}
        </Dialog>
      )}

      {bearbeitung === null && hinweis !== '' && <p role="status">{hinweis}</p>}
    </>
  )
}

/**
 * Die Stände der Bankkonten. Sie stehen über den Buchungen, weil sie deren
 * Ergebnis sind — und weil der Blick vor einer Abrechnung zuerst dorthin geht.
 */
function Kontostaende(eigenschaften: {
  bankkonten: readonly Bankkonto[]
  aendern: (bankkonto: Bankkonto) => void
}) {
  if (eigenschaften.bankkonten.length === 0) {
    return (
      <div className="karte">
        <table>
          <tbody>
            <tr>
              <td className="leer">Noch kein Bankkonto angelegt.</td>
            </tr>
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="karte">
      <table>
        <thead>
          <tr>
            <th scope="col">Bankkonto</th>
            <th scope="col">Zweck</th>
            <th scope="col" className="zahl">
              Stand
            </th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Bearbeiten</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {eigenschaften.bankkonten.map((bankkonto) => (
            <tr key={bankkonto.id}>
              <td>{bankkonto.bezeichnung}</td>
              <td>{zweckwort(bankkonto.zweck)}</td>
              <td className="zahl">{alsEuro(bankkonto.standCent)}</td>
              <td>
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.aendern(bankkonto)}
                >
                  Ändern
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function fenstertitel(bearbeitung: Bearbeitung): string {
  if (bearbeitung.art === 'bankkonto') {
    return bearbeitung.bankkonto === null
      ? 'Neues Bankkonto'
      : `Bankkonto ändern: ${bearbeitung.bankkonto.bezeichnung}`
  }
  return bearbeitung.buchung === null ? 'Neue Buchung' : 'Buchung ändern'
}

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })

function alsEuro(cent: number): string {
  return euro.format(cent / 100)
}

/** `2026-03-14` wird zu `14.03.2026` — ohne Umweg über eine Zeitzone. */
function alsTag(datum: string): string {
  const [jahr, monat, tag] = datum.split('-')
  return `${tag}.${monat}.${jahr}`
}
