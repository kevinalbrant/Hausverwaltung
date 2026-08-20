import type { DatabaseSync } from 'node:sqlite'

import type { Personenzahlvorschlag, Personenzeitraum } from './begriffe.ts'
import { uebersicht as mietverhaeltnisuebersicht } from './mietverhaeltnisse.ts'

/**
 * Was die Mietverhältnisse einer Einheit für eine Wirtschaftsperiode an
 * Personenzahl nahelegen.
 *
 * Die Personenzahl steht zweimal im System: die Gemeinschaft führt sie je
 * Einheit und Periode für den gleichnamigen Umlageschlüssel, die Vermietung je
 * Mietverhältnis. Das sind zwei Angaben und nicht eine — aber die der
 * Gemeinschaft veraltet stumm, während die der Mietverhältnisse mit dem Mieter
 * wechselt. Diese Abfrage macht die zweite als Vorschlag verfügbar.
 *
 * Sie liegt hier und nicht in der Oberfläche: welche Zahl bei einem
 * Mieterwechsel fürs Jahr gilt, ist eine fachliche Entscheidung, und die
 * Oberfläche trifft in diesem System keine. Dort wäre sie ungetestet und
 * unauffindbar.
 *
 * Geschrieben wird von hier aus nichts (ADR-0002 und ADR-0012): der Vorschlag
 * ist eine Auskunft, das Festlegen bleibt ein Befehl der Gemeinschaft, den die
 * verwaltende Person auslöst.
 */
export function vorschlaege(
  datenbank: DatabaseSync,
  jahr?: number,
): readonly Personenzahlvorschlag[] {
  const vermietung = mietverhaeltnisuebersicht(datenbank, jahr)
  if (vermietung.jahr === null) return []

  return vermietung.jeEinheit.map((zeile) => {
    const zeitraeume: readonly Personenzeitraum[] = zeile.mietverhaeltnisse.map(
      (mietverhaeltnis) => ({
        von: mietverhaeltnis.nutzungszeitraum.von,
        bis: mietverhaeltnis.nutzungszeitraum.bis,
        tage: mietverhaeltnis.nutzungszeitraum.tage,
        personenzahl: mietverhaeltnis.personenzahl,
      }),
    )

    return {
      einheitId: zeile.einheit.id,
      // Eindeutig nur bei genau einem Mietverhältnis. Bei mehreren wären
      // Stichtag, tagesgewichtetes Mittel und Beschlusslage alle vertretbar —
      // und eine davon stillschweigend zur Regel zu machen, hieße eine
      // Entscheidung zu treffen, die von einem Beschluss abhängen kann, den
      // diese Software nicht kennt.
      anzahl: zeitraeume.length === 1 ? (zeitraeume[0]?.personenzahl ?? null) : null,
      zeitraeume,
    }
  })
}
