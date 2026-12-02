import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from './begriffe.ts'
import { pruefeOffen } from './fassungen.ts'
import { fuehrtErhaltungsruecklage } from './bankkonten.ts'
import { pruefeAngelegt } from './wirtschaftsperioden.ts'

/**
 * Ein manuell übernommener Nettobetrag, der die aus alten Umbuchungen
 * abgeleitete Anzeige dieser Periode ersetzt.
 *
 * Die Zahl folgt der Richtung der Bankbewegung: Geld in die Rücklage ist
 * positiv, Rückübertragungen sind negativ. Der Verteilungsposten kehrt das
 * Vorzeichen um, weil er den Eigentümern auferlegt wird.
 */
export function festlegen(datenbank: DatabaseSync, jahr: number, nettoZugefuehrtCent: number): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Jahreszuführung zur Erhaltungsrücklage')
  pruefeForm('Jahreszuführung zur Erhaltungsrücklage', [
    ['nettoZugefuehrtCent', nettoZugefuehrtCent, 'ganzzahl'],
  ])

  if (!fuehrtErhaltungsruecklage(datenbank)) {
    throw new Eingabefehler(
      'Jahreszuführung zur Erhaltungsrücklage: zuerst ein Rücklagenkonto anlegen.',
    )
  }

  datenbank
    .prepare(
      `INSERT INTO jahresbetrag_erhaltungsruecklage (jahr, netto_cent) VALUES (?, ?)
       ON CONFLICT (jahr) DO UPDATE SET netto_cent = excluded.netto_cent`,
    )
    .run(jahr, nettoZugefuehrtCent)
}

/** Der manuelle Nettobetrag, oder null, solange die Periode den Altpfad nutzt. */
export function manuellErfassterNettobetrag(datenbank: DatabaseSync, jahr: number): number | null {
  const zeile = datenbank
    .prepare('SELECT netto_cent FROM jahresbetrag_erhaltungsruecklage WHERE jahr = ?')
    .get(jahr)
  return zeile === undefined ? null : Number(zeile['netto_cent'])
}
