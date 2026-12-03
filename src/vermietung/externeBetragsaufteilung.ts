import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import {
  abgeschlosseneWirtschaftsperioden,
  kostenanteile,
  pruefeWirtschaftsperiode,
} from '../gemeinschaft/leseschnittstelle.ts'
import type {
  ExterneBetragsaufteilungEingabe,
  ExterneBetragsposition,
  ExterneBetragsstatus,
  ExterneBetragsuebersicht,
  ExterneHeizkostenUebernahmeEingabe,
  ExternerBetragJeNutzung,
  Einheit,
  Nutzungsziel,
  VerwaisteExterneBetragsposition,
} from './begriffe.ts'
import { uebersicht as heizkostenuebersicht } from './heizkosten.ts'

/**
 * Fertige Eurobeträge einer externen Abrechnung werden einer allgemeinen
 * Kostenart zugeordnet und auf alle Nutzungen der Einheit übernommen. Die
 * Gemeinschaft bleibt unverändert; ihre abgeschlossenen Einheitsbeträge sind
 * die Prüfsumme für die zweite Stufe.
 */
export function uebersicht(datenbank: DatabaseSync, jahr?: number): ExterneBetragsuebersicht {
  const jahre = abgeschlosseneWirtschaftsperioden(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null
  if (gezeigt === null) return { jahr: null, jahre, fassung: null, positionen: [], verwaiste: [] }

  pruefeWirtschaftsperiode(datenbank, gezeigt)
  if (!jahre.includes(gezeigt)) {
    return { jahr: gezeigt, jahre, fassung: null, positionen: [], verwaiste: [] }
  }

  const periode = kostenanteile(datenbank, gezeigt)
  const nutzungen = heizkostenuebersicht(datenbank, gezeigt)
  const nutzungenJeEinheit = new Map(
    nutzungen.jeEinheit.map((zeile) => [zeile.einheit.id, zeile.zeitraeume]),
  )
  const einheiten = new Map(nutzungen.jeEinheit.map((zeile) => [zeile.einheit.id, zeile.einheit]))
  const gespeichert = gespeichertePositionen(datenbank, gezeigt)
  const positionen: ExterneBetragsposition[] = periode.jeEinheit.flatMap((zeile) => {
    const einheit = einheiten.get(zeile.einheitId)
    if (einheit === undefined) throw new Error(`Einheit ${zeile.einheitId} fehlt in der Vermietungsauskunft`)
    const aktuelleNutzungen = nutzungenJeEinheit.get(zeile.einheitId) ?? []
    return zeile.anteile
      .filter((anteil) => anteil.kostenart.umlagefaehig)
      .map((anteil) =>
        bauePosition(
          gezeigt,
          einheit,
          zeile.einheitId,
          anteil.kostenart.id,
          anteil.kostenart.bezeichnung,
          anteil.schluessel,
          anteil.betragCent,
          aktuelleNutzungen,
          gespeichert,
        ),
      )
  })

  const aktuelleSchluessel = new Set(
    positionen.map((position) => positionsschluessel(position.jahr, position.kostenartId, position.einheit.id)),
  )
  const verwaiste: VerwaisteExterneBetragsposition[] = [...gespeichert.values()]
    .filter((eintrag) => !aktuelleSchluessel.has(positionsschluessel(gezeigt, eintrag.kostenartId, eintrag.einheitId)))
    .map((eintrag) => ({
      jahr: gezeigt,
      kostenartId: eintrag.kostenartId,
      einheitId: eintrag.einheitId,
      quelle: eintrag.quelle,
      betraege: eintrag.betraege,
    }))

  return { jahr: gezeigt, jahre, fassung: periode.fassung, positionen, verwaiste }
}

/** Speichert die zweite Stufe als Entwurf, auch wenn Beträge oder Quelle noch fehlen. */
export function festlegen(
  datenbank: DatabaseSync,
  eingabe: ExterneBetragsaufteilungEingabe,
): ExterneBetragsuebersicht {
  pruefeForm('Externe Beträge', [
    ['jahr', eingabe?.jahr, 'ganzzahlAbNull'],
    ['kostenartId', eingabe?.kostenartId, 'ganzzahlAbNull'],
    ['einheitId', eingabe?.einheitId, 'ganzzahlAbNull'],
  ])
  pruefeWirtschaftsperiode(datenbank, eingabe.jahr)
  const periode = kostenanteile(datenbank, eingabe.jahr)
  pruefePosition(periode, eingabe.kostenartId, eingabe.einheitId)
  const nutzungen = heizkostenuebersicht(datenbank, eingabe.jahr).jeEinheit.find(
    (zeile) => zeile.einheit.id === eingabe.einheitId,
  )?.zeitraeume
  if (nutzungen === undefined) throw new Eingabefehler('Externe Beträge: die Einheit gehört nicht zur Periode.')
  pruefeEingabe(eingabe)

  datenbank.exec('BEGIN')
  try {
    speicherePosition(datenbank, eingabe, false)
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    throw fehler
  }
  return uebersicht(datenbank, eingabe.jahr)
}

/**
 * Übernimmt alte Heizkostenbeträge erst nach einer bewussten Zuordnung zu
 * genau einer allgemeinen Kostenart. Die alten Zeilen bleiben als Quelle
 * erhalten; die neue Zuordnung wird nicht zusätzlich zum alten Heizkostenblock
 * abgerechnet.
 */
export function heizkostenUebernehmen(
  datenbank: DatabaseSync,
  eingabe: ExterneHeizkostenUebernahmeEingabe,
): ExterneBetragsuebersicht {
  pruefeForm('Übernahme alter Heizkosten', [
    ['jahr', eingabe?.jahr, 'ganzzahlAbNull'],
    ['kostenartId', eingabe?.kostenartId, 'ganzzahlAbNull'],
    ['einheitId', eingabe?.einheitId, 'ganzzahlAbNull'],
  ])
  pruefeWirtschaftsperiode(datenbank, eingabe.jahr)
  const periode = kostenanteile(datenbank, eingabe.jahr)
  pruefePosition(periode, eingabe.kostenartId, eingabe.einheitId)
  if (typeof eingabe.quelle !== 'string' || eingabe.quelle.trim() === '') {
    throw new Eingabefehler('Übernahme alter Heizkosten: bitte die externe Abrechnung als Quelle benennen.')
  }

  const vorhandeneZuordnung = datenbank
    .prepare(
      `SELECT kostenart_id FROM vermietungs_heizkosten_uebernahme
       WHERE jahr = ? AND einheit_id = ?`,
    )
    .get(eingabe.jahr, eingabe.einheitId)
  if (vorhandeneZuordnung !== undefined) {
    if (Number(vorhandeneZuordnung['kostenart_id']) !== eingabe.kostenartId) {
      throw new Eingabefehler(
        'Übernahme alter Heizkosten: diese Einheit ist bereits einer anderen Kostenart zugeordnet.',
      )
    }
    return uebersicht(datenbank, eingabe.jahr)
  }

  const alteZeile = heizkostenuebersicht(datenbank, eingabe.jahr).jeEinheit.find(
    (zeile) => zeile.einheit.id === eingabe.einheitId,
  )
  if (alteZeile === undefined || !alteBetragVorhanden(datenbank, eingabe.jahr, eingabe.einheitId)) {
    throw new Eingabefehler('Übernahme alter Heizkosten: für diese Einheit sind keine alten Beträge vorhanden.')
  }

  const neueEingabe: ExterneBetragsaufteilungEingabe = {
    ...eingabe,
    quelle: eingabe.quelle.trim(),
    betraege: alteZeile.zeitraeume.map(({ ziel, betragCent }) => ({ ziel, betragCent })),
  }
  pruefeEingabe(neueEingabe)

  datenbank.exec('BEGIN')
  try {
    const bereitsErfasst = datenbank
      .prepare(
        `SELECT 1 FROM vermietungs_externe_position
         WHERE jahr = ? AND kostenart_id = ? AND einheit_id = ?`,
      )
      .get(eingabe.jahr, eingabe.kostenartId, eingabe.einheitId)
    if (bereitsErfasst !== undefined) {
      throw new Eingabefehler(
        'Übernahme alter Heizkosten: für diese Kostenart sind bereits externe Beträge erfasst. ' +
          'Prüfen Sie sie zuerst im gemeinsamen Eingabeweg.',
      )
    }
    speicherePosition(datenbank, neueEingabe, true)
    datenbank
      .prepare(
        `INSERT INTO vermietungs_heizkosten_uebernahme (jahr, einheit_id, kostenart_id)
         VALUES (?, ?, ?)`,
      )
      .run(eingabe.jahr, eingabe.einheitId, eingabe.kostenartId)
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    throw fehler
  }
  return uebersicht(datenbank, eingabe.jahr)
}

/** Löscht eine externe Zuordnung ausdrücklich; die alten Heizkostenzeilen bleiben erhalten. */
export function entfernen(
  datenbank: DatabaseSync,
  jahr: number,
  kostenartId: number,
  einheitId: number,
): ExterneBetragsuebersicht {
  pruefeForm('Externe Beträge', [
    ['jahr', jahr, 'ganzzahlAbNull'],
    ['kostenartId', kostenartId, 'ganzzahlAbNull'],
    ['einheitId', einheitId, 'ganzzahlAbNull'],
  ])
  pruefeWirtschaftsperiode(datenbank, jahr)
  datenbank
    .prepare(
      `DELETE FROM vermietungs_externe_position
       WHERE jahr = ? AND kostenart_id = ? AND einheit_id = ?`,
    )
    .run(jahr, kostenartId, einheitId)
  datenbank
    .prepare(
      `DELETE FROM vermietungs_heizkosten_uebernahme
       WHERE jahr = ? AND kostenart_id = ? AND einheit_id = ?`,
    )
    .run(jahr, kostenartId, einheitId)
  return uebersicht(datenbank, jahr)
}

/** Ob alte Heizkosten für diese Einheit in den neuen Kostenweg übernommen wurden. */
export function alteHeizkostenUebernommen(
  datenbank: DatabaseSync,
  jahr: number,
  einheitId: number,
): boolean {
  return (
    datenbank
      .prepare(
        `SELECT 1 FROM vermietungs_heizkosten_uebernahme
         WHERE jahr = ? AND einheit_id = ?`,
      )
      .get(jahr, einheitId) !== undefined
  )
}

type Kostenanteile = ReturnType<typeof kostenanteile>
type GespeichertePosition = {
  readonly kostenartId: number
  readonly einheitId: number
  readonly quelle: string
  readonly alteHeizkostenUebernommen: boolean
  readonly betraege: readonly { readonly ziel: Nutzungsziel; readonly betragCent: number | null }[]
}

function bauePosition(
  jahr: number,
  einheit: Einheit,
  einheitId: number,
  kostenartId: number,
  bezeichnung: string,
  schluessel: ReturnType<typeof kostenanteile>['jeEinheit'][number]['anteile'][number]['schluessel'],
  einheitsbetragCent: number,
  nutzungen: ReturnType<typeof heizkostenuebersicht>['jeEinheit'][number]['zeitraeume'],
  gespeichert: ReadonlyMap<string, GespeichertePosition>,
): ExterneBetragsposition {
  const key = positionsschluessel(jahr, kostenartId, einheitId)
  const position = gespeichert.get(key)
  const alleBetraege = [...gespeichert.values()].filter((eintrag) => eintrag.kostenartId === kostenartId)
  const aktuelleZiele = new Set(nutzungen.map((nutzung) => zielschluessel(nutzung.ziel)))
  const nachZiel = new Map(
    (position?.betraege ?? []).map((eintrag) => [zielschluessel(eintrag.ziel), eintrag]),
  )
  const widerspruechlicheBetraege = alleBetraege.flatMap((eintrag) =>
    eintrag.betraege
      .filter((betrag) =>
        eintrag.einheitId === einheitId
          ? !aktuelleZiele.has(zielschluessel(betrag.ziel))
          : aktuelleZiele.has(zielschluessel(betrag.ziel)),
      )
      .map((betrag) => ({
        ...betrag,
        zugeordnetZuEinheitId: eintrag.einheitId,
      })),
  )

  const pruefBetrag = nutzungen.map((nutzung) => nachZiel.get(zielschluessel(nutzung.ziel)))
  const vollstaendig = pruefBetrag.every((eintrag) => eintrag !== undefined && eintrag.betragCent !== null)
  const summe = (position?.betraege ?? []).reduce(
    (summe, eintrag) => summe + BigInt(eintrag.betragCent ?? 0),
    0n,
  )
  const sichereSumme = summe <= BigInt(Number.MAX_SAFE_INTEGER) && summe >= BigInt(Number.MIN_SAFE_INTEGER)
  const status: ExterneBetragsstatus =
    position === undefined
      ? 'nicht-erfasst'
      : widerspruechlicheBetraege.length > 0
        ? 'nutzung-widerspruechlich'
        : !vollstaendig
          ? 'betraege-fehlen'
          : position.quelle.trim() === ''
            ? 'quelle-fehlt'
            : !sichereSumme
              ? 'summe-zu-gross'
              : -Number(summe) !== einheitsbetragCent
                ? 'summe-weicht-ab'
                : 'vollstaendig'

  return {
    jahr,
    einheit,
    kostenartId,
    bezeichnung,
    schluessel,
    einheitsbetragCent,
    quelle: position?.quelle ?? null,
    status,
    summeCent: position !== undefined && sichereSumme ? Number(summe) : null,
    nutzungen: nutzungen.map((nutzung): ExternerBetragJeNutzung => {
      const betrag = nachZiel.get(zielschluessel(nutzung.ziel))
      return {
        ...nutzung,
        betragCent: betrag?.betragCent ?? null,
      }
    }),
    widerspruechlicheBetraege,
    alteHeizkostenUebernommen: position?.alteHeizkostenUebernommen ?? false,
  }
}

function pruefePosition(periode: Kostenanteile, kostenartId: number, einheitId: number): void {
  const anteil = periode.jeEinheit
    .find((zeile) => zeile.einheitId === einheitId)
    ?.anteile.find((eintrag) => eintrag.kostenart.id === kostenartId)
  if (anteil === undefined || !anteil.kostenart.umlagefaehig) {
    throw new Eingabefehler(
      'Externe Beträge: die allgemeine Kostenposition gehört nicht zu dieser Einheit oder ist nicht umlagefähig.',
    )
  }
}

function pruefeEingabe(eingabe: ExterneBetragsaufteilungEingabe): void {
  if (typeof eingabe.quelle !== 'string') {
    throw new Eingabefehler('Externe Beträge: die Quelle muss Text sein.')
  }
  if (!Array.isArray(eingabe.betraege)) {
    throw new Eingabefehler('Externe Beträge: erwartet werden Eurobeträge je Nutzung.')
  }
  const ziele = new Set<string>()
  for (const eintrag of eingabe.betraege) {
    pruefeNutzungsziel(eintrag?.ziel)
    const key = zielschluessel(eintrag.ziel)
    if (ziele.has(key)) throw new Eingabefehler('Externe Beträge: eine Nutzung darf nur einmal vorkommen.')
    ziele.add(key)
    if (eintrag.betragCent !== null) {
      pruefeForm('Externe Beträge', [['betragCent', eintrag.betragCent, 'ganzzahl']])
    }
  }
}

function speicherePosition(
  datenbank: DatabaseSync,
  eingabe: ExterneBetragsaufteilungEingabe,
  alteHeizkostenUebernommen: boolean,
): void {
  datenbank
    .prepare(
      `INSERT INTO vermietungs_externe_position
         (jahr, kostenart_id, einheit_id, quelle, alte_heizkosten_uebernommen)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (jahr, kostenart_id, einheit_id)
       DO UPDATE SET quelle = excluded.quelle,
         alte_heizkosten_uebernommen = MAX(
           vermietungs_externe_position.alte_heizkosten_uebernommen,
           excluded.alte_heizkosten_uebernommen
         )`,
    )
    .run(
      eingabe.jahr,
      eingabe.kostenartId,
      eingabe.einheitId,
      eingabe.quelle.trim(),
      alteHeizkostenUebernommen ? 1 : 0,
    )
  datenbank
    .prepare(
      `DELETE FROM vermietungs_externer_betrag
       WHERE jahr = ? AND kostenart_id = ? AND einheit_id = ?`,
    )
    .run(eingabe.jahr, eingabe.kostenartId, eingabe.einheitId)
  const einfuegen = datenbank.prepare(
    `INSERT INTO vermietungs_externer_betrag
       (jahr, kostenart_id, einheit_id, mietverhaeltnis_id, ziel_einheit_id, betrag_cent)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
  for (const betrag of eingabe.betraege) {
    einfuegen.run(
      eingabe.jahr,
      eingabe.kostenartId,
      eingabe.einheitId,
      betrag.ziel.art === 'mietverhaeltnis' ? betrag.ziel.mietverhaeltnisId : null,
      betrag.ziel.art === 'einheit' ? betrag.ziel.einheitId : null,
      betrag.betragCent,
    )
  }
}

function gespeichertePositionen(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<string, GespeichertePosition> {
  const betraege = new Map<string, { ziel: Nutzungsziel; betragCent: number | null }[]>()
  for (const zeile of datenbank
    .prepare(
      `SELECT kostenart_id, einheit_id, mietverhaeltnis_id, ziel_einheit_id, betrag_cent
       FROM vermietungs_externer_betrag WHERE jahr = ?`,
    )
    .all(jahr)) {
    const key = positionsschluessel(jahr, Number(zeile['kostenart_id']), Number(zeile['einheit_id']))
    const liste = betraege.get(key) ?? []
    liste.push({
      ziel:
        zeile['mietverhaeltnis_id'] === null
          ? { art: 'einheit', einheitId: Number(zeile['ziel_einheit_id']) }
          : { art: 'mietverhaeltnis', mietverhaeltnisId: Number(zeile['mietverhaeltnis_id']) },
      betragCent: zeile['betrag_cent'] === null ? null : Number(zeile['betrag_cent']),
    })
    betraege.set(key, liste)
  }
  const positionen = new Map<string, GespeichertePosition>()
  for (const zeile of datenbank
    .prepare(
      `SELECT kostenart_id, einheit_id, quelle, alte_heizkosten_uebernommen
       FROM vermietungs_externe_position WHERE jahr = ?`,
    )
    .all(jahr)) {
    const kostenartId = Number(zeile['kostenart_id'])
    const einheitId = Number(zeile['einheit_id'])
    const key = positionsschluessel(jahr, kostenartId, einheitId)
    positionen.set(key, {
      kostenartId,
      einheitId,
      quelle: String(zeile['quelle']),
      alteHeizkostenUebernommen: Number(zeile['alte_heizkosten_uebernommen']) === 1,
      betraege: betraege.get(key) ?? [],
    })
  }
  return positionen
}

function alteBetragVorhanden(datenbank: DatabaseSync, jahr: number, einheitId: number): boolean {
  return (
    datenbank
      .prepare(
        `SELECT 1 FROM heizkostenbetrag
         WHERE jahr = ? AND einheit_id = ? OR jahr = ? AND mietverhaeltnis_id IN (
           SELECT id FROM mietverhaeltnis WHERE einheit_id = ?
         ) LIMIT 1`,
      )
      .get(jahr, einheitId, jahr, einheitId) !== undefined
  )
}

function pruefeNutzungsziel(ziel: Nutzungsziel): void {
  if (ziel?.art === 'mietverhaeltnis') {
    pruefeForm('Externe Beträge', [['ziel.mietverhaeltnisId', ziel.mietverhaeltnisId, 'ganzzahlAbNull']])
    return
  }
  if (ziel?.art === 'einheit') {
    pruefeForm('Externe Beträge', [['ziel.einheitId', ziel.einheitId, 'ganzzahlAbNull']])
    return
  }
  throw new Eingabefehler('Externe Beträge: unbrauchbare Angaben im Nutzungsziel.')
}

function positionsschluessel(jahr: number, kostenartId: number, einheitId: number): string {
  return `${jahr}/${kostenartId}/${einheitId}`
}

function zielschluessel(ziel: Nutzungsziel): string {
  return ziel.art === 'mietverhaeltnis'
    ? `mietverhaeltnis/${ziel.mietverhaeltnisId}`
    : `einheit/${ziel.einheitId}`
}
