import type { DatabaseSync } from 'node:sqlite'

import { leseDezimalmenge } from '../eingaben/dezimal.ts'
import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import {
  abgeschlosseneWirtschaftsperioden,
  kostenanteile,
  pruefeWirtschaftsperiode,
} from '../gemeinschaft/leseschnittstelle.ts'
import { verteile } from '../rechnen/verteilung.ts'
import type {
  Abrechnungsnutzung,
  Verbrauchsaufteilungsstatus,
  Verbrauchsaufteilungsuebersicht,
  VerbrauchsmengeJeNutzung,
  VerbrauchspositionAufteilung,
  VerbrauchsmengenEingabe,
  Nutzungsziel,
  WiderspruechlicheVerbrauchsmenge,
} from './begriffe.ts'
import { uebersicht as heizkostenuebersicht } from './heizkosten.ts'

/**
 * Die Mengenverteilung innerhalb einer vermieteten Einheit. Sie beginnt mit
 * den eingefrorenen Kostenanteilen der Gemeinschaft und verteilt genau deren
 * Einheitsbetrag auf die Nutzungen weiter. Die Gemeinschaft erfährt nichts von
 * diesen Eingaben.
 */
export function uebersicht(
  datenbank: DatabaseSync,
  jahr?: number,
): Verbrauchsaufteilungsuebersicht {
  const jahre = abgeschlosseneWirtschaftsperioden(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null

  if (gezeigt === null) {
    return { jahr: null, jahre, fassung: null, abgeschlossen: false, jeEinheit: [] }
  }

  pruefeWirtschaftsperiode(datenbank, gezeigt)
  if (!jahre.includes(gezeigt)) {
    return { jahr: gezeigt, jahre, fassung: null, abgeschlossen: false, jeEinheit: [] }
  }

  const periode = kostenanteile(datenbank, gezeigt)
  const nutzungen = heizkostenuebersicht(datenbank, gezeigt)
  const anteileJeEinheit = new Map(
    periode.jeEinheit.map((zeile) => [zeile.einheitId, zeile.anteile]),
  )

  return {
    jahr: gezeigt,
    jahre,
    fassung: periode.fassung,
    abgeschlossen: true,
    jeEinheit: nutzungen.jeEinheit.map((zeile) => {
      const aktuelleNutzungen = zeile.zeitraeume.map(
        ({ ziel, mieter, von, bis, tage, unterbrochen }) => ({
          ziel,
          mieter,
          von,
          bis,
          tage,
          unterbrochen,
        }),
      )
      const anteile = anteileJeEinheit.get(zeile.einheit.id) ?? []
      const positionen = anteile
        .filter((anteil) => anteil.schluessel === 'verbrauch')
        .map((anteil) =>
          aufteilungLesen(
            datenbank,
            gezeigt,
            zeile.einheit.id,
            aktuelleNutzungen,
            anteil,
          ),
        )

      return { einheit: zeile.einheit, nutzungen: aktuelleNutzungen, positionen }
    }),
  }
}

/**
 * Ersetzt die erfassten Nutzungsmengen einer Kostenart auf einer Einheit.
 * Leere Mengen bleiben offen. Ziele, die inzwischen nicht mehr zu einer
 * Nutzung passen, werden gespeichert und beim erneuten Lesen als
 * widersprüchlich ausgewiesen, statt still zu verschwinden.
 */
export function festlegen(
  datenbank: DatabaseSync,
  eingabe: VerbrauchsmengenEingabe,
): Verbrauchsaufteilungsuebersicht {
  pruefeForm('Verbrauchsmengen', [
    ['jahr', eingabe?.jahr, 'ganzzahlAbNull'],
    ['kostenartId', eingabe?.kostenartId, 'ganzzahlAbNull'],
    ['einheitId', eingabe?.einheitId, 'ganzzahlAbNull'],
  ])
  pruefeWirtschaftsperiode(datenbank, eingabe.jahr)

  const periode = kostenanteile(datenbank, eingabe.jahr)
  const einheit = periode.jeEinheit.find((zeile) => zeile.einheitId === eingabe.einheitId)
  const kostenanteil = einheit?.anteile.find(
    (anteil) => anteil.kostenart.id === eingabe.kostenartId,
  )
  const verbrauchsgrundlage = kostenanteil?.verbrauch
  if (kostenanteil?.schluessel !== 'verbrauch' || verbrauchsgrundlage === undefined) {
    throw new Eingabefehler(
      'Verbrauchsmengen: die Kostenart gehört in dieser Fassung nicht zu dieser Einheit.',
    )
  }

  if (!Array.isArray(eingabe.mengen)) {
    throw new Eingabefehler('Verbrauchsmengen: erwartet wird eine Menge je Nutzung.')
  }

  const ziele = new Set<string>()
  const mengen = eingabe.mengen.map((eintrag) => {
    pruefeNutzungsziel(eintrag?.ziel)
    const kennzeichen = zielschluessel(eintrag.ziel)
    if (ziele.has(kennzeichen)) {
      throw new Eingabefehler('Verbrauchsmengen: eine Nutzung darf nur einmal vorkommen.')
    }
    ziele.add(kennzeichen)

    if (eintrag.menge === null) return { ziel: eintrag.ziel, skaliert: null }
    if (typeof eintrag.menge !== 'string') {
      throw new Eingabefehler('Verbrauchsmengen: jede Menge muss eine Dezimalzahl oder leer sein.')
    }
    const gelesen = leseDezimalmenge(eintrag.menge, verbrauchsgrundlage.dezimalstellen)
    if (gelesen.fehler !== null) {
      throw new Eingabefehler(meldetDezimalfehler(gelesen.fehler, verbrauchsgrundlage.dezimalstellen))
    }
    return { ziel: eintrag.ziel, skaliert: gelesen.menge }
  })

  const gesamt = mengen.reduce((summe, eintrag) => summe + BigInt(eintrag.skaliert ?? 0), 0n)
  if (gesamt > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Eingabefehler('Verbrauchsmengen: die Summe ist zu groß, um sie zuverlässig zu verteilen.')
  }

  datenbank.exec('BEGIN')
  try {
    datenbank
      .prepare(
        `DELETE FROM vermietungs_verbrauchsmenge
         WHERE jahr = ? AND kostenart_id = ? AND einheit_id = ?`,
      )
      .run(eingabe.jahr, eingabe.kostenartId, eingabe.einheitId)

    const einfuegen = datenbank.prepare(
      `INSERT INTO vermietungs_verbrauchsmenge (
         jahr, kostenart_id, einheit_id, mietverhaeltnis_id, ziel_einheit_id, menge
       ) VALUES (?, ?, ?, ?, ?, ?)`,
    )
    for (const eintrag of mengen) {
      if (eintrag.skaliert === null) continue
      const zielMietverhaeltnisId =
        eintrag.ziel.art === 'mietverhaeltnis' ? eintrag.ziel.mietverhaeltnisId : null
      const zielEinheitId = eintrag.ziel.art === 'einheit' ? eintrag.ziel.einheitId : null
      einfuegen.run(
        eingabe.jahr,
        eingabe.kostenartId,
        eingabe.einheitId,
        zielMietverhaeltnisId,
        zielEinheitId,
        eintrag.skaliert,
      )
    }
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    throw fehler
  }

  return uebersicht(datenbank, eingabe.jahr)
}

type Kostenanteil = ReturnType<typeof kostenanteile>['jeEinheit'][number]['anteile'][number]

type GespeicherteMenge = {
  readonly einheitId: number
  readonly ziel: Nutzungsziel
  readonly skaliert: number | null
}

function aufteilungLesen(
  datenbank: DatabaseSync,
  jahr: number,
  einheitId: number,
  nutzungen: readonly Abrechnungsnutzung[],
  anteil: Kostenanteil,
): VerbrauchspositionAufteilung {
  const grundlage = anteil.verbrauch
  const masseinheit = grundlage?.masseinheit ?? ''
  const dezimalstellen = grundlage?.dezimalstellen ?? 0
  const jahresmenge = grundlage?.menge ?? null
  const einheitlicheMenge = jahresmenge === null
    ? null
    : leseDezimalmenge(jahresmenge, dezimalstellen).menge
  const gespeichert = gespeicherteMengen(datenbank, jahr, anteil.kostenart.id)
  const nachZiel = new Map(gespeichert.map((eintrag) => [zielschluessel(eintrag.ziel), eintrag]))
  const aktuelleZiele = new Set(nutzungen.map((nutzung) => zielschluessel(nutzung.ziel)))
  const einheitlicheZeitraumnutzung =
    nutzungen.length === 1 &&
    nutzungen[0]?.von === `${jahr}-01-01` &&
    nutzungen[0]?.bis === `${jahr}-12-31`

  const widerspruechlicheMengen: WiderspruechlicheVerbrauchsmenge[] = gespeichert
    .filter((eintrag) =>
      eintrag.einheitId === einheitId
        ? !aktuelleZiele.has(zielschluessel(eintrag.ziel))
        : aktuelleZiele.has(zielschluessel(eintrag.ziel)),
    )
    .map((eintrag) => ({
      ziel: eintrag.ziel,
      menge:
        eintrag.skaliert === null
          ? null
          : formatiereMenge(eintrag.skaliert, dezimalstellen),
      zugeordnetZuEinheitId: eintrag.einheitId,
    }))

  const nutzungsMengen = nutzungen.map((nutzung): VerbrauchsmengeJeNutzung => {
    const vorhandeneMenge = nachZiel.get(zielschluessel(nutzung.ziel))
    const istRichtigZugeordnet = vorhandeneMenge?.einheitId === einheitId
    const uebernehmbareJahresmenge =
      vorhandeneMenge === undefined && einheitlicheZeitraumnutzung && einheitlicheMenge !== null
    const skaliert = istRichtigZugeordnet
      ? vorhandeneMenge.skaliert
      : uebernehmbareJahresmenge
        ? einheitlicheMenge
        : null
    const herkunft = istRichtigZugeordnet
      ? skaliert === null ? 'fehlt' : 'erfasst'
      : uebernehmbareJahresmenge
        ? 'jahresmenge'
        : 'fehlt'

    return {
      ...nutzung,
      menge: skaliert === null ? null : formatiereMenge(skaliert, dezimalstellen),
      herkunft,
      betragCent: null,
    }
  })

  const skaliertNutzungen = nutzungsMengen.map((nutzung) =>
    nutzung.menge === null ? null : leseDezimalmenge(nutzung.menge, dezimalstellen).menge,
  )
  const vollstaendigeMengen = skaliertNutzungen.every((menge) => menge !== null)
  const summe = vollstaendigeMengen
    ? skaliertNutzungen.reduce((summe, menge) => summe + BigInt(menge ?? 0), 0n)
    : null
  const sichereSumme = summe !== null && summe <= BigInt(Number.MAX_SAFE_INTEGER)
  const summeNutzungsmengen = sichereSumme ? formatiereMenge(summe!, dezimalstellen) : null

  let status: Verbrauchsaufteilungsstatus
  if (widerspruechlicheMengen.length > 0) {
    status = 'nutzung-widerspruechlich'
  } else if (summe !== null && !sichereSumme) {
    status = 'summe-zu-gross'
  } else if (summe !== null && (einheitlicheMenge === null || summe !== BigInt(einheitlicheMenge))) {
    status = 'summe-weicht-ab'
  } else if (!vollstaendigeMengen && anteil.betragCent !== 0) {
    status = 'mengen-fehlen'
  } else if (summe === 0n && anteil.betragCent !== 0) {
    status = 'ohne-verteilbare-menge'
  } else {
    status = 'vollstaendig'
  }

  const centAnteile =
    status === 'vollstaendig'
      ? anteil.betragCent === 0
        ? nutzungsMengen.map(() => 0)
        : verteile(anteil.betragCent, skaliertNutzungen as number[]) ?? null
      : null

  return {
    kostenartId: anteil.kostenart.id,
    bezeichnung: anteil.kostenart.bezeichnung,
    einheitsbetragCent: anteil.betragCent,
    masseinheit,
    dezimalstellen,
    einheitsmenge: jahresmenge,
    gesamtmenge: grundlage?.gesamtmenge ?? null,
    summeNutzungsmengen,
    status,
    nutzungen: nutzungsMengen.map((nutzung, stelle) => ({
      ...nutzung,
      betragCent: centAnteile?.[stelle] ?? null,
      ...(status === 'vollstaendig' && nutzung.menge === null
        ? { herkunft: 'nicht-erforderlich' as const }
        : {}),
    })),
    widerspruechlicheMengen,
  }
}

function gespeicherteMengen(
  datenbank: DatabaseSync,
  jahr: number,
  kostenartId: number,
): readonly GespeicherteMenge[] {
  return datenbank
    .prepare(
      `SELECT einheit_id, mietverhaeltnis_id, ziel_einheit_id, menge
       FROM vermietungs_verbrauchsmenge
       WHERE jahr = ? AND kostenart_id = ?`,
    )
    .all(jahr, kostenartId)
    .map((zeile) => ({
      einheitId: Number(zeile['einheit_id']),
      ziel:
        zeile['mietverhaeltnis_id'] === null
          ? { art: 'einheit', einheitId: Number(zeile['ziel_einheit_id']) }
          : { art: 'mietverhaeltnis', mietverhaeltnisId: Number(zeile['mietverhaeltnis_id']) },
      skaliert: zeile['menge'] === null ? null : Number(zeile['menge']),
    }))
}

function pruefeNutzungsziel(ziel: Nutzungsziel): void {
  if (ziel?.art === 'mietverhaeltnis') {
    pruefeForm('Verbrauchsmengen', [
      ['ziel.mietverhaeltnisId', ziel.mietverhaeltnisId, 'ganzzahlAbNull'],
    ])
    return
  }
  if (ziel?.art === 'einheit') {
    pruefeForm('Verbrauchsmengen', [['ziel.einheitId', ziel.einheitId, 'ganzzahlAbNull']])
    return
  }
  throw new Eingabefehler('Verbrauchsmengen: unbrauchbare Angaben im Nutzungsziel.')
}

function zielschluessel(ziel: Nutzungsziel): string {
  return ziel.art === 'mietverhaeltnis'
    ? `mietverhaeltnis/${ziel.mietverhaeltnisId}`
    : `einheit/${ziel.einheitId}`
}

function formatiereMenge(menge: number | bigint, dezimalstellen: number): string {
  const wert = BigInt(menge)
  if (dezimalstellen === 0) return String(wert)
  const skala = 10n ** BigInt(dezimalstellen)
  const ganz = wert / skala
  const nachkomma = String(wert % skala).padStart(dezimalstellen, '0')
  return `${ganz},${nachkomma}`
}

function meldetDezimalfehler(
  fehler: 'ungueltig' | 'zu-genau' | 'zu-gross',
  dezimalstellen: number,
): string {
  if (fehler === 'zu-genau') return `Höchstens ${dezimalstellen} Nachkommastellen eingeben.`
  if (fehler === 'zu-gross') return 'Die Menge ist zu groß, um sie zuverlässig zu verteilen.'
  return 'Nicht negative Dezimalzahl ohne Tausendertrennzeichen eingeben.'
}
