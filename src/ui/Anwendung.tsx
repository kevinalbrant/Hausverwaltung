import { useState } from 'react'

import { BetriebskostenSeite } from './BetriebskostenSeite.tsx'
import { BuchungenSeite } from './BuchungenSeite.tsx'
import { EinheitenSeite } from './EinheitenSeite.tsx'
import { GemeinschaftFormular } from './GemeinschaftFormular.tsx'
import { HeizkostenSeite } from './HeizkostenSeite.tsx'
import { JahresabrechnungSeite } from './JahresabrechnungSeite.tsx'
import { KostenartenSeite } from './KostenartenSeite.tsx'
import { MietverhaeltnisseSeite } from './MietverhaeltnisseSeite.tsx'
import { VerteilungSeite } from './VerteilungSeite.tsx'
import { VorschuesseSeite } from './VorschuesseSeite.tsx'
import { WirtschaftsplanSeite } from './WirtschaftsplanSeite.tsx'

const seiten = {
  gemeinschaft: { beschriftung: 'Gemeinschaft', inhalt: GemeinschaftFormular },
  einheiten: { beschriftung: 'Einheiten', inhalt: EinheitenSeite },
  kostenarten: { beschriftung: 'Kostenarten', inhalt: KostenartenSeite },
  buchungen: { beschriftung: 'Rechnungen', inhalt: BuchungenSeite },
  verteilung: { beschriftung: 'Verteilung', inhalt: VerteilungSeite },
  wirtschaftsplan: { beschriftung: 'Wirtschaftsplan', inhalt: WirtschaftsplanSeite },
  vorschuesse: { beschriftung: 'Vorschüsse', inhalt: VorschuesseSeite },
  jahresabrechnung: { beschriftung: 'Jahresabrechnung', inhalt: JahresabrechnungSeite },
  // Ab hier der Kontext Vermietung: dieselbe Oberfläche, aber die Abrechnung
  // eines vermietenden Eigentümers gegenüber seinem Mieter (ADR-0002).
  mietverhaeltnisse: { beschriftung: 'Mietverhältnisse', inhalt: MietverhaeltnisseSeite },
  heizkosten: { beschriftung: 'Heizkosten', inhalt: HeizkostenSeite },
  betriebskosten: { beschriftung: 'Betriebskosten', inhalt: BetriebskostenSeite },
} as const

type Seite = keyof typeof seiten

export function Anwendung() {
  const [seite, setSeite] = useState<Seite>('gemeinschaft')
  const Inhalt = seiten[seite].inhalt

  return (
    <div className="geruest">
      <nav aria-label="Bereiche">
        <p className="wortmarke">
          Hausverwaltung
          <span>Stammdaten und Abrechnung</span>
        </p>
        {(Object.keys(seiten) as Seite[]).map((kennung) => (
          <button
            key={kennung}
            type="button"
            aria-current={kennung === seite ? 'page' : undefined}
            onClick={() => setSeite(kennung)}
          >
            {seiten[kennung].beschriftung}
          </button>
        ))}
      </nav>
      <main>
        <Inhalt />
      </main>
    </div>
  )
}
