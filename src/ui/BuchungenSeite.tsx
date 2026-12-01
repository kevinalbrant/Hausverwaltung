import { useEffect, useState } from 'react'

import type {
  Bankkonto,
  BankkontoEingabe,
  Buchung,
  BuchungEingabe,
  Buchungsuebersicht,
  Umbuchung,
  UmbuchungEingabe,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag, betragsklasse } from './anzeige.ts'
import { sendeAnfrage, type Buchungsantwort } from './api.ts'
import { BankkontoFormular, zweckwort } from './BankkontoFormular.tsx'
import { BuchungFormular } from './BuchungFormular.tsx'
import { Dialog } from './Dialog.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { UmbuchungFormular } from './UmbuchungFormular.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

type Bearbeitung =
  | { readonly art: 'buchung'; readonly buchung: Buchung | null }
  | { readonly art: 'umbuchung'; readonly umbuchung: Umbuchung | null }
  | { readonly art: 'bankkonto'; readonly bankkonto: Bankkonto | null }

/** Der Filter, wie er im Formular steht: leer heißt „grenzt nicht ein". */
type Filter = {
  readonly jahr: string
  readonly von: string
  readonly bis: string
  readonly kostenartId: string
  readonly bankkontoId: string
}

const ohneFilter: Filter = { jahr: '', von: '', bis: '', kostenartId: '', bankkontoId: '' }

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
  const { laeuft: gesperrt, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  const abfrage = new URLSearchParams(
    Object.entries(filter).filter(([, wert]) => wert !== ''),
  ).toString()

  useEffect(() => {
    void sendeAnfrage<Buchungsantwort>(pfad('buchungen', abfrage))
      .then((antwort) => setUebersicht(antwort.uebersicht))
      .catch(() => setHinweis('Die Rechnungen konnten nicht geladen werden.'))
  }, [abfrage])

  /**
   * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
   * Was schiefging, steht als Hinweis da und lässt das Formular offen — die
   * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
   */
  async function aendere(auftrag: () => Promise<Buchungsantwort>): Promise<boolean> {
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

  async function buchungSpeichern(id: number | null, eingabe: BuchungEingabe): Promise<void> {
    const ziel = id === null ? pfad('buchungen', abfrage) : pfad(`buchungen/${id}`, abfrage)
    if (await aendere(() => sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function umbuchungSpeichern(id: number | null, eingabe: UmbuchungEingabe): Promise<void> {
    const ziel = id === null ? pfad('umbuchungen', abfrage) : pfad(`umbuchungen/${id}`, abfrage)
    if (await aendere(() => sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  async function bankkontoSpeichern(id: number | null, eingabe: BankkontoEingabe): Promise<void> {
    const ziel = id === null ? pfad('bankkonten', abfrage) : pfad(`bankkonten/${id}`, abfrage)
    if (await aendere(() => sendeAnfrage(ziel, id === null ? 'POST' : 'PUT', eingabe))) schliessen()
  }

  function bankkontoLoeschen(bankkonto: Bankkonto): void {
    if (!confirm(`Das Bankkonto „${bankkonto.bezeichnung}" löschen?`)) return
    void aendere(() => sendeAnfrage(pfad(`bankkonten/${bankkonto.id}`, abfrage), 'DELETE'))
  }

  function loeschen(buchung: Buchung): void {
    if (
      !confirm(
        `Die Rechnung ${buchung.kostenart.bezeichnung} ${buchung.jahr} über ${alsEuro(buchung.betragCent)} löschen?`,
      )
    ) {
      return
    }
    void aendere(() => sendeAnfrage(pfad(`buchungen/${buchung.id}`, abfrage), 'DELETE'))
  }

  function umbuchungLoeschen(umbuchung: Umbuchung): void {
    if (
      !confirm(
        `Die Umbuchung vom ${alsTag(umbuchung.datum)} über ${alsEuro(umbuchung.betragCent)} löschen?`,
      )
    ) {
      return
    }
    void aendere(() => sendeAnfrage(pfad(`umbuchungen/${umbuchung.id}`, abfrage), 'DELETE'))
  }

  const kopf = (
    <Seitenkopf
      titel="Rechnungen"
      erklaerung="Kosten werden dem Jahr zugeordnet, zu dem sie gehören. Ein Zahlungstag ist optional und verschiebt diese Zuordnung nicht."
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

  const buchbar = uebersicht.bankkonten.length > 0 && uebersicht.kostenarten.length > 0

  return (
    <>
      {kopf}

      <Kontostaende
        bankkonten={uebersicht.bankkonten}
        aendern={(bankkonto) => setBearbeitung({ art: 'bankkonto', bankkonto })}
        loeschen={bankkontoLoeschen}
      />

      <div className="karte filter">
        <label className="kurz">
          Zuordnungsjahr der Rechnungen
          <input
            type="number"
            min="1900"
            max="2999"
            step="1"
            value={filter.jahr}
            onChange={(ereignis) => setFilter({ ...filter, jahr: ereignis.target.value })}
          />
        </label>
        <span className="nebenbei">
          Umbuchungen werden weiterhin nach ihrem Bewegungsdatum eingegrenzt.
        </span>
        <label className="mittel">
          Zahlungstag von
          <input
            type="date"
            value={filter.von}
            onChange={(ereignis) => setFilter({ ...filter, von: ereignis.target.value })}
          />
        </label>
        <label className="mittel">
          Zahlungstag bis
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
              <th scope="col">Zuordnungsjahr</th>
              <th scope="col">Zahlungstag</th>
              <th scope="col">Beschreibung</th>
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
                <td>{buchung.jahr}</td>
                <td>{buchung.datum === null ? '—' : alsTag(buchung.datum)}</td>
                <td>
                  {buchung.text.trim() === ''
                    ? `${buchung.kostenart.bezeichnung} ${buchung.jahr}`
                    : buchung.text}
                </td>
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
                <td colSpan={8} className="leer">
                  {abfrage === ''
                    ? 'Noch keine Rechnung erfasst.'
                    : 'Keine Rechnung passt zu diesem Filter.'}
                </td>
              </tr>
            )}
          </tbody>
          {uebersicht.buchungen.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={6}>Summe der angezeigten Rechnungen</td>
                <td className="zahl">{alsEuro(uebersicht.summeCent)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <Umbuchungen
        umbuchungen={uebersicht.umbuchungen}
        aendern={(umbuchung) => setBearbeitung({ art: 'umbuchung', umbuchung })}
        loeschen={umbuchungLoeschen}
      />

      <div className="knopfreihe">
        <button
          type="button"
          className="haupt"
          disabled={!buchbar}
          onClick={() => setBearbeitung({ art: 'buchung', buchung: null })}
        >
          Rechnung erfassen
        </button>
        <button
          type="button"
          disabled={uebersicht.bankkonten.length < 2}
          onClick={() => setBearbeitung({ art: 'umbuchung', umbuchung: null })}
        >
          Umbuchung erfassen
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
          Eine Rechnung braucht ein Bankkonto und eine Kostenart. Legen Sie zuerst
          {uebersicht.bankkonten.length === 0 ? ' ein Bankkonto' : ''}
          {uebersicht.bankkonten.length === 0 && uebersicht.kostenarten.length === 0 ? ' und' : ''}
          {uebersicht.kostenarten.length === 0 ? ' im Bereich Kostenarten eine Kostenart' : ''} an.
        </p>
      )}

      {bearbeitung !== null && (
        <Dialog titel={fenstertitel(bearbeitung)} hinweis={hinweis} schliessen={schliessen}>
          {bearbeitung.art === 'buchung' && (
            <BuchungFormular
              buchung={bearbeitung.buchung}
              bankkonten={uebersicht.bankkonten}
              kostenarten={uebersicht.kostenarten}
              speichern={(eingabe) => buchungSpeichern(bearbeitung.buchung?.id ?? null, eingabe)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'umbuchung' && (
            <UmbuchungFormular
              umbuchung={bearbeitung.umbuchung}
              bankkonten={uebersicht.bankkonten}
              speichern={(eingabe) => umbuchungSpeichern(bearbeitung.umbuchung?.id ?? null, eingabe)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
          {bearbeitung.art === 'bankkonto' && (
            <BankkontoFormular
              bankkonto={bearbeitung.bankkonto}
              speichern={(eingabe) => bankkontoSpeichern(bearbeitung.bankkonto?.id ?? null, eingabe)}
              abbrechen={schliessen}
              gesperrt={gesperrt}
            />
          )}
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

/**
 * Die Stände der Bankkonten. Sie stehen über den Rechnungen, weil sie deren
 * Ergebnis sind — und weil der Blick vor einer Abrechnung zuerst dorthin geht.
 */
function Kontostaende(eigenschaften: {
  bankkonten: readonly Bankkonto[]
  aendern: (bankkonto: Bankkonto) => void
  loeschen: (bankkonto: Bankkonto) => void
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
        <caption>Berechnete Kontostände aus Geldbewegungen</caption>
        <thead>
          <tr>
            <th scope="col">Bankkonto</th>
            <th scope="col">Zweck</th>
            <th scope="col" className="zahl">
              Berechneter Stand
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
              <td className={`zahl ${betragsklasse(bankkonto.standCent)}`}>
                {alsEuro(bankkonto.standCent)}
              </td>
              <td>
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.aendern(bankkonto)}
                >
                  Ändern
                </button>{' '}
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.loeschen(bankkonto)}
                >
                  Löschen
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Die Umbuchungen des Ausschnitts.
 *
 * Sie stehen in einer eigenen Tabelle unter den Buchungen und nicht zwischen
 * ihnen: eine Umbuchung hat keine Kostenart und kein Umlage-Merkmal, und in
 * jenen Spalten stünde bei ihr ein Strich, den jemand für eine vergessene
 * Angabe halten könnte. Sie fehlt aber auch nicht — ohne sie ginge oben kein
 * Kontostand auf.
 *
 * Ohne Umbuchungen keine Tabelle: eine leere Zeile über einen Vorgang, den es
 * in kleinen Gemeinschaften ein- bis zweimal im Jahr gibt, wäre die meiste Zeit
 * nur im Weg.
 */
function Umbuchungen(eigenschaften: {
  umbuchungen: readonly Umbuchung[]
  aendern: (umbuchung: Umbuchung) => void
  loeschen: (umbuchung: Umbuchung) => void
}) {
  if (eigenschaften.umbuchungen.length === 0) return null

  return (
    <div className="karte">
      <table>
        <caption>Umbuchungen zwischen eigenen Bankkonten</caption>
        <thead>
          <tr>
            <th scope="col">Datum</th>
            <th scope="col">Text</th>
            <th scope="col">Von</th>
            <th scope="col">Auf</th>
            <th scope="col" className="zahl">
              Betrag
            </th>
            <th scope="col">
              <span className="nur-fuer-vorleser">Bearbeiten</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {eigenschaften.umbuchungen.map((umbuchung) => (
            <tr key={umbuchung.id}>
              <td>{alsTag(umbuchung.datum)}</td>
              <td>{umbuchung.text}</td>
              <td>{umbuchung.von.bezeichnung}</td>
              <td>{umbuchung.nach.bezeichnung}</td>
              <td className="zahl">{alsEuro(umbuchung.betragCent)}</td>
              <td>
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.aendern(umbuchung)}
                >
                  Ändern
                </button>{' '}
                <button
                  type="button"
                  className="leise"
                  onClick={() => eigenschaften.loeschen(umbuchung)}
                >
                  Löschen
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
  if (bearbeitung.art === 'umbuchung') {
    return bearbeitung.umbuchung === null ? 'Neue Umbuchung' : 'Umbuchung ändern'
  }
  return bearbeitung.buchung === null ? 'Neue Rechnung' : 'Rechnung ändern'
}

