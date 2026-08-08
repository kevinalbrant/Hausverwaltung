import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm, type Personenzahl } from './begriffe.ts'

/**
 * Legt eine Wirtschaftsperiode an. Sie ist ein Kalenderjahr und heißt deshalb
 * nach ihm — eine zweite Periode desselben Jahres gibt es nicht.
 */
export function anlegen(datenbank: DatabaseSync, jahr: number): void {
  pruefeJahr(jahr)

  if (istAngelegt(datenbank, jahr)) {
    throw new Eingabefehler(`Die Wirtschaftsperiode ${jahr} gibt es bereits.`)
  }

  datenbank.prepare('INSERT INTO wirtschaftsperiode (jahr) VALUES (?)').run(jahr)
}

/** Die angelegten Perioden, jüngste zuerst — danach wird am häufigsten gefragt. */
export function liste(datenbank: DatabaseSync): readonly number[] {
  return datenbank
    .prepare('SELECT jahr FROM wirtschaftsperiode ORDER BY jahr DESC')
    .all()
    .map((zeile) => Number(zeile['jahr']))
}

/**
 * Sichert zu, dass es die Periode gibt. Eine unbekannte Periode ist ein
 * `Eingabefehler` und kein leeres Ergebnis: wer nach einem Jahr fragt, das
 * niemand angelegt hat, hat sich vertan und soll das erfahren.
 */
export function pruefeAngelegt(datenbank: DatabaseSync, jahr: number): void {
  pruefeJahr(jahr)
  if (!istAngelegt(datenbank, jahr)) {
    throw new Eingabefehler(`Unbekannte Wirtschaftsperiode: ${jahr}`)
  }
}

/**
 * Der erste und der letzte Tag der Periode als `JJJJ-MM-TT`, beide
 * einschließlich. Die Periode ist das Kalenderjahr, und in dieser Form ordnet
 * ein Datum als Text wie als Tag: ihre Grenzen sind damit ein Vergleich zweier
 * Zeichenketten.
 */
export function grenzen(jahr: number): readonly [string, string] {
  return [`${jahr}-01-01`, `${jahr}-12-31`]
}

export function istAngelegt(datenbank: DatabaseSync, jahr: number): boolean {
  return (
    datenbank.prepare('SELECT jahr FROM wirtschaftsperiode WHERE jahr = ?').get(jahr) !== undefined
  )
}

/**
 * Ersetzt die Personenzahlen einer Periode vollständig. Sie stehen an der
 * Periode und nicht an der Einheit: wer 2026 zu zweit wohnt, wohnt 2027
 * vielleicht zu dritt, und eine abgerechnete Periode darf davon nichts merken.
 *
 * Was hier nicht steht, ist danach nicht erfasst — die Angabe ist eine Liste
 * und keine Folge von Einzeländerungen, weil sie im Formular auch als Liste
 * gepflegt wird.
 */
export function personenzahlenFestlegen(
  datenbank: DatabaseSync,
  jahr: number,
  personenzahlen: readonly Personenzahl[],
): void {
  pruefeAngelegt(datenbank, jahr)

  if (!Array.isArray(personenzahlen)) {
    throw new Eingabefehler('Personenzahlen: erwartet wird eine Liste je Einheit.')
  }
  for (const eintrag of personenzahlen) {
    pruefeForm('Personenzahl', [
      ['einheitId', eintrag?.einheitId, 'ganzzahlAbNull'],
      ['anzahl', eintrag?.anzahl, 'ganzzahlAbNull'],
    ])
  }

  // Die Periode ist hier bereits geprüft; ein Verweis ins Leere kann deshalb
  // nur noch die Einheit meinen.
  schreibeInEinemZug(datenbank, 'Eine Personenzahl nennt eine Einheit, die es nicht gibt.', () => {
    datenbank.prepare('DELETE FROM personenzahl WHERE jahr = ?').run(jahr)
    for (const eintrag of personenzahlen) {
      datenbank
        .prepare('INSERT INTO personenzahl (jahr, einheit_id, anzahl) VALUES (?, ?, ?)')
        .run(jahr, eintrag.einheitId, eintrag.anzahl)
    }
  })
}

export function personenzahlen(datenbank: DatabaseSync, jahr: number): readonly Personenzahl[] {
  return datenbank
    .prepare('SELECT einheit_id, anzahl FROM personenzahl WHERE jahr = ? ORDER BY einheit_id')
    .all(jahr)
    .map((zeile) => ({ einheitId: Number(zeile['einheit_id']), anzahl: Number(zeile['anzahl']) }))
}

/**
 * Führt mehrere Schreibvorgänge als einen aus. Eine zur Hälfte ersetzte Liste
 * wäre schlimmer als eine abgewiesene Eingabe: die alten Werte wären fort und
 * die neuen nicht da.
 *
 * Ein Verweis ins Leere kommt hier als Fremdschlüsselverstoß der Datenbank
 * heraus — eine hier gepflegte Vorprüfung wäre eine zweite Fassung derselben
 * Regel und würde genau dann veralten, wenn niemand daran denkt. Wie er heißt,
 * sagt der Aufrufer: nur er weiß, welcher Verweis in seinem Schreibvorgang
 * überhaupt noch offen war.
 */
export function schreibeInEinemZug(
  datenbank: DatabaseSync,
  beiVerweisInsLeere: string,
  schreiben: () => void,
): void {
  datenbank.exec('BEGIN')
  try {
    schreiben()
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    if (!istFremdschluesselverstoss(fehler)) throw fehler
    throw new Eingabefehler(beiVerweisInsLeere)
  }
}

function istFremdschluesselverstoss(fehler: unknown): boolean {
  return fehler instanceof Error && fehler.message.includes('FOREIGN KEY constraint failed')
}

/**
 * Ein Kalenderjahr, das es geben kann. Die Grenzen sind großzügig — sie fangen
 * den Vertipper („26" statt „2026"), nicht die Absicht.
 */
function pruefeJahr(jahr: number): void {
  pruefeForm('Wirtschaftsperiode', [['jahr', jahr, 'ganzzahlAbNull']])

  if (jahr < 1900 || jahr > 2999) {
    throw new Eingabefehler(`Wirtschaftsperiode: ${jahr} ist kein Kalenderjahr.`)
  }
}
