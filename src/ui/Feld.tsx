import { useState } from 'react'

import { istGueltigePlz, istGueltigerPflichtname } from '../eingaben/pruefung.ts'

/**
 * Wie breit ein Feld angezeigt wird. Die Breite ist eine Aussage darüber, was
 * hineingehört: ein Feld über die halbe Seite verspricht mehr Text, als eine
 * Postleitzahl je hat, und lässt einen Vertipper länger unbemerkt.
 */
export type Breite = 'kurz' | 'mittel'

export function Feld(eigenschaften: {
  beschriftung: string
  wert: string
  aendern: (wert: string) => void
  breite?: Breite
  /**
   * `datum` gibt dem Browser sein Datumsfeld — es liefert `JJJJ-MM-TT` und
   * damit genau die Form, in der die Anwendung einen Tag entgegennimmt.
   * `name` benennt einen Gegenstand oder einen Adressbestandteil (Straße,
   * Ort) und färbt sich rot, solange er nach dem Trimmen leer ist — dieselbe
   * Prüfung, die serverseitig ohnehin abweist (`istGueltigerPflichtname`).
   * `plz` ist eine fünfstellige Postleitzahl; anders als bei `name` färbt sie
   * sich erst nach dem Verlassen des Feldes rot, damit die Eingabe der ersten
   * Ziffern nicht schon als Fehler erscheint.
   */
  art?: 'text' | 'datum' | 'name' | 'plz'
  /** Ein Beispiel, kein Vorgabewert — verschwindet mit der ersten Eingabe. */
  platzhalter?: string
  /** Ersetzt die Standardmeldung „Bitte einen Namen eintragen." bei `art="name"`. */
  meldungLeer?: string
  /**
   * In einem frisch geöffneten Neuanlage-Formular ist ein leeres Pflichtfeld
   * kein Fehler, sondern der Ausgangszustand — die `art="name"`-Meldung
   * wartet dann wie `plz` auf die erste Berührung. In einem
   * Bearbeiten-Formular stammt jeder angezeigte Wert bereits aus einem
   * gespeicherten Datensatz, dort bleibt die Sofort-Anzeige richtig.
   */
  neu?: boolean
  /**
   * Eine zusätzliche, von außen festgestellte Ablehnung (z. B. eine IBAN mit
   * falscher Grundform) — mit derselben optischen Sprache wie `art="name"`,
   * aber ohne eine eigene Feldart, weil es hier nur einen Aufrufer gibt.
   */
  fehler?: string
  onBlur?: () => void
}) {
  const [beruehrt, setBeruehrt] = useState(false)

  const meldung =
    eigenschaften.fehler ??
    (eigenschaften.art === 'name' &&
    (!eigenschaften.neu || beruehrt) &&
    !istGueltigerPflichtname(eigenschaften.wert)
      ? (eigenschaften.meldungLeer ?? 'Bitte einen Namen eintragen.')
      : undefined) ??
    (eigenschaften.art === 'plz' && beruehrt && !istGueltigePlz(eigenschaften.wert)
      ? 'Bitte eine fünfstellige Postleitzahl eintragen.'
      : undefined)

  return (
    <label className={eigenschaften.breite}>
      {eigenschaften.beschriftung}
      <input
        type={eigenschaften.art === 'datum' ? 'date' : undefined}
        value={eigenschaften.wert}
        aria-invalid={meldung === undefined ? undefined : true}
        placeholder={eigenschaften.art === 'datum' ? undefined : eigenschaften.platzhalter}
        onChange={(ereignis) => eigenschaften.aendern(ereignis.target.value)}
        onBlur={() => {
          setBeruehrt(true)
          eigenschaften.onBlur?.()
        }}
      />
      {meldung !== undefined && (
        <span className="feldmeldung" role="status">
          {meldung}
        </span>
      )}
    </label>
  )
}

/**
 * Ein Feld für Text, der über eine Zeile hinausgeht — ein Anschreiben, eine
 * Fußzeile mit Rückfrageadresse.
 *
 * Die Zeilenumbrüche darin sind Inhalt und keine Formatierung: sie erscheinen
 * so im erzeugten Dokument wieder, wie sie hier eingegeben wurden.
 */
export function Textfeld(eigenschaften: {
  beschriftung: string
  wert: string
  aendern: (wert: string) => void
  zeilen?: number
}) {
  return (
    <label>
      {eigenschaften.beschriftung}
      <textarea
        rows={eigenschaften.zeilen ?? 4}
        value={eigenschaften.wert}
        onChange={(ereignis) => eigenschaften.aendern(ereignis.target.value)}
      />
    </label>
  )
}

/**
 * Ein Feld für eine ganzzahlig geführte Größe, die mit Nachkommastellen
 * angezeigt wird — die Wohnfläche steht als 7245 Quadratdezimeter im System und
 * als „72,45" im Feld.
 *
 * Was sich nicht als solche Zahl lesen lässt, meldet das Feld als `null` — und
 * meldet es sofort, statt still den zuletzt brauchbaren Wert weiterzureichen.
 * Der stumme Tippfehler ist genau das, wogegen dieses Programm gebaut ist.
 *
 * Der Text ist eigener Zustand, damit eine halb getippte Zahl stehen bleibt.
 * Wer den Wert von außen austauscht, gibt dem Feld ein neues `key`.
 */
export function Zahlenfeld(eigenschaften: {
  beschriftung: string
  beschriftungVersteckt?: boolean
  wert: number | null
  aendern: (wert: number | null) => void
  nachkommastellen?: number
  breite?: Breite
  optional?: boolean
  darfNegativ?: boolean
  deaktiviert?: boolean
  gueltigkeitAendern?: (gueltig: boolean) => void
  /**
   * Eine zusätzliche Prüfung über die reine Lesbarkeit hinaus — z. B. „Betrag
   * darf nicht 0,00 € sein". Wirkt nur, wenn die Zahl an sich lesbar ist, mit
   * derselben optischen Sprache wie eine unlesbare Zahl.
   */
  meldungFalls?: (wert: number) => string | null
  /** Siehe `Feld`: `meldungFalls` wartet in einem Neuanlage-Formular auf die erste Berührung. */
  neu?: boolean
}) {
  const nachkommastellen = eigenschaften.nachkommastellen ?? 0
  const [text, setText] = useState(() => alsText(eigenschaften.wert, nachkommastellen))
  const [beruehrt, setBeruehrt] = useState(false)
  const zahl = alsGanzzahl(text, nachkommastellen, eigenschaften.darfNegativ ?? false)
  const lesbar =
    zahl !== null || (eigenschaften.optional === true && text.trim() === '')
  const zusatzmeldung = zahl !== null ? (eigenschaften.meldungFalls?.(zahl) ?? null) : null
  const zeigeZusatzmeldung = zusatzmeldung !== null && (!eigenschaften.neu || beruehrt)
  const zeigeEingabefehler = !lesbar && (!eigenschaften.neu || beruehrt || text.trim() !== '')

  return (
    <label className={eigenschaften.breite ?? 'kurz'}>
      <span className={eigenschaften.beschriftungVersteckt ? 'nur-fuer-vorleser' : undefined}>
        {eigenschaften.beschriftung}
      </span>
      <input
        inputMode="decimal"
        value={text}
        disabled={eigenschaften.deaktiviert ?? false}
        aria-invalid={zeigeEingabefehler || zeigeZusatzmeldung ? true : undefined}
        onChange={(ereignis) => {
          const neuerText = ereignis.target.value
          const neuerWert = alsGanzzahl(
            neuerText,
            nachkommastellen,
            eigenschaften.darfNegativ ?? false,
          )
          setText(neuerText)
          eigenschaften.gueltigkeitAendern?.(
            neuerWert !== null || (eigenschaften.optional === true && neuerText.trim() === ''),
          )
          eigenschaften.aendern(neuerWert)
        }}
        onBlur={() => setBeruehrt(true)}
      />
      {zeigeEingabefehler && (
        <span className="feldmeldung" role="status">
          {nachkommastellen === 0
            ? eigenschaften.darfNegativ === true
              ? 'Bitte eine ganze Zahl eintragen.'
              : 'Bitte eine ganze Zahl ab 0 eintragen.'
            : eigenschaften.darfNegativ === true
              ? 'Bitte eine Zahl mit höchstens ' +
                nachkommastellen +
                ' Nachkommastellen eintragen.'
              : 'Bitte eine Zahl ab 0 mit höchstens ' +
                nachkommastellen +
                ' Nachkommastellen eintragen.'}
        </span>
      )}
      {lesbar && zeigeZusatzmeldung && (
        <span className="feldmeldung" role="status">
          {zusatzmeldung}
        </span>
      )}
    </label>
  )
}

function alsText(wert: number | null, nachkommastellen: number): string {
  if (wert === null) return ''
  if (nachkommastellen === 0) return String(wert)
  return (wert / 10 ** nachkommastellen).toFixed(nachkommastellen).replace('.', ',')
}

/**
 * Rechnet die Anzeige in die gespeicherte Ganzzahl um. Mehr Nachkommastellen
 * als vorgesehen sind kein Rundungsfall, sondern ein Vertipper: „12,5"
 * Miteigentumsanteile sind keine 13, sondern eine Angabe, die niemand so
 * gemeint hat.
 */
function alsGanzzahl(
  text: string,
  nachkommastellen: number,
  darfNegativ: boolean,
): number | null {
  const bereinigt = text.replace(',', '.').trim()
  const zahl = Number(bereinigt)
  if (bereinigt === '' || Number.isNaN(zahl) || (!darfNegativ && zahl < 0)) return null

  const nachkomma = bereinigt.split('.')[1] ?? ''
  if (nachkomma.length > nachkommastellen) return null

  return Math.round(zahl * 10 ** nachkommastellen)
}
