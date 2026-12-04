import { Fragment, useEffect, useState } from 'react'

import { BetriebskostenSeite } from './BetriebskostenSeite.tsx'
import { BuchungenSeite } from './BuchungenSeite.tsx'
import { EinheitenSeite } from './EinheitenSeite.tsx'
import { EigentuemerSeite } from './EigentuemerSeite.tsx'
import { GemeinschaftFormular } from './GemeinschaftFormular.tsx'
import { JahresabrechnungSeite } from './JahresabrechnungSeite.tsx'
import { KostenartenSeite } from './KostenartenSeite.tsx'
import { MietverhaeltnisseSeite } from './MietverhaeltnisseSeite.tsx'
import { RuecklagenSeite } from './RuecklagenSeite.tsx'
import { sendeAnfrage, type VermietungsbereichAntwort } from './api.ts'
import { VerteilungSeite } from './VerteilungSeite.tsx'
import { VorschuesseSeite } from './VorschuesseSeite.tsx'
import { WirtschaftsplanSeite } from './WirtschaftsplanSeite.tsx'
import { JahreskontextAnbieter, useJahreskontext } from './Jahreskontext.tsx'
import { KontoSeite } from './KontoSeite.tsx'

const gemeinschaftsseiten = {
  gemeinschaft: { beschriftung: 'Gemeinschaft', inhalt: GemeinschaftFormular },
  eigentuemer: { beschriftung: 'Eigentümer', inhalt: EigentuemerSeite },
  einheiten: { beschriftung: 'Einheiten', inhalt: EinheitenSeite },
  kostenarten: { beschriftung: 'Kostenarten', inhalt: KostenartenSeite },
  konto: { beschriftung: 'Konto', inhalt: KontoSeite },
  buchungen: { beschriftung: 'Buchungen', inhalt: BuchungenSeite },
  verteilung: { beschriftung: 'Verteilung', inhalt: VerteilungSeite },
  ruecklagen: { beschriftung: 'Rücklagen', inhalt: RuecklagenSeite },
  vorschuesse: { beschriftung: 'Vorschüsse', inhalt: VorschuesseSeite },
  wirtschaftsplan: { beschriftung: 'Wirtschaftsplan', inhalt: WirtschaftsplanSeite },
  jahresabrechnung: { beschriftung: 'Jahresabrechnung', inhalt: JahresabrechnungSeite },
} as const

const vermietungsseiten = {
  betriebskosten: { beschriftung: 'Betriebskosten', inhalt: BetriebskostenSeite },
} as const

type Seite = keyof typeof gemeinschaftsseiten | keyof typeof vermietungsseiten | 'mieterzeitraeume'
type Gemeinschaftsseite = keyof typeof gemeinschaftsseiten
type Vermietungsseite = keyof typeof vermietungsseiten
const bereichstrennerNach = new Set<Gemeinschaftsseite>([
  'einheiten',
  'verteilung',
  'vorschuesse',
  'jahresabrechnung',
])

export function Anwendung() {
  return (
    <JahreskontextAnbieter>
      <Anwendungsinhalt />
    </JahreskontextAnbieter>
  )
}

function Anwendungsinhalt() {
  const [seite, setSeite] = useState<Seite>('gemeinschaft')
  const [vermietungAktiv, setVermietungAktiv] = useState<boolean | null>(null)
  const [einstellungsfehler, setEinstellungsfehler] = useState('')
  const [einstellungSpeichert, setEinstellungSpeichert] = useState(false)
  const [einstellungenNeuLaden, setEinstellungenNeuLaden] = useState(0)
  const { jahr, jahre, waehleJahr, periodeAnlegen } = useJahreskontext()
  const [neuesJahr, setNeuesJahr] = useState(String(new Date().getFullYear()))
  const [jahresfehler, setJahresfehler] = useState('')

  useEffect(() => {
    let aktuell = true
    void sendeAnfrage<VermietungsbereichAntwort>('/api/einstellungen/vermietung')
      .then((antwort) => {
        if (!aktuell) return
        setVermietungAktiv(antwort.aktiviert)
        setEinstellungsfehler('')
      })
      .catch((fehler: unknown) => {
        if (!aktuell) return
        setEinstellungsfehler(
          fehler instanceof Error
            ? fehler.message
            : 'Die Einstellung des Vermietungsbereichs konnte nicht geladen werden.',
        )
      })
    return () => {
      aktuell = false
    }
  }, [einstellungenNeuLaden])

  async function vermietungsbereichSetzen(aktiviert: boolean): Promise<void> {
    if (einstellungSpeichert) return
    setEinstellungSpeichert(true)
    setEinstellungsfehler('')
    try {
      const antwort = await sendeAnfrage<VermietungsbereichAntwort>(
        '/api/einstellungen/vermietung',
        'PUT',
        { aktiviert },
      )
      setVermietungAktiv(antwort.aktiviert)
    } catch (fehler) {
      setEinstellungsfehler(
        fehler instanceof Error
          ? fehler.message
          : 'Die Einstellung des Vermietungsbereichs konnte nicht gespeichert werden.',
      )
    } finally {
      setEinstellungSpeichert(false)
    }
  }

  const Inhaltsseite =
    seite === 'mieterzeitraeume'
      ? null
      : seite === 'betriebskosten'
        ? vermietungsseiten[seite].inhalt
        : gemeinschaftsseiten[seite].inhalt

  return (
    <div className="geruest">
      <nav aria-label="Bereiche">
        <p className="wortmarke">
          Hausverwaltung
          <span>Stammdaten und Abrechnung</span>
        </p>
        <div className="bereichslinks">
          {(Object.keys(gemeinschaftsseiten) as Gemeinschaftsseite[]).map((kennung) => (
            <Fragment key={kennung}>
              <button
                type="button"
                aria-current={kennung === seite ? 'page' : undefined}
                onClick={() => setSeite(kennung)}
              >
                {gemeinschaftsseiten[kennung].beschriftung}
              </button>
              {bereichstrennerNach.has(kennung) && <hr />}
            </Fragment>
          ))}
          <button
            type="button"
            aria-current={seite === 'mieterzeitraeume' ? 'page' : undefined}
            onClick={() => setSeite('mieterzeitraeume')}
          >
            Mieter &amp; Zeiträume
          </button>
          {vermietungAktiv &&
            (Object.keys(vermietungsseiten) as Vermietungsseite[]).map((kennung) => (
              <button
                key={kennung}
                className="unterbereich"
                type="button"
                aria-current={kennung === seite ? 'page' : undefined}
                onClick={() => setSeite(kennung)}
              >
                {vermietungsseiten[kennung].beschriftung}
              </button>
            ))}
        </div>
        <div className="zentrales-jahr">
          <label htmlFor="zentrales-jahr">Wirtschaftsperiode</label>
          <select
            id="zentrales-jahr"
            value={jahr}
            onChange={(ereignis) => waehleJahr(ereignis.target.value)}
          >
            {jahre.length === 0 && <option value="">Keine Periode</option>}
            {jahre.map((periode) => <option key={periode} value={periode}>{periode}</option>)}
          </select>
          <details>
            <summary>Jahr anlegen</summary>
            <form onSubmit={(ereignis) => {
              ereignis.preventDefault()
              const jahrzahl = Number(neuesJahr)
              void periodeAnlegen(jahrzahl).then(() => setJahresfehler('')).catch((fehler: unknown) =>
                setJahresfehler(fehler instanceof Error ? fehler.message : 'Das Jahr konnte nicht angelegt werden.'),
              )
            }}>
              <label htmlFor="neues-jahr">Kalenderjahr</label>
              <input id="neues-jahr" type="number" min="1900" max="2999" step="1" required value={neuesJahr} onChange={(ereignis) => setNeuesJahr(ereignis.target.value)} />
              <button type="submit">Anlegen</button>
              {jahresfehler && <p role="status" className="abweichung">{jahresfehler}</p>}
            </form>
          </details>
        </div>
      </nav>
      <main>
        {seite === 'mieterzeitraeume' ? (
          <MietverhaeltnisseSeite
            aktiviert={vermietungAktiv}
            fehler={einstellungsfehler}
            speichert={einstellungSpeichert}
            aktivierungAendern={(aktiviert) => void vermietungsbereichSetzen(aktiviert)}
            erneutLaden={() => setEinstellungenNeuLaden((stand) => stand + 1)}
          />
        ) : (
          Inhaltsseite && <Inhaltsseite />
        )}
        {seite !== 'mieterzeitraeume' && einstellungsfehler !== '' && (
          <p role="status" className="abweichung">
            {einstellungsfehler}
          </p>
        )}
      </main>
    </div>
  )
}
