import { useState } from 'react'

import type {
  Jahreskontostand,
  JahreskontostandEingabe,
  JahreskontostandHerkunft,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro } from './anzeige.ts'
import { zweckwort } from './BankkontoFormular.tsx'
import { Zahlenfeld } from './Feld.tsx'

export function JahreskontostaendeFormular(eigenschaften: {
  jahr: number
  staende: readonly Jahreskontostand[] | null
  bearbeitbar: boolean
  gesperrt: boolean
  speichern: (bankkontoId: number, eingabe: JahreskontostandEingabe) => Promise<void>
}) {
  return (
    <section className="karte jahreskontostaende" aria-labelledby="jahreskontostaende-titel">
      <h2 id="jahreskontostaende-titel">Jahresbestände je Bankkonto</h2>
      <p>
        Endbestände werden laut Jahreskontoauszug erfasst. Der Anfangsbestand kann ebenfalls aus dem
        Auszug kommen oder als sichtbare Übernahme des Vorjahresendstands gespeichert werden. Die
        Vermögensübersicht darunter bleibt eine getrennte Berechnung aus Geldbewegungen; beim
        Abschluss werden die Jahresbestände in der Fassung eingefroren.
      </p>

      {eigenschaften.staende === null ? (
        <p role="status">
          Diese historische Fassung enthält noch keine unabhängig erfassten Jahresbestände.
        </p>
      ) : eigenschaften.staende.length === 0 ? (
        <p role="status">
          {eigenschaften.bearbeitbar
            ? 'Für dieses Jahr ist noch kein Bankkonto angelegt.'
            : 'Diese Fassung enthält keine Bankkonten.'}
        </p>
      ) : (
        eigenschaften.staende.map((stand) => (
          <JahreskontostandFormular
            key={[
              stand.bankkonto.id,
              stand.anfangsbestandCent,
              stand.anfangsbestandHerkunft,
              stand.endbestandCent,
              eigenschaften.jahr,
              eigenschaften.bearbeitbar,
            ].join('-')}
            jahr={eigenschaften.jahr}
            stand={stand}
            bearbeitbar={eigenschaften.bearbeitbar}
            gesperrt={eigenschaften.gesperrt}
            speichern={eigenschaften.speichern}
          />
        ))
      )}
    </section>
  )
}

function JahreskontostandFormular(eigenschaften: {
  jahr: number
  stand: Jahreskontostand
  bearbeitbar: boolean
  gesperrt: boolean
  speichern: (bankkontoId: number, eingabe: JahreskontostandEingabe) => Promise<void>
}) {
  const { stand } = eigenschaften
  const [anfang, setAnfang] = useState(stand.anfangsbestandCent)
  const [herkunft, setHerkunft] = useState<JahreskontostandHerkunft | null>(
    stand.anfangsbestandHerkunft,
  )
  const [ende, setEnde] = useState(stand.endbestandCent)
  const [anfangGueltig, setAnfangGueltig] = useState(true)
  const [endeGueltig, setEndeGueltig] = useState(true)
  const [anfangFeldVersion, setAnfangFeldVersion] = useState(0)
  const vorjahr = eigenschaften.jahr - 1
  const vorschlag = stand.vorgeschlagenerAnfangsbestandCent
  const abweichung = anfang === null || vorschlag === null ? null : anfang - vorschlag
  const bearbeitbar = eigenschaften.bearbeitbar && !eigenschaften.gesperrt

  if (!eigenschaften.bearbeitbar) {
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
              <dd className="nebenbei">{herkunftswort(stand.anfangsbestandHerkunft, vorjahr)}</dd>
            )}
          </div>
          <div>
            <dt>Endbestand</dt>
            <dd>{betragOderFehlt(stand.endbestandCent)}</dd>
            {stand.endbestandHerkunft !== null && (
              <dd className="nebenbei">laut Kontoauszug</dd>
            )}
          </div>
        </dl>
        {stand.vorgeschlagenerAnfangsbestandCent !== null && (
          <p className="jahreskontostand-hinweis">
            Vorjahresendstand {vorjahr}: {alsEuro(stand.vorgeschlagenerAnfangsbestandCent)}
            {abweichung !== null && abweichung !== 0
              ? ' — Abweichung: ' + vorzeichen(abweichung)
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

  return (
    <form
      className="jahreskontostand"
      onSubmit={(ereignis) => {
        ereignis.preventDefault()
        if (!anfangGueltig || !endeGueltig) return
        void eigenschaften.speichern(stand.bankkonto.id, {
          anfangsbestandCent: anfang,
          anfangsbestandHerkunft: anfang === null ? null : herkunft,
          endbestandCent: ende,
        })
      }}
    >
      <p className="jahreskontostand-kopf">
        {stand.bankkonto.bezeichnung}
        <span>{zweckwort(stand.bankkonto.zweck)}</span>
      </p>
      <fieldset className="blank jahreskontostand-felder" disabled={!bearbeitbar}>
        <div>
          <Zahlenfeld
            key={'anfang-' + anfangFeldVersion}
            beschriftung="Anfangsbestand (€)"
            wert={anfang}
            aendern={(wert) => {
              setAnfang(wert)
              setHerkunft(wert === null ? null : 'kontoauszug')
            }}
            nachkommastellen={2}
            breite="kurz"
            optional
            darfNegativ
            gueltigkeitAendern={setAnfangGueltig}
          />
          {stand.vorgeschlagenerAnfangsbestandCent !== null && (
            <p className="jahreskontostand-hinweis">
              Vorjahresendstand {vorjahr}: {alsEuro(stand.vorgeschlagenerAnfangsbestandCent)}
              <button
                type="button"
                className="leise"
                onClick={() => {
                  setAnfang(stand.vorgeschlagenerAnfangsbestandCent)
                  setHerkunft('vorjahresendstand')
                  setAnfangGueltig(true)
                  setAnfangFeldVersion((vorher) => vorher + 1)
                }}
              >
                {herkunft === 'vorjahresendstand' ? 'Übernahme erneut einsetzen' : 'Übernehmen'}
              </button>
            </p>
          )}
          {herkunft === 'vorjahresendstand' && (
            <p className="jahreskontostand-hinweis">
              Dieser Wert wird als Übernahme aus dem Vorjahresendstand gespeichert.
            </p>
          )}
          {herkunft === 'kontoauszug' && anfang !== null && (
            <p className="jahreskontostand-hinweis">laut Kontoauszug</p>
          )}
          {abweichung !== null && abweichung !== 0 && (
            <p className="jahreskontostand-hinweis" role="status">
              Abweichung zum Vorjahresendstand: {vorzeichen(abweichung)}
            </p>
          )}
        </div>
        <div>
          <Zahlenfeld
            beschriftung="Endbestand laut Kontoauszug (€)"
            wert={ende}
            aendern={setEnde}
            nachkommastellen={2}
            breite="kurz"
            optional
            darfNegativ
            gueltigkeitAendern={setEndeGueltig}
          />
          {ende !== null && <p className="jahreskontostand-hinweis">laut Kontoauszug</p>}
        </div>
      </fieldset>
      <div className="knopfreihe">
        <button type="submit" disabled={!bearbeitbar || !anfangGueltig || !endeGueltig}>
          {eigenschaften.gesperrt ? 'Speichert …' : 'Bestände speichern'}
        </button>
      </div>
    </form>
  )
}

function betragOderFehlt(betrag: number | null): string {
  return betrag === null ? 'Noch nicht erfasst' : alsEuro(betrag)
}

function herkunftswort(herkunft: JahreskontostandHerkunft, vorjahr: number): string {
  return herkunft === 'vorjahresendstand'
    ? 'Übernommen aus dem Vorjahresendstand ' + vorjahr
    : 'laut Kontoauszug'
}

function vorzeichen(betrag: number): string {
  return betrag > 0 ? '+' + alsEuro(betrag) : alsEuro(betrag)
}
