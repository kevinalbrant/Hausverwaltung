import { useState } from 'react'

import type { Einheit } from '../gemeinschaft/anwendung.ts'
import type { Mietverhaeltnis, MietverhaeltnisEingabe } from '../vermietung/anwendung.ts'
import { istGueltigeAnschrift, istGueltigerPflichtname } from '../eingaben/pruefung.ts'
import { Feld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'

/**
 * Erfasst ein Mietverhältnis oder ändert es.
 *
 * Die Vorauszahlungen und die Kaltmiete stehen als **monatliche** Beträge im
 * Formular, weil sie so im Mietvertrag stehen. Was in einer Wirtschaftsperiode
 * zusammenkommt, rechnet die Anwendung.
 */
export function MietverhaeltnisFormular(eigenschaften: {
  mietverhaeltnis: Mietverhaeltnis | null
  einheiten: readonly Einheit[]
  /**
   * Die gezeigte Periode. Sie belegt den Beginn vor, wenn ein anderes Jahr
   * bearbeitet wird als das laufende — sonst landete jede Nacherfassung
   * versehentlich im heutigen Jahr.
   */
  jahr: number | null
  /** Die Einheit, in deren Zeile das Formular geöffnet wurde. */
  vorgabeEinheitId: number | null
  speichern: (eingabe: MietverhaeltnisEingabe) => Promise<void>
  abbrechen: () => void
  gesperrt: boolean
}) {
  const { mietverhaeltnis, einheiten } = eigenschaften
  const neu = mietverhaeltnis === null

  const [einheitId, setEinheitId] = useState(
    mietverhaeltnis?.einheitId ?? eigenschaften.vorgabeEinheitId ?? einheiten[0]?.id ?? 0,
  )
  const [name, setName] = useState(mietverhaeltnis?.mieter.name ?? '')
  const [strasse, setStrasse] = useState(mietverhaeltnis?.mieter.anschrift.strasse ?? '')
  const [plz, setPlz] = useState(mietverhaeltnis?.mieter.anschrift.plz ?? '')
  const [ort, setOrt] = useState(mietverhaeltnis?.mieter.anschrift.ort ?? '')
  const [beginn, setBeginn] = useState(
    mietverhaeltnis?.beginn ?? `${eigenschaften.jahr ?? new Date().getFullYear()}-01-01`,
  )
  // Leer heißt „läuft noch" — genau das, was die Anwendung als `null` entgegennimmt.
  const [ende, setEnde] = useState(mietverhaeltnis?.ende ?? '')
  // Null hieße „unlesbar" und färbte das Feld rot, ehe jemand es angefasst hat.
  const [personenzahl, setPersonenzahl] = useState<number | null>(
    mietverhaeltnis?.personenzahl ?? 1,
  )
  const [betriebskosten, setBetriebskosten] = useState<number | null>(
    mietverhaeltnis?.betriebskostenvorauszahlungMonatlichCent ?? 0,
  )
  const [heizkosten, setHeizkosten] = useState<number | null>(
    mietverhaeltnis?.heizkostenvorauszahlungMonatlichCent ?? 0,
  )
  const [kaltmiete, setKaltmiete] = useState<number | null>(
    mietverhaeltnis?.kaltmieteMonatlichCent ?? 0,
  )

  /**
   * Die Eingabe, oder `null`, solange ein Zahlenfeld unlesbar ist. Einmal
   * gebildet und nicht zweimal geprüft: die Bedingung, unter der der Knopf
   * freigegeben wird, ist dieselbe, unter der abgeschickt werden darf — zwei
   * Fassungen davon liefen irgendwann auseinander.
   */
  const eingabe: MietverhaeltnisEingabe | null =
    !istGueltigerPflichtname(name) ||
    !istGueltigeAnschrift({ strasse, plz, ort }) ||
    personenzahl === null ||
    betriebskosten === null ||
    heizkosten === null ||
    kaltmiete === null ||
    beginn === '' ||
    einheiten.length === 0
      ? null
      : {
          einheitId,
          mieter: { name, anschrift: { strasse, plz, ort } },
          beginn,
          ende: ende === '' ? null : ende,
          personenzahl,
          betriebskostenvorauszahlungMonatlichCent: betriebskosten,
          heizkostenvorauszahlungMonatlichCent: heizkosten,
          kaltmieteMonatlichCent: kaltmiete,
        }

  return (
    <div className="speicherflaeche">
      <form
        onSubmit={(ereignis) => {
          ereignis.preventDefault()
          if (eingabe !== null) void eigenschaften.speichern(eingabe)
        }}
      >
        <fieldset className="blank">
          <label>
            Einheit
            <select
              value={einheitId}
              onChange={(ereignis) => setEinheitId(Number(ereignis.target.value))}
            >
              {einheiten.map((einheit) => (
                <option key={einheit.id} value={einheit.id}>
                  {einheit.bezeichnung}
                </option>
              ))}
            </select>
          </label>

          <Feld
            beschriftung="Name des Mieters"
            wert={name}
            aendern={setName}
            art="name"
            platzhalter="z. B. Clara Mieterin"
            neu={neu}
          />
          <Feld
            beschriftung="Straße und Hausnummer"
            wert={strasse}
            aendern={setStrasse}
            art="name"
            meldungLeer="Bitte eine Straße eintragen."
            platzhalter="Musterstraße 7"
            neu={neu}
          />
          <Feld
            beschriftung="Postleitzahl"
            breite="kurz"
            wert={plz}
            aendern={setPlz}
            art="plz"
            platzhalter="10115"
          />
          <Feld
            beschriftung="Ort"
            breite="mittel"
            wert={ort}
            aendern={setOrt}
            art="name"
            meldungLeer="Bitte einen Ort eintragen."
            platzhalter="Berlin"
            neu={neu}
          />

          <p className="nebenbei">
            Die Anschrift ist die, unter der der Mieter erreichbar ist — nach einem Auszug die neue.
          </p>

          <Feld beschriftung="Beginn" wert={beginn} aendern={setBeginn} art="datum" breite="mittel" />
          <Feld
            beschriftung="Ende (leer: läuft noch)"
            wert={ende}
            aendern={setEnde}
            art="datum"
            breite="mittel"
          />

          <Zahlenfeld beschriftung="Personen" wert={personenzahl} aendern={setPersonenzahl} />

          <Zahlenfeld
            beschriftung="Vorauszahlung Betriebskosten in € je Monat"
            wert={betriebskosten}
            aendern={setBetriebskosten}
            nachkommastellen={2}
            breite="mittel"
          />
          <Zahlenfeld
            beschriftung="Vorauszahlung Heizkosten in € je Monat"
            wert={heizkosten}
            aendern={setHeizkosten}
            nachkommastellen={2}
            breite="mittel"
          />
          <Zahlenfeld
            beschriftung="Kaltmiete in € je Monat"
            wert={kaltmiete}
            aendern={setKaltmiete}
            nachkommastellen={2}
            breite="mittel"
          />

          <p className="nebenbei">
            Die Kaltmiete ist ein reines Stammdatum: sie geht in keine Abrechnung ein.
          </p>
        </fieldset>

        <div className="knopfreihe abschluss">
          <button
            type="submit"
            className="haupt"
            disabled={eingabe === null || eigenschaften.gesperrt}
          >
            {eigenschaften.gesperrt ? 'Speichert …' : 'Speichern'}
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
