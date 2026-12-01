import type { DatabaseSync } from 'node:sqlite'

import type { Nachweisbewegung, Posten } from './begriffe.ts'
import { grenzen } from './wirtschaftsperioden.ts'

/**
 * Woraus die Kostenbeträge einer Wirtschaftsperiode entstanden sind: je
 * Posten die Rechnungen, deren Zuordnungsjahr und Umlagerelevanz dazu passen.
 *
 * Dies ist die eine Stelle, an der ausgewählt wird, was in einen Posten
 * eingeht. Die Aufstellung zählt diese Bewegungen zusammen (`summeCent`), der
 * Nachweis führt dieselben auf — der Betrag und seine Erklärung stammen damit
 * aus derselben Abfrage. Als zwei Abfragen geschrieben wären es zwei
 * Bedingungen, die auseinanderlaufen können, und die Zusicherung „die Summe der
 * aufgeführten Bewegungen ist der Betrag des Postens" hinge daran, dass niemand
 * nur eine von beiden ändert.
 */

/**
 * Die Bewegungen der Periode, je Posten der Gesamtaufstellung.
 *
 * Der Schlüssel ist die Kennung der Kostenart — `null` für den einen Posten
 * ohne Kostenart, die Zuführung zur Erhaltungsrücklage.
 *
 * Aufgeführt wird nur, was in den Betrag eingeht: die umlagerelevanten
 * Buchungen einer Kostenart im Zuordnungsjahr. Eine aus der Erhaltungsrücklage
 * bezahlte Ausgabe ist bereits aufgebracht und ginge sonst ein zweites Mal auf
 * die Eigentümer.
 */
export function nachweiseDerPeriode(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number | null, readonly Nachweisbewegung[]> {
  const jePosten = new Map<number | null, Nachweisbewegung[]>([[null, zufuehrung(datenbank, jahr)]])

  for (const zeile of datenbank
    .prepare(
      `SELECT buchung.kostenart_id, buchung.datum, buchung.betrag_cent, buchung.buchungstext,
              bankkonto.bezeichnung
       FROM buchung
       JOIN bankkonto ON bankkonto.id = buchung.bankkonto_id
       WHERE buchung.umlagerelevant = 1 AND buchung.zuordnungsjahr = ?
       ORDER BY buchung.datum IS NULL, buchung.datum, buchung.id`,
    )
    .all(jahr)) {
    const kostenartId = Number(zeile['kostenart_id'])
    const bisher = jePosten.get(kostenartId) ?? []
    bisher.push({
      datum: zeile['datum'] === null ? null : String(zeile['datum']),
      betragCent: Number(zeile['betrag_cent']),
      text: String(zeile['buchungstext']),
      bankkonto: String(zeile['bezeichnung']),
    })
    jePosten.set(kostenartId, bisher)
  }

  return jePosten
}

/** Der Schlüssel, unter dem ein Posten seine Bewegungen findet. */
export function nachweisschluessel(posten: Posten): number | null {
  return posten.kostenart === null ? null : posten.kostenart.id
}

/**
 * Was die Bewegungen eines Postens ergeben — der Betrag, den die Aufstellung
 * zeigt und den der Nachweis erklärt.
 */
export function summeCent(bewegungen: readonly Nachweisbewegung[]): number {
  return bewegungen.reduce((bisher, bewegung) => bisher + bewegung.betragCent, 0)
}

/**
 * Die Umbuchungen, aus denen die Zuführung zur Erhaltungsrücklage besteht.
 *
 * Aufgeführt wird jede, die die Rücklage von genau einer Seite berührt hat.
 * Eine Verschiebung zwischen zwei Rücklagenkonten bewegt nichts, was die
 * Eigentümer aufzubringen hätten, und eine zwischen zwei
 * Bewirtschaftungskonten erst recht nicht.
 *
 * Das Vorzeichen ist das des Postens und nicht das der Umbuchung, die keines
 * trägt: zugeführtes Geld ist für die Eigentümer ein Aufwand, zurückgeholtes
 * mindert ihn. Eine im selben Jahr zurückgeholte Zuführung mindert damit die
 * des Jahres, statt als zweiter Posten dazustehen. Über die Jahresgrenze hinweg
 * tut sie das nicht: eine 2027 zurückgeholte Zuführung mindert 2027 und nicht
 * 2026 — die Abrechnung ist eine Ist-Rechnung nach Zufluss und Abfluss
 * (ADR-0001), und das gilt hier wie überall.
 *
 * Der Zweck der Konten wird dabei **jetzt** gelesen und nicht bei der Erfassung
 * festgehalten — anders als die Umlagerelevanz einer Buchung. Der Unterschied
 * hat einen Grund: jene ist überschreibbar, und ein gespeicherter Wert schützt
 * dort die bewusste Abweichung der verwaltenden Person davor, von einem
 * späteren Zweckwechsel stillschweigend zurückgenommen zu werden. Hier gibt es
 * keine Abweichung zu schützen. Wer den Zweck eines Kontos ändert, berichtigt
 * ein Stammdatum, und dann ist die berichtigte Zuführung die richtige. Dass
 * eine bereits herausgegebene Abrechnung davon unberührt bleibt, leistet nicht
 * dieses Modul, sondern die Fassung (ADR-0005, ADR-0009).
 */
function zufuehrung(datenbank: DatabaseSync, jahr: number): Nachweisbewegung[] {
  return datenbank
    .prepare(
      `SELECT umbuchung.datum, umbuchung.betrag_cent, umbuchung.buchungstext,
              von.bezeichnung AS von_bezeichnung,
              nach.zweck AS nach_zweck, nach.bezeichnung AS nach_bezeichnung
       FROM umbuchung
       JOIN bankkonto AS von ON von.id = umbuchung.von_bankkonto_id
       JOIN bankkonto AS nach ON nach.id = umbuchung.nach_bankkonto_id
       WHERE umbuchung.datum >= ? AND umbuchung.datum <= ?
         AND (von.zweck = 'erhaltungsruecklage') <> (nach.zweck = 'erhaltungsruecklage')
       ORDER BY umbuchung.datum, umbuchung.id`,
    )
    .all(...grenzen(jahr))
    .map((zeile) => {
      const zugefuehrt = zeile['nach_zweck'] === 'erhaltungsruecklage'
      const betragCent = Number(zeile['betrag_cent'])

      return {
        datum: String(zeile['datum']),
        betragCent: zugefuehrt ? -betragCent : betragCent,
        text: String(zeile['buchungstext']),
        // Das Rücklagenkonto: es ist die Seite, um die es bei diesem Posten
        // geht. Woher das Geld kam, sagt der Text, die Richtung das Vorzeichen.
        bankkonto: String(zeile[zugefuehrt ? 'nach_bezeichnung' : 'von_bezeichnung']),
      }
    })
}
