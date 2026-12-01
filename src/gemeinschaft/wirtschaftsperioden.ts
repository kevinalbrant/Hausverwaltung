import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from './begriffe.ts'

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
 * Der Stichtag der ersten Zuordnung einer Einheit — „seit jeher".
 *
 * Wann sie ihrem ersten Eigentümer zugefallen ist, weiß die Verwaltung nicht;
 * der Bestand beginnt mit dem Tag, an dem er erfasst wurde. Ein Datum vor jedem
 * denkbaren Stichtag sagt das, ohne einen Tag zu erfinden — und sichert zu, dass
 * jede Abfrage einen Eigentümer findet, auch die nach einem Jahr vor der
 * Erfassung. Nach außen heißt dieser Tag `null`.
 */
export const seitJeher = '0001-01-01'

/**
 * Weist `0001-01-01` als Tag einer Geldbewegung ab: er ist der Eigentumszuordnung
 * vorbehalten. Eine Bewegung an diesem Tag fiele in keine Wirtschaftsperiode und
 * stünde trotzdem auf dem Kontostand — genau die stille Abweichung, gegen die
 * dieses System gebaut ist. Andere Tage, auch weit entfernte, bleiben erfassbar.
 */
export function pruefeGeldbewegungstag(was: string, datum: string): void {
  if (datum === seitJeher) {
    throw new Eingabefehler(
      `${was}: der ${datum} ist der Eigentumszuordnung („seit jeher") vorbehalten und ` +
        'kein Tag einer Geldbewegung.',
    )
  }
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
 * Ein Kalenderjahr, das es in diesem System geben kann. Die Grenzen sind
 * großzügig — sie fangen den Vertipper („26" statt „2026"), nicht die Absicht.
 *
 * Auch ein Stichtag wird daran gemessen: was außerhalb liegt, ist kein Tag, an
 * dem in diesem Haus etwas geschehen ist.
 */
export const fruehestesKalenderjahr = 1900
export const spaetestesKalenderjahr = 2999

export function istKalenderjahr(jahr: number): boolean {
  return jahr >= fruehestesKalenderjahr && jahr <= spaetestesKalenderjahr
}

function pruefeJahr(jahr: number): void {
  pruefeForm('Wirtschaftsperiode', [['jahr', jahr, 'ganzzahlAbNull']])

  if (!istKalenderjahr(jahr)) {
    throw new Eingabefehler(`Wirtschaftsperiode: ${jahr} ist kein Kalenderjahr.`)
  }
}
