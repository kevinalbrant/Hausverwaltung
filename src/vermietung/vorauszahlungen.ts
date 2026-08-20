import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import { pruefeWirtschaftsperiode } from '../gemeinschaft/leseschnittstelle.ts'
import type {
  GeleisteteVorauszahlungEingabe,
  VerwaisteVorauszahlung,
  Vorauszahlungsart,
} from './begriffe.ts'
import { uebersicht as mietverhaeltnisuebersicht } from './mietverhaeltnisse.ts'

/**
 * Die tatsächlich geleisteten Vorauszahlungen — je Mietverhältnis,
 * Wirtschaftsperiode und Art eine Jahressumme.
 *
 * Ohne sie behauptet die Betriebskostenabrechnung Zahlungen, die das System
 * nicht kennt: sie rechnet aus dem Monatsbetrag des Mietvertrags und weist auch
 * dem, der vier Monate nicht gezahlt hat, zwölf Monate aus. Der Saldo fällt zu
 * günstig aus, und der vermietende Eigentümer verschickt das Blatt unverändert.
 *
 * Dieselbe Bauart wie der Heizkostenbetrag: eine Zahl von außen, die
 * entgegengenommen und nicht nachgerechnet wird. Kein Zahlungsjournal — erfasst
 * wird eine Jahressumme und keine einzelne Zahlung, und aus einem Fehlbetrag
 * folgt hier keine Forderung.
 *
 * Wie bei den Heizkostenbeträgen hält der Abschluss einer Periode dieses Modul
 * nicht auf: die Betriebskostenabrechnung entsteht erst danach.
 */

const arten: readonly Vorauszahlungsart[] = ['betriebskosten', 'heizkosten']

/**
 * Erfasst den geleisteten Betrag, oder ersetzt den, der schon dasteht.
 *
 * Ein Befehl für beides und nicht zwei: die verwaltende Person trägt eine Zahl
 * ein, und ob dort vorher schon eine stand, ändert daran nichts.
 */
export function erfassen(datenbank: DatabaseSync, eingabe: GeleisteteVorauszahlungEingabe): void {
  pruefeEingabe(eingabe)
  pruefeWirtschaftsperiode(datenbank, eingabe.jahr)
  pruefeMietverhaeltnisInPeriode(datenbank, eingabe.jahr, eingabe.mietverhaeltnisId)

  datenbank
    .prepare(
      `INSERT INTO geleistete_vorauszahlung (jahr, mietverhaeltnis_id, art, betrag_cent)
       VALUES (?, ?, ?, ?)
       ON CONFLICT DO UPDATE SET betrag_cent = excluded.betrag_cent`,
    )
    .run(eingabe.jahr, eingabe.mietverhaeltnisId, eingabe.art, eingabe.betragCent)
}

/**
 * Nimmt den erfassten Betrag zurück, sodass wieder die vereinbarte
 * Vorauszahlung gilt.
 *
 * Nicht dasselbe wie eine Null: null Cent heißt „es kam nichts an", ein
 * entfernter Wert heißt „es gilt die vereinbarte". Nach einem irrtümlich
 * eingetragenen Betrag ist genau das gemeint.
 *
 * Anders als beim Erfassen wird nicht geprüft, ob es das Mietverhältnis in der
 * Periode noch gibt: ein verwaister Wert ist gerade der, den die verwaltende
 * Person loswerden will, und eine Prüfung, die ihn nur beim Anlegen zulässt,
 * schlösse ihn für immer im Bestand ein.
 */
export function entfernen(
  datenbank: DatabaseSync,
  jahr: number,
  mietverhaeltnisId: number,
  art: Vorauszahlungsart,
): void {
  pruefeForm('Geleistete Vorauszahlung', [
    ['jahr', jahr, 'ganzzahlAbNull'],
    ['mietverhaeltnisId', mietverhaeltnisId, 'ganzzahlAbNull'],
  ])
  pruefeArt(art)
  pruefeWirtschaftsperiode(datenbank, jahr)

  datenbank
    .prepare(
      `DELETE FROM geleistete_vorauszahlung
       WHERE jahr = ? AND mietverhaeltnis_id = ? AND art = ?`,
    )
    .run(jahr, mietverhaeltnisId, art)
}

/**
 * Die erfassten Beträge einer Periode, nach Mietverhältnis und Art greifbar.
 *
 * Ein fehlender Eintrag ist die Auskunft, dass die vereinbarte Vorauszahlung
 * gilt — deshalb eine Karte und keine Liste mit Nullen darin.
 */
export function erfasste(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<string, VerwaisteVorauszahlung> {
  return new Map(
    datenbank
      .prepare(
        `SELECT mietverhaeltnis_id, art, betrag_cent
         FROM geleistete_vorauszahlung WHERE jahr = ?
         ORDER BY mietverhaeltnis_id, art`,
      )
      .all(jahr)
      .map((zeile) => {
        const eintrag: VerwaisteVorauszahlung = {
          mietverhaeltnisId: Number(zeile['mietverhaeltnis_id']),
          art: String(zeile['art']) as Vorauszahlungsart,
          betragCent: Number(zeile['betrag_cent']),
        }
        return [schluessel(eintrag.mietverhaeltnisId, eintrag.art), eintrag]
      }),
  )
}

/** Der eine Text, unter dem ein erfasster Wert wiederzufinden ist. */
export function schluessel(mietverhaeltnisId: number, art: Vorauszahlungsart): string {
  return `${mietverhaeltnisId}/${art}`
}

function pruefeEingabe(eingabe: GeleisteteVorauszahlungEingabe): void {
  pruefeForm('Geleistete Vorauszahlung', [
    ['jahr', eingabe?.jahr, 'ganzzahlAbNull'],
    ['mietverhaeltnisId', eingabe?.mietverhaeltnisId, 'ganzzahlAbNull'],
    // Nicht negativ: eine geleistete Zahlung fließt dem Vermieter zu. Null ist
    // eine Angabe und heißt „es kam nichts an".
    ['betragCent', eingabe?.betragCent, 'ganzzahlAbNull'],
  ])
  pruefeArt(eingabe?.art)
}

function pruefeArt(art: Vorauszahlungsart): void {
  if (arten.includes(art)) return

  throw new Eingabefehler(
    `Geleistete Vorauszahlung: unbekannte Art „${String(art)}". Möglich sind ${arten.join(', ')}.`,
  )
}

/**
 * Prüft, dass das Mietverhältnis in dieser Periode bestand.
 *
 * Ein Betrag auf ein Mietverhältnis, das im fraglichen Jahr gar nicht bestand,
 * ginge in keine Abrechnung ein — und wer ihn erfasst hat, hielte ihn für
 * wirksam. Dieselbe Regel wie beim Heizkostenbetrag, und aus demselben Grund.
 */
function pruefeMietverhaeltnisInPeriode(
  datenbank: DatabaseSync,
  jahr: number,
  mietverhaeltnisId: number,
): void {
  const bestand = mietverhaeltnisuebersicht(datenbank, jahr).jeEinheit.some((zeile) =>
    zeile.mietverhaeltnisse.some((mietverhaeltnis) => mietverhaeltnis.id === mietverhaeltnisId),
  )
  if (bestand) return

  throw new Eingabefehler(
    `Geleistete Vorauszahlung: das Mietverhältnis ${mietverhaeltnisId} bestand ${jahr} nicht.`,
  )
}
