import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  type Dokumentangaben,
  type Einheit,
  type Kostenanteile,
} from './begriffe.ts'
import { einheitenDerPeriode as einheitenAmPeriodenende } from './einheiten.ts'
import {
  abgeschlossenePerioden,
  kostenanteile as anteileDerEinheiten,
} from './kostenanteile.ts'
import { lesen as stammdatenLesen } from './stammdaten.ts'
import {
  grenzen,
  istKalenderjahr,
  liste,
  pruefeAngelegt,
} from './wirtschaftsperioden.ts'

/**
 * Die eine Leseschnittstelle von der Gemeinschaft zur Vermietung (ADR-0002).
 *
 * Über sie und über keinen anderen Weg erfährt die Vermietung etwas von der
 * Gemeinschaft. Was hier nicht steht, fließt nicht über die Grenze — und weil
 * die Grenze ein benanntes Modul ist statt einer Handvoll Importe quer durch
 * den Kontext, ist der Durchgriff so umständlich, wie er nach ADR-0002 sein
 * soll: wer etwas Neues braucht, trägt es hier ein und sieht dabei, was er tut.
 *
 * Die Richtung ist einseitig. Keine Funktion dieses Moduls schreibt, und keine
 * gibt etwas zurück, das die Vermietung zurückschreiben könnte. Die
 * Gemeinschaft kennt weder Mieter noch Mietverhältnisse und erfährt auch hier
 * nichts von ihnen.
 *
 * Sie wächst mit den Aufgaben der Vermietung: die Einheiten und die
 * Wirtschaftsperioden, die deren Mietverhältnisse einordnen, und die
 * Kostenanteile je Einheit einer abgeschlossenen Periode, aus denen die
 * Betriebskostenabrechnung entsteht. Je Kostenart reisen außerdem der
 * eingefrorene Haus-Ausgangsbetrag und die Schlüsselwerte aus dem Nachweis mit;
 * bei Verbrauchspositionen auch Einheits- und Gesamtmenge samt Maßeinheit.
 */

/**
 * Die Begriffe, in denen die Auskünfte dieses Moduls sprechen.
 *
 * `Schluesseltyp` steht darunter, seit die Betriebskostenabrechnung den
 * Umlageschlüssel ausweist — nicht damit die Vermietung nach ihm verteilte,
 * sondern damit sie ihn benennen kann.
 */
export type {
  Einheit,
  Einheitskostenanteil,
  Einheitskostenanteile,
  Gemeinschaftsverteilungsgrundlage,
  Kostenanteile,
  Schluesseltyp,
  Verbrauchsangabe,
} from './begriffe.ts'

/**
 * Kopfzeile, Fußzeile und Anschreibentexte der erzeugten Dokumente — oder
 * `null`, solange keine Stammdaten erfasst sind.
 *
 * Sie fließen über die Grenze, weil auch die Betriebskostenabrechnung auf dem
 * Briefbogen steht, den die verwaltende Person pflegt: sie erzeugt das
 * Dokument, und zwei Fassungen desselben Briefbogens wären zwei Gelegenheiten,
 * dass die Post derselben Verwaltung verschieden aussieht.
 *
 * Es sind die Angaben **über** die Dokumente und keine Zahlen der Gemeinschaft.
 * Deren Name und Anschrift bleiben drüben: Absender einer
 * Betriebskostenabrechnung ist der vermietende Eigentümer, und zu der
 * Gemeinschaft steht ein Mieter in keinem Verhältnis.
 */
export function dokumentangaben(datenbank: DatabaseSync): Dokumentangaben | null {
  return stammdatenLesen(datenbank)?.dokument ?? null
}

/** Die angelegten Wirtschaftsperioden, jüngste zuerst. */
export function wirtschaftsperioden(datenbank: DatabaseSync): readonly number[] {
  return liste(datenbank)
}

/**
 * Die abgeschlossenen Wirtschaftsperioden, jüngste zuerst — die, für die es
 * Kostenanteile gibt und damit eine Betriebskostenabrechnung geben kann.
 */
export function abgeschlosseneWirtschaftsperioden(datenbank: DatabaseSync): readonly number[] {
  return abgeschlossenePerioden(datenbank)
}

/**
 * Die Kostenanteile aller Einheiten einer abgeschlossenen Periode, je Kostenart
 * und mit deren Umlagefähigkeit — der Einheitsbetrag, den die Vermietung
 * weiterreicht (ADR-0002).
 *
 * Die Vermietung liest den Haus-Ausgangsbetrag und die tatsächlichen
 * Schlüsselwerte ausschließlich als eingefrorene Erläuterung zur
 * Gemeinschaftsverteilung. Sie berechnet den Mieteranteil nie daraus neu,
 * sondern verteilt den fertigen Einheitsbetrag nach der Nutzung weiter — so
 * lassen sich Jahresabrechnung und Betriebskostenabrechnung gegeneinander
 * prüfen. Buchungen und persönliche Angaben anderer Einheiten fließen nicht
 * über diese Grenze.
 *
 * Eine offene Periode ist ein `Eingabefehler` und kein leeres Ergebnis.
 */
export function kostenanteile(datenbank: DatabaseSync, jahr: number): Kostenanteile {
  return anteileDerEinheiten(datenbank, jahr)
}

/**
 * Sichert zu, dass es die Periode gibt. Eine unbekannte ist ein
 * `Eingabefehler` und kein leeres Ergebnis: wer nach einem Jahr fragt, das
 * niemand angelegt hat, hat sich vertan und soll das erfahren.
 */
export function pruefeWirtschaftsperiode(datenbank: DatabaseSync, jahr: number): void {
  pruefeAngelegt(datenbank, jahr)
}

/**
 * Der erste und der letzte Tag der Periode als `JJJJ-MM-TT`, beide
 * einschließlich — die Grenzen, an denen die Vermietung ihre Nutzungszeiträume
 * abschneidet.
 */
export function periodengrenzen(jahr: number): readonly [string, string] {
  return grenzen(jahr)
}

/**
 * Ein Jahr, das es in diesem System geben kann. Der Maßstab gehört der
 * Gemeinschaft, weil ihr die Wirtschaftsperiode gehört; die Vermietung misst
 * ihre Tage daran, statt eine zweite Grenze zu erfinden.
 */
export function istJahrImSystem(jahr: number): boolean {
  return istKalenderjahr(jahr)
}

/**
 * Die Einheiten der Periode samt dem Eigentümer, der an deren letztem Tag für
 * sie zuständig war — aus Sicht der Vermietung der Vermieter, dessen Abrechnung
 * gegenüber seinem Mieter entsteht.
 */
export function einheitenDerPeriode(
  datenbank: DatabaseSync,
  jahr: number,
): readonly Einheit[] {
  return einheitenAmPeriodenende(datenbank, jahr)
}

/**
 * Sichert zu, dass es die Einheit gibt. `was` sagt, wer gefragt hat — die
 * Meldung soll von dem sprechen, was gerade erfasst wird, und nicht von einer
 * Tabelle.
 */
export function pruefeEinheit(datenbank: DatabaseSync, einheitId: number, was: string): void {
  const einheit = datenbank.prepare('SELECT id FROM einheit WHERE id = ?').get(einheitId)
  if (einheit === undefined) {
    throw new Eingabefehler(`${was}: unbekannte Einheit ${einheitId}`)
  }
}
