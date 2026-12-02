import { useEffect, useState } from 'react'

import { BetriebskostenSeite } from './BetriebskostenSeite.tsx'
import { BuchungenSeite } from './BuchungenSeite.tsx'
import { EinheitenSeite } from './EinheitenSeite.tsx'
import { GemeinschaftFormular } from './GemeinschaftFormular.tsx'
import { HeizkostenSeite } from './HeizkostenSeite.tsx'
import { JahresabrechnungSeite } from './JahresabrechnungSeite.tsx'
import { KostenartenSeite } from './KostenartenSeite.tsx'
import { MietverhaeltnisseSeite } from './MietverhaeltnisseSeite.tsx'
import { sendeAnfrage, type VermietungsbereichAntwort } from './api.ts'
import { VerteilungSeite } from './VerteilungSeite.tsx'
import { VorschuesseSeite } from './VorschuesseSeite.tsx'
import { WirtschaftsplanSeite } from './WirtschaftsplanSeite.tsx'

const gemeinschaftsseiten = {
  gemeinschaft: { beschriftung: 'Gemeinschaft', inhalt: GemeinschaftFormular },
  einheiten: { beschriftung: 'Einheiten', inhalt: EinheitenSeite },
  kostenarten: { beschriftung: 'Kostenarten', inhalt: KostenartenSeite },
  buchungen: { beschriftung: 'Rechnungen', inhalt: BuchungenSeite },
  verteilung: { beschriftung: 'Verteilung', inhalt: VerteilungSeite },
  wirtschaftsplan: { beschriftung: 'Wirtschaftsplan', inhalt: WirtschaftsplanSeite },
  vorschuesse: { beschriftung: 'Vorschüsse', inhalt: VorschuesseSeite },
  jahresabrechnung: { beschriftung: 'Jahresabrechnung', inhalt: JahresabrechnungSeite },
} as const

const vermietungsseiten = {
  heizkosten: { beschriftung: 'Heizkosten', inhalt: HeizkostenSeite },
  betriebskosten: { beschriftung: 'Betriebskosten', inhalt: BetriebskostenSeite },
} as const

type Seite = keyof typeof gemeinschaftsseiten | keyof typeof vermietungsseiten | 'mieterzeitraeume'
type Gemeinschaftsseite = keyof typeof gemeinschaftsseiten
type Vermietungsseite = keyof typeof vermietungsseiten

export function Anwendung() {
  const [seite, setSeite] = useState<Seite>('gemeinschaft')
  const [vermietungAktiv, setVermietungAktiv] = useState<boolean | null>(null)
  const [einstellungsfehler, setEinstellungsfehler] = useState('')
  const [einstellungSpeichert, setEinstellungSpeichert] = useState(false)
  const [einstellungenNeuLaden, setEinstellungenNeuLaden] = useState(0)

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
      : seite === 'heizkosten' || seite === 'betriebskosten'
        ? vermietungsseiten[seite].inhalt
        : gemeinschaftsseiten[seite].inhalt

  return (
    <div className="geruest">
      <nav aria-label="Bereiche">
        <p className="wortmarke">
          Hausverwaltung
          <span>Stammdaten und Abrechnung</span>
        </p>
        {(Object.keys(gemeinschaftsseiten) as Gemeinschaftsseite[]).map((kennung) => (
          <button
            key={kennung}
            type="button"
            aria-current={kennung === seite ? 'page' : undefined}
            onClick={() => setSeite(kennung)}
          >
            {gemeinschaftsseiten[kennung].beschriftung}
          </button>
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
