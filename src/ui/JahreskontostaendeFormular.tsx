import { useState } from 'react'

import type {
  Jahreskontostand,
  JahreskontostandEingabe,
  JahreskontostandSpeicherung,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, jahreskontostandAbweichung, jahreskontostandHerkunftwort } from './anzeige.ts'
import { zweckwort } from './BankkontoFormular.tsx'
import { Zahlenfeld } from './Feld.tsx'

type KontostandFelder = JahreskontostandEingabe & {
  readonly anfangGueltig: boolean
  readonly endeGueltig: boolean
  readonly anfangFeldVersion: number
}

export function JahreskontostaendeFormular(eigenschaften: {
  jahr: number
  staende: readonly Jahreskontostand[] | null
  bearbeitbar: boolean
  gesperrt: boolean
  speichern: (eingaben: readonly JahreskontostandSpeicherung[]) => Promise<void>
}) {
  const [eingaben, setEingaben] = useState<Record<number, KontostandFelder>>(() =>
    Object.fromEntries(
      (eigenschaften.staende ?? []).map((stand) => [
        stand.bankkonto.id,
        {
          anfangsbestandCent: stand.anfangsbestandCent,
          anfangsbestandHerkunft: stand.anfangsbestandHerkunft,
          endbestandCent: stand.endbestandCent,
          anfangGueltig: true,
          endeGueltig: true,
          anfangFeldVersion: 0,
        },
      ]),
    ),
  )

  function aendere(bankkontoId: number, aenderung: Partial<KontostandFelder>): void {
    setEingaben((vorher) => ({
      ...vorher,
      [bankkontoId]: { ...vorher[bankkontoId]!, ...aenderung },
    }))
  }

  const { staende } = eigenschaften

  return (
    <section className="karte jahreskontostaende" aria-labelledby="jahreskontostaende-titel">
      <h2 id="jahreskontostaende-titel">Jahresbestände je Bankkonto</h2>
      <p>
        Endbestände werden laut Jahreskontoauszug erfasst. Der Anfangsbestand kann ebenfalls aus dem
        Auszug kommen oder als sichtbare Übernahme des Vorjahresendstands gespeichert werden. Die
        Jahresbewegung wird unabhängig daraus berechnet. Ohne Anfangsbestand bleibt der berechnete
        Endbestand offen; der Kontoauszugswert dient dem Abgleich und wird nicht überschrieben.
      </p>

      {staende === null ? (
        <p role="status">
          Diese historische Fassung enthält noch keine unabhängig erfassten Jahresbestände.
        </p>
      ) : staende.length === 0 ? (
        <p role="status">
          {eigenschaften.bearbeitbar
            ? 'Für dieses Jahr ist noch kein Bankkonto angelegt.'
            : 'Diese Fassung enthält keine Bankkonten.'}
        </p>
      ) : eigenschaften.bearbeitbar ? (
        <form
          className="jahreskontostaende-form"
          onSubmit={(ereignis) => {
            ereignis.preventDefault()
            const gueltig = staende.every((stand) => {
              const felder = eingaben[stand.bankkonto.id]!
              return felder.anfangGueltig && felder.endeGueltig
            })
            if (!gueltig) return

            void eigenschaften.speichern(
              staende.map((stand) => ({
                bankkontoId: stand.bankkonto.id,
                anfangsbestandCent: eingaben[stand.bankkonto.id]!.anfangsbestandCent,
                anfangsbestandHerkunft:
                  eingaben[stand.bankkonto.id]!.anfangsbestandCent === null
                    ? null
                    : eingaben[stand.bankkonto.id]!.anfangsbestandHerkunft,
                endbestandCent: eingaben[stand.bankkonto.id]!.endbestandCent,
              })),
            )
          }}
        >
          {staende.map((stand) => (
            <JahreskontostandZeile
              key={stand.bankkonto.id}
              jahr={eigenschaften.jahr}
              stand={stand}
              felder={eingaben[stand.bankkonto.id]!}
              gesperrt={eigenschaften.gesperrt}
              aendern={(aenderung) => aendere(stand.bankkonto.id, aenderung)}
            />
          ))}
          <div className="knopfreihe">
            <button
              type="submit"
              className="haupt"
              disabled={
                eigenschaften.gesperrt ||
                !staende.every((stand) => {
                  const felder = eingaben[stand.bankkonto.id]!
                  return felder.anfangGueltig && felder.endeGueltig
                })
              }
            >
              {eigenschaften.gesperrt ? 'Speichert …' : 'Bestände speichern'}
            </button>
          </div>
        </form>
      ) : (
        staende.map((stand) => (
          <JahreskontostandAnzeige key={stand.bankkonto.id} jahr={eigenschaften.jahr} stand={stand} />
        ))
      )}
    </section>
  )
}

function JahreskontostandZeile(eigenschaften: {
  jahr: number
  stand: Jahreskontostand
  felder: KontostandFelder
  gesperrt: boolean
  aendern: (aenderung: Partial<KontostandFelder>) => void
}) {
  const { stand, felder } = eigenschaften
  const vorjahr = eigenschaften.jahr - 1
  const vorgeschlagen = stand.vorgeschlagenerAnfangsbestandCent
  const abweichung =
    felder.anfangsbestandCent === null || vorgeschlagen === null
      ? null
      : felder.anfangsbestandCent - vorgeschlagen

  return (
    <div className="jahreskontostand">
      <p className="jahreskontostand-kopf">
        {stand.bankkonto.bezeichnung}
        <span>{zweckwort(stand.bankkonto.zweck)}</span>
      </p>
      <fieldset className="blank jahreskontostand-felder" disabled={eigenschaften.gesperrt}>
        <div>
          <Zahlenfeld
            key={'anfang-' + felder.anfangFeldVersion}
            beschriftung="Anfangsbestand (€)"
            wert={felder.anfangsbestandCent}
            aendern={(wert) =>
              eigenschaften.aendern({
                anfangsbestandCent: wert,
                anfangsbestandHerkunft: wert === null ? null : 'kontoauszug',
              })
            }
            nachkommastellen={2}
            breite="kurz"
            optional
            darfNegativ
            gueltigkeitAendern={(gueltig) => eigenschaften.aendern({ anfangGueltig: gueltig })}
          />
          {vorgeschlagen !== null && (
            <p className="jahreskontostand-hinweis">
              Vorjahresendstand {vorjahr}: {alsEuro(vorgeschlagen)}
              <button
                type="button"
                className="leise"
                onClick={() => {
                  eigenschaften.aendern({
                    anfangsbestandCent: vorgeschlagen,
                    anfangsbestandHerkunft: 'vorjahresendstand',
                    anfangGueltig: true,
                    anfangFeldVersion: felder.anfangFeldVersion + 1,
                  })
                }}
              >
                {felder.anfangsbestandHerkunft === 'vorjahresendstand'
                  ? 'Übernahme erneut einsetzen'
                  : 'Übernehmen'}
              </button>
            </p>
          )}
          {felder.anfangsbestandHerkunft === 'vorjahresendstand' && (
            <p className="jahreskontostand-hinweis">
              Dieser Wert wird als Übernahme aus dem Vorjahresendstand gespeichert.
            </p>
          )}
          {felder.anfangsbestandHerkunft === 'kontoauszug' &&
            felder.anfangsbestandCent !== null && (
              <p className="jahreskontostand-hinweis">laut Kontoauszug</p>
            )}
          {abweichung !== null && abweichung !== 0 && (
            <p className="jahreskontostand-hinweis" role="status">
              {jahreskontostandAbweichung(abweichung)}
            </p>
          )}
        </div>
        <div>
          <Zahlenfeld
            beschriftung="Endbestand laut Kontoauszug (€)"
            wert={felder.endbestandCent}
            aendern={(wert) => eigenschaften.aendern({ endbestandCent: wert })}
            nachkommastellen={2}
            breite="kurz"
            optional
            darfNegativ
            gueltigkeitAendern={(gueltig) => eigenschaften.aendern({ endeGueltig: gueltig })}
          />
        </div>
      </fieldset>
    </div>
  )
}

function JahreskontostandAnzeige(eigenschaften: {
  jahr: number
  stand: Jahreskontostand
}) {
  const { stand } = eigenschaften
  const vorjahr = eigenschaften.jahr - 1
  const abweichung =
    stand.anfangsbestandCent === null || stand.vorgeschlagenerAnfangsbestandCent === null
      ? null
      : stand.anfangsbestandCent - stand.vorgeschlagenerAnfangsbestandCent

  return (
    <div className="jahreskontostand">
      <p className="jahreskontostand-kopf">
        {stand.bankkonto.bezeichnung}
        <span>{zweckwort(stand.bankkonto.zweck)}</span>
      </p>
      <dl className="jahreskontostand-werte">
        <div>
          <dt>Anfangsbestand</dt>
          <dd>{betragOderFehlt(stand.anfangsbestandCent)}</dd>
          {stand.anfangsbestandHerkunft !== null && (
            <dd className="nebenbei">
              {jahreskontostandHerkunftwort(stand.anfangsbestandHerkunft, vorjahr)}
            </dd>
          )}
        </div>
        <div>
          <dt>Jahresbewegung</dt>
          <dd>{alsEuro(stand.bewegungenCent)}</dd>
        </div>
        <div>
          <dt>Berechneter Endbestand</dt>
          <dd>{stand.berechneterEndbestandCent === null ? 'Anfangsbestand fehlt' : alsEuro(stand.berechneterEndbestandCent)}</dd>
        </div>
        <div>
          <dt>Endbestand laut Kontoauszug</dt>
          <dd>{betragOderFehlt(stand.endbestandCent)}</dd>
        </div>
      </dl>
      {stand.vorgeschlagenerAnfangsbestandCent !== null && (
        <p className="jahreskontostand-hinweis">
          Vorjahresendstand {vorjahr}: {alsEuro(stand.vorgeschlagenerAnfangsbestandCent)}
          {abweichung !== null && abweichung !== 0
            ? ' — ' + jahreskontostandAbweichung(abweichung)
            : ''}
          {stand.anfangsbestandCent === null ? ' — noch nicht übernommen' : ''}
        </p>
      )}
      {stand.anfangsbestandCent === null && stand.endbestandCent === null && (
        <p className="jahreskontostand-hinweis">Noch keine Jahresbestände erfasst.</p>
      )}
    </div>
  )
}

function betragOderFehlt(betrag: number | null): string {
  return betrag === null ? 'Noch nicht erfasst' : alsEuro(betrag)
}

