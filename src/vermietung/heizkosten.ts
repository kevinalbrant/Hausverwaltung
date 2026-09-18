import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import {
  periodengrenzen,
  pruefeEinheit,
  pruefeWirtschaftsperiode,
} from '../gemeinschaft/leseschnittstelle.ts'
import type {
  Einheitsheizkosten,
  Einheitsvermietung,
  HeizkostenbetragEingabe,
  Heizkostenuebersicht,
  Heizkostenziel,
  Heizkostenzeitraum,
  VerwaisterHeizkostenbetrag,
} from './begriffe.ts'
import { tage, tagDanach, tagDavor } from './kalender.ts'
import { uebersicht as mietverhaeltnisuebersicht } from './mietverhaeltnisse.ts'

/**
 * Die Heizkostenbeträge, wie der Ablesedienst sie ausweist — von Hand
 * übertragen, nicht gerechnet.
 *
 * Das System rechnet die Heizkostenverordnung nicht nach: es kennt keine
 * Zähler, keine Ablesungen, keine Gradtagszahlen und keine Aufteilung in
 * Grund- und Verbrauchskosten. Woher ein Betrag stammt, ist ihm gleichgültig;
 * es übernimmt ihn. Was es beisteuert, sind die Zeiträume, in die die Beträge
 * gehören, und die Summe, an der ein Übertragungsfehler auffällt.
 *
 * Die Zeiträume folgen aus den Mietverhältnissen und werden nicht daneben
 * erfasst: bei einem Mieterwechsel liefert der Ablesedienst bereits zwei
 * Beträge, und in welche Zeile welcher gehört, steht schon im Bestand.
 *
 * Wie bei den Mietverhältnissen hält der Abschluss einer Periode dieses Modul
 * nicht auf — die Abrechnung des Ablesedienstes kommt fast immer nach ihm.
 */

/**
 * Erfasst den Betrag für einen Zeitraum, oder ersetzt den, der schon dasteht.
 *
 * Ein Befehl für beides und nicht zwei: die verwaltende Person überträgt eine
 * Zahl aus einem Dokument, und ob dort vorher schon eine stand, ändert daran
 * nichts.
 */
export function erfassen(datenbank: DatabaseSync, eingabe: HeizkostenbetragEingabe): void {
  pruefeForm('Heizkostenbetrag', [
    ['jahr', eingabe?.jahr, 'ganzzahlAbNull'],
    // Mit Vorzeichen: ein negativer Betrag ist eine Gutschrift des
    // Ablesedienstes und eine vollwertige Angabe.
    ['betragCent', eingabe?.betragCent, 'ganzzahl'],
  ])
  pruefeZielform(eingabe?.ziel)
  pruefeWirtschaftsperiode(datenbank, eingabe.jahr)
  pruefeZeitraum(datenbank, eingabe.jahr, eingabe.ziel)

  const [mietverhaeltnisId, einheitId] = spalten(eingabe.ziel)
  datenbank
    .prepare(
      `INSERT INTO heizkostenbetrag (jahr, mietverhaeltnis_id, einheit_id, betrag_cent)
       VALUES (?, ?, ?, ?)
       ON CONFLICT DO UPDATE SET betrag_cent = excluded.betrag_cent`,
    )
    .run(eingabe.jahr, mietverhaeltnisId, einheitId, eingabe.betragCent)
}

/**
 * Nimmt den Betrag eines Zeitraums wieder zurück.
 *
 * Nicht dasselbe wie eine Null: null Cent ist eine Aussage des Ablesedienstes,
 * ein entfernter Betrag ist keine. Ein Zeitraum, für den nichts erfasst ist,
 * ist deshalb wieder als offen zu sehen — und das ist es, was die verwaltende
 * Person nach einem Fehlgriff braucht.
 *
 * Wo nichts steht, ist nichts zu entfernen: das ist kein Fehler, sondern
 * bereits der Zustand, den der Aufruf herstellen soll.
 *
 * Anders als beim Erfassen wird nicht geprüft, ob es den Zeitraum in der
 * Periode noch gibt: ein verwaister Betrag ist gerade der, den die verwaltende
 * Person loswerden will, und eine Prüfung, die ihn nur beim Anlegen zulässt,
 * schlösse ihn für immer im Bestand ein.
 */
export function entfernen(datenbank: DatabaseSync, jahr: number, ziel: Heizkostenziel): void {
  pruefeForm('Heizkostenbetrag', [['jahr', jahr, 'ganzzahlAbNull']])
  pruefeZielform(ziel)
  pruefeWirtschaftsperiode(datenbank, jahr)

  const [mietverhaeltnisId, einheitId] = spalten(ziel)
  datenbank
    .prepare(
      `DELETE FROM heizkostenbetrag
       WHERE jahr = ? AND mietverhaeltnis_id IS ? AND einheit_id IS ?`,
    )
    .run(jahr, mietverhaeltnisId, einheitId)
}

/**
 * Die Zeiträume einer Periode je Einheit, jeder mit seinem Betrag — und die
 * Summen, gegen die sich das Dokument des Ablesedienstes prüfen lässt.
 */
export function uebersicht(datenbank: DatabaseSync, jahr?: number): Heizkostenuebersicht {
  const vermietung = mietverhaeltnisuebersicht(datenbank, jahr)
  const gezeigt = vermietung.jahr
  if (gezeigt === null) {
    return {
      jahr: null,
      jahre: vermietung.jahre,
      jeEinheit: [],
      summeCent: 0,
      offeneZeitraeume: 0,
      verwaisteBetraege: [],
    }
  }

  const erfasst = betraege(datenbank, gezeigt)
  const jeEinheit = vermietung.jeEinheit.map((zeile) =>
    heizkostenDerEinheit(zeile, gezeigt, erfasst),
  )

  const gezeigteZiele = new Set(
    jeEinheit.flatMap((zeile) => zeile.zeitraeume.map((zeitraum) => schluessel(zeitraum.ziel))),
  )

  return {
    jahr: gezeigt,
    jahre: vermietung.jahre,
    jeEinheit,
    summeCent: jeEinheit.reduce((summe, zeile) => summe + zeile.summeCent, 0),
    offeneZeitraeume: jeEinheit.reduce(
      (offen, zeile) => offen + zeile.zeitraeume.filter((zeitraum) => zeitraum.betragCent === null).length,
      0,
    ),
    verwaisteBetraege: [...erfasst]
      .filter(([kennzeichen]) => !gezeigteZiele.has(kennzeichen))
      .map(([, betrag]) => betrag),
  }
}

/**
 * Was auf einer Einheit abzurechnen ist: je Mietverhältnis ein Zeitraum und,
 * wenn Tage ohne Mieter bleiben, einer für die Einheit selbst.
 */
function heizkostenDerEinheit(
  zeile: Einheitsvermietung,
  jahr: number,
  erfasst: ReadonlyMap<string, VerwaisterHeizkostenbetrag>,
): Einheitsheizkosten {
  const betragZu = (ziel: Heizkostenziel): number | null =>
    erfasst.get(schluessel(ziel))?.betragCent ?? null

  const ausMietverhaeltnissen = zeile.mietverhaeltnisse.map((mietverhaeltnis): Heizkostenzeitraum => {
    const ziel = { art: 'mietverhaeltnis', mietverhaeltnisId: mietverhaeltnis.id } as const
    return {
      ziel,
      mieter: mietverhaeltnis.mieter,
      von: mietverhaeltnis.nutzungszeitraum.von,
      bis: mietverhaeltnis.nutzungszeitraum.bis,
      tage: mietverhaeltnis.nutzungszeitraum.tage,
      unterbrochen: false,
      betragCent: betragZu(ziel),
    }
  })

  const luecken = tageOhneMietverhaeltnis(zeile, jahr)
  const ziel = { art: 'einheit', einheitId: zeile.einheit.id } as const
  const ausDerEinheit: readonly Heizkostenzeitraum[] =
    luecken === null
      ? []
      : [{ ziel, mieter: null, ...luecken, betragCent: betragZu(ziel) }]

  const zeitraeume = [...ausMietverhaeltnissen, ...ausDerEinheit].sort((eine, andere) =>
    eine.von < andere.von ? -1 : eine.von > andere.von ? 1 : 0,
  )

  return {
    einheit: zeile.einheit,
    zeitraeume,
    summeCent: zeitraeume.reduce((summe, zeitraum) => summe + (zeitraum.betragCent ?? 0), 0),
  }
}

/**
 * Die Tage der Periode, an denen kein Mietverhältnis bestand — als ein
 * Zeitraum, oder `null`, wenn die Einheit durchgehend vermietet war.
 *
 * Liegen sie in mehreren Lücken, spannen `von` und `bis` sie ein und `tage`
 * zählt nur die Lücken selbst: der Eigentümer ist über das Jahr ein Nutzer,
 * und der Ablesedienst weist ihm einen Betrag aus und nicht einen je Lücke.
 */
function tageOhneMietverhaeltnis(
  zeile: Einheitsvermietung,
  jahr: number,
): {
  readonly von: string
  readonly bis: string
  readonly tage: number
  readonly unterbrochen: boolean
} | null {
  const [anfang, ende] = periodengrenzen(jahr)
  const belegt = [...zeile.mietverhaeltnisse]
    .map((mietverhaeltnis) => mietverhaeltnis.nutzungszeitraum)
    .sort((eine, andere) => (eine.von < andere.von ? -1 : eine.von > andere.von ? 1 : 0))

  const luecken: { von: string; bis: string }[] = []
  let offenAb = anfang

  for (const zeitraum of belegt) {
    // Überschneiden sich zwei Mietverhältnisse, ist der spätere schon vom
    // früheren mitgedeckt — dann rückt die Grenze nicht zurück.
    if (zeitraum.von > offenAb) luecken.push({ von: offenAb, bis: tagDavor(zeitraum.von) })
    if (zeitraum.bis >= offenAb) offenAb = tagDanach(zeitraum.bis)
  }
  if (offenAb <= ende) luecken.push({ von: offenAb, bis: ende })

  const erste = luecken[0]
  const letzte = luecken[luecken.length - 1]
  if (erste === undefined || letzte === undefined) return null

  return {
    von: erste.von,
    bis: letzte.bis,
    tage: luecken.reduce((summe, luecke) => summe + tage(luecke.von, luecke.bis), 0),
    unterbrochen: luecken.length > 1,
  }
}

/** Die erfassten Beträge der Periode, nach ihrem Ziel greifbar. */
function betraege(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<string, VerwaisterHeizkostenbetrag> {
  const zeilen = datenbank
    .prepare(
      'SELECT mietverhaeltnis_id, einheit_id, betrag_cent FROM heizkostenbetrag WHERE jahr = ?',
    )
    .all(jahr)

  return new Map(
    zeilen.map((zeile) => {
      const ziel: Heizkostenziel =
        zeile['mietverhaeltnis_id'] === null
          ? { art: 'einheit', einheitId: Number(zeile['einheit_id']) }
          : { art: 'mietverhaeltnis', mietverhaeltnisId: Number(zeile['mietverhaeltnis_id']) }
      return [schluessel(ziel), { ziel, betragCent: Number(zeile['betrag_cent']) }]
    }),
  )
}

/**
 * Der eine Text, an dem ein Ziel wiederzuerkennen ist — aus denselben beiden
 * Werten gebildet, unter denen es gespeichert liegt. Zwei Ziele sind dasselbe,
 * wenn ihre Zeile dieselbe wäre.
 */
function schluessel(ziel: Heizkostenziel): string {
  const [mietverhaeltnisId, einheitId] = spalten(ziel)
  return `${mietverhaeltnisId ?? ''}/${einheitId ?? ''}`
}

/** Die beiden Spaltenwerte, von denen genau einer gesetzt ist. */
function spalten(ziel: Heizkostenziel): readonly [number | null, number | null] {
  return ziel.art === 'mietverhaeltnis' ? [ziel.mietverhaeltnisId, null] : [null, ziel.einheitId]
}

/** Ein Ziel, das überhaupt eines ist — geprüft, bevor irgendetwas es benutzt. */
function pruefeZielform(ziel: Heizkostenziel): void {
  if (ziel?.art === 'mietverhaeltnis') {
    pruefeForm('Heizkostenbetrag', [
      ['ziel.mietverhaeltnisId', ziel.mietverhaeltnisId, 'ganzzahlAbNull'],
    ])
    return
  }
  if (ziel?.art === 'einheit') {
    pruefeForm('Heizkostenbetrag', [['ziel.einheitId', ziel.einheitId, 'ganzzahlAbNull']])
    return
  }

  throw new Eingabefehler('Heizkostenbetrag: unbrauchbare Angaben in ziel')
}

/**
 * Prüft, dass das Ziel ein Zeitraum ist, den es in dieser Periode gibt.
 *
 * Ein Betrag auf ein Mietverhältnis, das im fraglichen Jahr gar nicht bestand,
 * stünde in keiner Zeile — und wer ihn erfasst hat, hielte ihn für erfasst.
 * Ebenso für eine durchgehend vermietete Einheit: dort gibt es keine Tage, die
 * der Eigentümer genutzt hätte.
 *
 * Die Zeiträume kommen aus der Aufstellung selbst und nicht aus einer zweiten
 * Abfrage: erfassbar ist genau das, was dort eine Zeile hat, und zwei Regeln
 * dafür könnten voneinander abweichen.
 */
function pruefeZeitraum(datenbank: DatabaseSync, jahr: number, ziel: Heizkostenziel): void {
  if (ziel.art === 'einheit') pruefeEinheit(datenbank, ziel.einheitId, 'Heizkostenbetrag')

  const gezeigt = uebersicht(datenbank, jahr).jeEinheit.some((zeile) =>
    zeile.zeitraeume.some((zeitraum) => schluessel(zeitraum.ziel) === schluessel(ziel)),
  )
  if (gezeigt) return

  throw new Eingabefehler(
    ziel.art === 'mietverhaeltnis'
      ? `Heizkostenbetrag: das Mietverhältnis ${ziel.mietverhaeltnisId} bestand ${jahr} nicht.`
      : `Heizkostenbetrag: die Einheit ${ziel.einheitId} war ${jahr} durchgehend vermietet.`,
  )
}
