import { useState } from 'react'

import type { ExterneBetragsposition } from '../vermietung/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/** Übernimmt die fertigen Eurobeträge der Quelle für alle Nutzungen der Einheit. */
export function ExterneBetragsFormular(eigenschaften: {
  position: ExterneBetragsposition
  speichern: (quelle: string, betraege: ReadonlyMap<string, number | null>) => Promise<void>
  entfernen: () => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [quelle, setQuelle] = useState(eigenschaften.position.quelle ?? '')
  const [betraege, setBetraege] = useState(
    () => new Map(eigenschaften.position.nutzungen.map((nutzung) => [schluessel(nutzung.ziel), nutzung.betragCent])),
  )

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          void eigenschaften.speichern(quelle, betraege)
        }}
      >
        <fieldset className="blank">
          <p>
            {eigenschaften.position.bezeichnung} — {eigenschaften.position.einheit.bezeichnung}, {eigenschaften.position.jahr}.
            {' '}Einheitsbetrag: {alsEuro(eigenschaften.position.einheitsbetragCent)}.
          </p>
          <Feld
            beschriftung="Quelle oder externe Abrechnung"
            wert={quelle}
            aendern={setQuelle}
            platzhalter="z. B. Abrechnung des Messdienstes 2026"
          />
          <p className="nebenbei">
            Betrag wie auf der externen Abrechnung eingeben: Kosten positiv, Gutschriften negativ.
            Die Summe aller Nutzungen einschließlich der Eigentümernutzung muss{' '}
            {alsEuro(-eigenschaften.position.einheitsbetragCent)} ergeben. Es wird nichts geschätzt
            oder proportional verändert.
          </p>
          {eigenschaften.position.widerspruechlicheBetraege.length > 0 && (
            <div className="abweichung" role="status">
              Die folgenden gespeicherten Zuordnungen passen nicht mehr zu den aktuellen Nutzungen.
              Beim Speichern werden die unten sichtbaren aktuellen Nutzungen zur neuen Zuordnung.
              <ul>
                {eigenschaften.position.widerspruechlicheBetraege.map((betrag, stelle) => (
                  <li key={`${schluessel(betrag.ziel)}-${stelle}`}>
                    {schluessel(betrag.ziel)} · Einheit {betrag.zugeordnetZuEinheitId} ·{' '}
                    {betrag.betragCent === null ? 'Betrag fehlt' : alsEuro(betrag.betragCent)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {eigenschaften.position.nutzungen.map((nutzung) => {
            const key = schluessel(nutzung.ziel)
            const nutzer = nutzung.mieter?.name ?? 'Eigentümernutzung'
            return (
              <div key={key} className="formularzeile">
                <p>
                  <strong>{nutzer}</strong>
                  <span className="nebenbei">
                    {' '}{alsTag(nutzung.von)} bis {alsTag(nutzung.bis)} · {nutzung.tage} Tage
                    {nutzung.unterbrochen ? ' · mehrere Eigentümerzeiträume' : ''}
                  </span>
                </p>
                <Zahlenfeld
                  beschriftung={`${nutzer} — externer Eurobetrag`}
                  wert={betraege.get(key) ?? null}
                  aendern={(betragCent) => setBetraege(new Map(betraege).set(key, betragCent))}
                  nachkommastellen={2}
                  optional
                  darfNegativ
                  breite="mittel"
                />
              </div>
            )
          })}
        </fieldset>

        <div className="knopfreihe abschluss">
          <button type="submit" className="haupt" disabled={eigenschaften.gesperrt}>
            {eigenschaften.gesperrt ? 'Speichert …' : 'Übernehmen'}
          </button>
          {eigenschaften.position.status !== 'nicht-erfasst' && (
            <button type="button" onClick={() => void eigenschaften.entfernen()} disabled={eigenschaften.gesperrt}>
              Zuordnung entfernen
            </button>
          )}
          <button type="button" onClick={eigenschaften.abbrechen} disabled={eigenschaften.gesperrt}>
            Abbrechen
          </button>
        </div>
      </form>
      {eigenschaften.gesperrt && <Ladezeichen />}
    </div>
  )
}

function schluessel(ziel: ExterneBetragsposition['nutzungen'][number]['ziel']): string {
  return ziel.art === 'mietverhaeltnis'
    ? `mietverhaeltnis/${ziel.mietverhaeltnisId}`
    : `einheit/${ziel.einheitId}`
}
