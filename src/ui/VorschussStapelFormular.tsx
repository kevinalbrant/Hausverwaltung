import { useState } from 'react'

import type {
  Bankkonto,
  Eigentuemer,
  Vorschuss,
  VorschussStapelEingabe,
  Vorschusszeile,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag } from './anzeige.ts'
import { Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'
import { monatsnamen, monatsname } from './monate.ts'

/** Die Vorschau und Bestätigung tatsächlicher Monatszahlungen. */
export function VorschussStapelFormular(eigenschaften: {
  jahr: number
  zeilen: readonly Vorschusszeile[]
  eigentuemer: readonly Eigentuemer[]
  bankkonten: readonly Bankkonto[]
  speichern: (eingabe: VorschussStapelEingabe) => Promise<boolean>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const [eigentuemerId, setEigentuemerId] = useState(eigenschaften.eigentuemer[0]?.id ?? 0)
  const [bankkontoId, setBankkontoId] = useState(eigenschaften.bankkonten[0]?.id ?? 0)
  const [monatsbetragCent, setMonatsbetragCent] = useState<number | null>(null)
  const [betraegeCent, setBetraegeCent] = useState<(number | null)[]>(Array(12).fill(null))
  const [ausgewaehlt, setAusgewaehlt] = useState<boolean[]>(Array(12).fill(true))
  const [bestaetigt, setBestaetigt] = useState(false)
  const [vorlageVersion, setVorlageVersion] = useState(0)

  const eigentuemerzeile = eigenschaften.zeilen.find(
    (zeile) => zeile.eigentuemer.id === eigentuemerId,
  )
  const vorhandeneZahlungen = eigentuemerzeile?.vorschuesse ?? []
  const kontoname = new Map(
    eigenschaften.bankkonten.map((konto) => [konto.id, konto.bezeichnung]),
  )
  const vorhandeneMonate = new Map<number, Vorschuss[]>()
  for (const vorschuss of vorhandeneZahlungen) {
    if (vorschuss.zuordnungsmonat === null) continue
    const monatlicheZahlungen = vorhandeneMonate.get(vorschuss.zuordnungsmonat) ?? []
    monatlicheZahlungen.push(vorschuss)
    vorhandeneMonate.set(vorschuss.zuordnungsmonat, monatlicheZahlungen)
  }
  const ausgewählteZahlungen = monatsnamen.flatMap((monat, index) => {
    const nummer = index + 1
    if (!ausgewaehlt[index] || vorhandeneMonate.has(nummer)) return []
    return [{ zuordnungsmonat: nummer, betragCent: betraegeCent[index] ?? null }]
  })
  const summeCent = ausgewählteZahlungen.reduce(
    (summe, zahlung) => summe + (zahlung.betragCent ?? 0),
    0,
  )
  const unvollstaendigeAuswahl = ausgewählteZahlungen.some(
    (zahlung) => zahlung.betragCent === null || zahlung.betragCent <= 0,
  )
  const ohneMonatszuordnung = vorhandeneZahlungen.filter(
    (vorschuss) => vorschuss.zuordnungsmonat === null,
  )
  const vollstaendig =
    ausgewählteZahlungen.length > 0 &&
    !unvollstaendigeAuswahl &&
    ohneMonatszuordnung.length === 0 &&
    eigenschaften.eigentuemer.length > 0 &&
    eigenschaften.bankkonten.length > 0 &&
    bestaetigt

  function uebernehmeMonatsbetrag(): void {
    if (monatsbetragCent === null || monatsbetragCent <= 0) return
    setBetraegeCent((aktuell) =>
      aktuell.map((betrag, index) =>
        vorhandeneMonate.has(index + 1) ? betrag : monatsbetragCent,
      ),
    )
    setVorlageVersion((version) => version + 1)
    setBestaetigt(false)
  }

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (!vollstaendig) return
          const eingabe = {
            bestaetigt: true,
            zuordnungsjahr: eigenschaften.jahr,
            eigentuemerId,
            bankkontoId,
            zahlungen: ausgewählteZahlungen.map((zahlung) => ({
              zuordnungsmonat: zahlung.zuordnungsmonat,
              betragCent: zahlung.betragCent!,
            })),
          }
          const abfrageschluessel = `vorschuss-stapel:${JSON.stringify(eingabe)}`
          const idempotenzschluessel =
            localStorage.getItem(abfrageschluessel) ?? crypto.randomUUID()
          localStorage.setItem(abfrageschluessel, idempotenzschluessel)
          void eigenschaften
            .speichern({ ...eingabe, idempotenzschluessel })
            .then((erfolgreich) => {
              if (erfolgreich) localStorage.removeItem(abfrageschluessel)
            })
        }}
      >
        <fieldset className="blank">
          <label>
            Eigentümer
            <select
              value={eigentuemerId}
              disabled={eigenschaften.gesperrt}
              onChange={(ereignis) => {
                setEigentuemerId(Number(ereignis.target.value))
                setBetraegeCent(Array(12).fill(null))
                setAusgewaehlt(Array(12).fill(true))
                setVorlageVersion((version) => version + 1)
                setBestaetigt(false)
              }}
            >
              {eigenschaften.eigentuemer.map((eintrag) => (
                <option key={eintrag.id} value={eintrag.id}>
                  {eintrag.name}
                </option>
              ))}
            </select>
          </label>

          <p className="nebenbei">Zuordnungsjahr {eigenschaften.jahr}</p>

          <label>
            Bankkonto
            <select
              value={bankkontoId}
              disabled={eigenschaften.gesperrt}
              onChange={(ereignis) => {
                setBankkontoId(Number(ereignis.target.value))
                setBestaetigt(false)
              }}
            >
              {eigenschaften.bankkonten.map((konto) => (
                <option key={konto.id} value={konto.id}>
                  {konto.bezeichnung}
                </option>
              ))}
            </select>
          </label>

          <div className="monatsbetrag-vorlage">
            <Zahlenfeld
              beschriftung="Monatsbetrag in €"
              wert={monatsbetragCent}
              aendern={setMonatsbetragCent}
              nachkommastellen={2}
              optional
              deaktiviert={eigenschaften.gesperrt}
              meldungFalls={(betrag) =>
                betrag <= 0 ? 'Der Monatsbetrag muss größer als 0 sein.' : null
              }
            />
            <button
              type="button"
              className="leise"
              disabled={monatsbetragCent === null || monatsbetragCent <= 0 || eigenschaften.gesperrt}
              onClick={uebernehmeMonatsbetrag}
            >
              Auf alle freien Monate anwenden
            </button>
          </div>

          <p className="nebenbei">
            Die Vorschau erzeugt noch keine Sollstellung. Es werden nur ausgewählte Zahlungen
            übernommen, deren tatsächlichen Eingang Sie bestätigen. Ein tatsächlicher Zahlungstag
            bleibt leer und wird nicht aus dem Monat abgeleitet.
          </p>

          {ohneMonatszuordnung.length > 0 && (
            <p role="status" className="abweichung">
              {ohneMonatszuordnung.length} vorhandene Zahlung
              {ohneMonatszuordnung.length === 1 ? '' : 'en'} sind noch keinem Monat zugeordnet und
              können deshalb nicht sicher auf Doppelungen geprüft werden. Ordnen Sie diese Einträge
              zuerst über „Ändern" in der Jahresübersicht einem Monat zu.
            </p>
          )}
        </fieldset>

        <div className="karte monatsvorschau">
          <table>
            <thead>
              <tr>
                <th scope="col">Übernehmen</th>
                <th scope="col">Monat</th>
                <th scope="col" className="zahl">
                  Betrag
                </th>
                <th scope="col">Vorhanden</th>
              </tr>
            </thead>
            <tbody>
              {monatsnamen.map((monat, index) => {
                const nummer = index + 1
                const vorhanden = vorhandeneMonate.get(nummer)
                const vorhandeneSumme =
                  vorhanden?.reduce((summe, vorschuss) => summe + vorschuss.betragCent, 0) ?? null
                return (
                  <tr key={monat}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`${monat} übernehmen`}
                        checked={ausgewaehlt[index] === true && vorhanden === undefined}
                        disabled={vorhanden !== undefined || eigenschaften.gesperrt}
                        onChange={(ereignis) => {
                          setAusgewaehlt((aktuell) =>
                            aktuell.map((wert, position) =>
                              position === index ? ereignis.target.checked : wert,
                            ),
                          )
                          setBestaetigt(false)
                        }}
                      />
                    </td>
                    <th scope="row">{monat}</th>
                    <td className="zahl">
                      <Zahlenfeld
                        key={`${eigentuemerId}-${nummer}-${vorlageVersion}-${vorhanden?.map(({ id }) => id).join('-') ?? ''}`}
                        beschriftung={`Betrag ${monat} in €`}
                        beschriftungVersteckt
                        wert={vorhandeneSumme ?? betraegeCent[index] ?? null}
                        aendern={(betrag) => {
                          setBetraegeCent((aktuell) =>
                            aktuell.map((wert, position) =>
                              position === index ? betrag : wert,
                            ),
                          )
                          setBestaetigt(false)
                        }}
                        nachkommastellen={2}
                        optional
                        deaktiviert={vorhanden !== undefined || eigenschaften.gesperrt}
                        meldungFalls={(betrag) =>
                          betrag <= 0 ? 'Der Betrag muss größer als 0 sein.' : null
                        }
                      />
                    </td>
                    <td>
                      {vorhanden === undefined
                        ? '—'
                        : `${vorhanden.length} erfasst: ${alsEuro(vorhandeneSumme ?? 0)}`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Ausgewählte Monate: {ausgewählteZahlungen.length}</td>
                <td className="zahl">Jahressumme: {alsEuro(summeCent)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        {vorhandeneZahlungen.length > 0 && (
          <div className="karte">
            <table>
              <caption>Bereits erfasste Zahlungen von {eigentuemerzeile?.eigentuemer.name}</caption>
              <thead>
                <tr>
                  <th scope="col">Monat</th>
                  <th scope="col">Zahlungstag</th>
                  <th scope="col">Bankkonto</th>
                  <th scope="col" className="zahl">
                    Betrag
                  </th>
                </tr>
              </thead>
              <tbody>
                {vorhandeneZahlungen.map((zahlung) => (
                  <tr key={zahlung.id}>
                    <td>{monatsname(zahlung.zuordnungsmonat)}</td>
                    <td>{zahlung.datum === null ? '—' : alsTag(zahlung.datum)}</td>
                    <td>{kontoname.get(zahlung.bankkontoId) ?? '—'}</td>
                    <td className="zahl">{alsEuro(zahlung.betragCent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <label className="monatsbestaetigung">
          <input
            type="checkbox"
            checked={bestaetigt}
            disabled={eigenschaften.gesperrt}
            onChange={(ereignis) => setBestaetigt(ereignis.target.checked)}
          />
          Ich bestätige, dass jede ausgewählte Zahlung tatsächlich eingegangen ist und dem
          angezeigten Monat und Jahr zugeordnet werden soll.
        </label>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={!vollstaendig || eigenschaften.gesperrt}
          >
            {eigenschaften.gesperrt ? 'Übernimmt …' : 'Bestätigte Zahlungen übernehmen'}
          </button>
          <button type="button" onClick={eigenschaften.abbrechen} disabled={eigenschaften.gesperrt}>
            Abbrechen
          </button>
        </div>
      </form>
      {eigenschaften.gesperrt && <Ladezeichen />}
    </div>
  )
}
