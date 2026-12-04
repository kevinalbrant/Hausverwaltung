import type { DatabaseSync } from 'node:sqlite'

import { bewegungenZwischen } from './bankkonten.ts'
import type { Jahreskontostand } from './jahreskontostaende-begriffe.ts'
import { pruefeAngelegt } from './wirtschaftsperioden.ts'

/** Die Jahresstände aus dem Eröffnungsbestand und den erfassten Bewegungen. */
export function liste(datenbank: DatabaseSync, jahr: number): readonly Jahreskontostand[] {
  pruefeAngelegt(datenbank, jahr)

  return datenbank
    .prepare(
      'SELECT id, bezeichnung, zweck, anfangsbestand_cent, anfangsjahr FROM bankkonto ORDER BY id',
    )
    .all()
    .filter((zeile) => zeile['anfangsjahr'] === null || Number(zeile['anfangsjahr']) <= jahr)
    .map((zeile) => {
      const bankkontoId = Number(zeile['id'])
      const basis = nullableCent(zeile['anfangsbestand_cent'])
      const basisjahr = zeile['anfangsjahr'] === null ? null : Number(zeile['anfangsjahr'])
      const anfang =
        basis === null || basisjahr === null || jahr < basisjahr
          ? null
          : basis + bewegungenZwischen(datenbank, bankkontoId, basisjahr, jahr - 1)
      const bewegungenCent =
        basisjahr !== null && jahr < basisjahr
          ? 0
          : bewegungenZwischen(datenbank, bankkontoId, jahr, jahr)
      const ende = anfang === null ? null : anfang + bewegungenCent
      const istFolgejahr = anfang !== null && basisjahr !== jahr

      return {
        jahr,
        bankkonto: {
          id: bankkontoId,
          bezeichnung: String(zeile['bezeichnung']),
          zweck: zeile['zweck'] as Jahreskontostand['bankkonto']['zweck'],
        },
        anfangsbestandCent: anfang,
        anfangsbestandHerkunft: anfang === null ? null : istFolgejahr ? 'vorjahresendstand' : 'kontoauszug',
        endbestandCent: ende,
        endbestandHerkunft: ende === null ? null : 'berechnet',
        bewegungenCent,
        berechneterEndbestandCent: ende,
        vorgeschlagenerAnfangsbestandCent: istFolgejahr ? anfang : null,
        abweichungZumVorjahrCent: null,
      }
    })
}

function nullableCent(wert: unknown): number | null {
  return wert === null || wert === undefined ? null : Number(wert)
}
