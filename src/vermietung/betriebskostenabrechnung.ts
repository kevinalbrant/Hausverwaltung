import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import {
  abgeschlosseneWirtschaftsperioden,
  kostenanteile,
  type Einheitskostenanteil,
  type Kostenanteile,
} from '../gemeinschaft/leseschnittstelle.ts'
import { verteile } from '../rechnen/verteilung.ts'
import type {
  Abrechnungsposition,
  Betriebskostenabrechnung,
  Betriebskostenuebersicht,
  Einheitsheizkosten,
  Einheitsverbrauchsaufteilung,
  ErfassteVorauszahlung,
  ExterneBetragsposition,
  Periodenmietverhaeltnis,
  Vorauszahlungsangabe,
  Ueberschneidung,
} from './begriffe.ts'
import { uebersicht as heizkostenuebersicht } from './heizkosten.ts'
import { uebersicht as externeBetragsuebersicht } from './externeBetragsaufteilung.ts'
import { monate, tage } from './kalender.ts'
import { uebersicht as mietverhaeltnisuebersicht } from './mietverhaeltnisse.ts'
import * as ausgabestaende from './betriebskostenAusgabestaende.ts'
import { erfasste as erfassteVorauszahlungen, schluessel } from './vorauszahlungen.ts'
import { uebersicht as verbrauchsaufteilungsuebersicht } from './verbrauchsaufteilung.ts'

/**
 * Das rechnende Herz der Vermieterseite: was ein Mieter für eine
 * Wirtschaftsperiode schuldet oder zurückbekommt.
 *
 * Der Weg ist **kaskadiert** (ADR-0002). Die Gemeinschaft hat die Kosten
 * bereits auf die Einheit verteilt; dieses Modul reicht diesen Einheitsbetrag
 * weiter und rechnet den Mieteranteil nie aus einer Gesamtsumme. Nur so lassen
 * sich Jahresabrechnung und Betriebskostenabrechnung gegeneinander prüfen: der
 * Einheitsbetrag steht in beiden, und er steht dort als dieselbe Zahl.
 *
 * Nicht verbrauchsabhängige Kosten werden **tagesanteilig** auf alle Nutzungen
 * der Einheit verteilt, einschließlich der Tage ohne Mietverhältnis, die dem
 * Eigentümer zufallen. Bei direkten Verbrauchskosten sind die erfassten Mengen
 * aller Nutzungen die Gewichte; ihre Summe wird gegen den eingefrorenen
 * Jahresverbrauch der Einheit geprüft. Eine vollständige externe
 * Eurobetragsaufteilung ersetzt die zweite Verteilung für ihre Kostenart und
 * Einheit; einschließlich der Eigentümernutzung muss sie genau zum
 * Einheitsbetrag passen. Die Berechnung verwendet überall dieselbe
 * centgenaue Verteilungsfunktion.
 *
 * Diese Nutzungen sind dieselben, an denen die Heizkostenbeträge hängen — und
 * sie kommen deshalb aus derselben Aufstellung (`heizkosten.ts`) statt aus
 * einer zweiten Rechnung, die von ihr abweichen könnte.
 */

/**
 * Die Betriebskostenabrechnungen einer abgeschlossenen Periode, je
 * Mietverhältnis.
 *
 * Ohne Jahresangabe die jüngste abgeschlossene Periode; ohne jede abgeschlossene
 * eine leere Auskunft, die die Oberfläche anzeigen kann. Ein Jahr, das offen
 * oder unbekannt ist, ist ein `Eingabefehler` — die Grenze zur Gemeinschaft
 * lässt keine vorläufigen Zahlen hinüber.
 */
export function uebersicht(datenbank: DatabaseSync, jahr?: number): Betriebskostenuebersicht {
  const jahre = abgeschlosseneWirtschaftsperioden(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null

  if (gezeigt === null) {
    return {
      jahr: null,
      jahre,
      fassung: null,
      abrechnungen: [],
      offeneHeizkosten: 0,
      offeneVerbrauchsabrechnungen: 0,
      offeneExterneBetragsabrechnungen: 0,
      ausgabestaende: [],
      ueberschneidungen: [],
      verwaisteVorauszahlungen: [],
    }
  }

  // Der erste Griff über die Grenze prüft zugleich, dass es die Periode gibt
  // und dass sie abgeschlossen ist.
  const anteile = kostenanteile(datenbank, gezeigt)
  const heizkosten = heizkostenuebersicht(datenbank, gezeigt)
  const externe = externeBetragsuebersicht(datenbank, gezeigt)
  const vermietung = mietverhaeltnisuebersicht(datenbank, gezeigt)
  const verbrauch = verbrauchsaufteilungsuebersicht(datenbank, gezeigt)

  const jeEinheit = new Map(anteile.jeEinheit.map((zeile) => [zeile.einheitId, zeile.anteile]))
  const mietverhaeltnisse = new Map(
    vermietung.jeEinheit.flatMap((zeile) =>
      zeile.mietverhaeltnisse.map((mietverhaeltnis) => [mietverhaeltnis.id, mietverhaeltnis] as const),
    ),
  )

  const geleistet = erfassteVorauszahlungen(datenbank, gezeigt)

  const externeJeEinheit = new Map<number, ExterneBetragsposition[]>()
  for (const position of externe.positionen) {
    const liste = externeJeEinheit.get(position.einheit.id) ?? []
    liste.push(position)
    externeJeEinheit.set(position.einheit.id, liste)
  }
  const uebernommeneAltbetraege = new Set(
    externe.positionen
      .filter((position) => position.alteHeizkostenUebernommen)
      .map((position) => position.einheit.id),
  )
  const gemeinschaftlicheHeizkostenEinheiten = new Set(
    anteile.jeEinheit
      .filter((zeile) =>
        zeile.anteile.some(
          (anteil) =>
            anteil.kostenart.umlagefaehig && /heiz|warmwasser/iu.test(anteil.kostenart.bezeichnung),
        ),
      )
      .map((zeile) => zeile.einheitId),
  )
  const legacyZeilen = new Set(
    datenbank
      .prepare(
        `SELECT DISTINCT COALESCE(h.einheit_id, m.einheit_id) AS einheit_id
         FROM heizkostenbetrag h
         LEFT JOIN mietverhaeltnis m ON m.id = h.mietverhaeltnis_id
         WHERE h.jahr = ?`,
      )
      .all(gezeigt)
      .flatMap((zeile) =>
        zeile['einheit_id'] === null || zeile['einheit_id'] === undefined
          ? []
          : [Number(zeile['einheit_id'])],
      ),
  )
  const unklareAltzuordnungen = new Set(
    [...legacyZeilen].filter(
      (einheitId) =>
        gemeinschaftlicheHeizkostenEinheiten.has(einheitId) &&
        !uebernommeneAltbetraege.has(einheitId),
    ),
  )

  const abrechnungen = heizkosten.jeEinheit.flatMap((zeile) =>
    abrechnungenDerEinheit(
      zeile,
      jeEinheit.get(zeile.einheit.id) ?? [],
      mietverhaeltnisse,
      anteile,
      verbrauch.jeEinheit.find((verbrauchszeile) => verbrauchszeile.einheit.id === zeile.einheit.id),
      externeJeEinheit.get(zeile.einheit.id) ?? [],
      legacyZeilen.has(zeile.einheit.id) && !uebernommeneAltbetraege.has(zeile.einheit.id),
      unklareAltzuordnungen.has(zeile.einheit.id),
      geleistet,
    ),
  )

  return {
    jahr: anteile.jahr,
    jahre,
    fassung: anteile.fassung,
    abrechnungen,
    offeneHeizkosten: abrechnungen.filter(
      (eintrag) => eintrag.alteHeizkostenAusgewiesen && eintrag.heizkostenCent === null,
    ).length,
    offeneVerbrauchsabrechnungen: abrechnungen.filter((eintrag) =>
      eintrag.positionen.some((position) => position.verbrauchsstatus !== undefined && position.betragCent === null),
    ).length,
    offeneExterneBetragsabrechnungen: abrechnungen.filter(
      (eintrag) =>
        eintrag.klaerungsbedarf.length > 0 ||
        eintrag.positionen.some(
          (position) =>
            position.externeBetragsstatus !== undefined && position.betragCent === null,
        ),
    ).length,
    ausgabestaende: ausgabestaende.liste(datenbank, gezeigt),
    ueberschneidungen: vermietung.ueberschneidungen.filter((ueberschneidung) =>
      ueberschneidungInPeriode(ueberschneidung, gezeigt),
    ),
    verwaisteVorauszahlungen: [...geleistet.values()].filter(
      (eintrag) => !mietverhaeltnisse.has(eintrag.mietverhaeltnisId),
    ),
  }
}

/**
 * Hält ein endgültiges Dokument zurück, solange einer seiner Zeiträume mit
 * einem zweiten Mietverhältnis derselben Einheit kollidiert. Die Übersicht
 * bleibt als Entwurf lesbar, damit die verwaltende Person den Fehler korrigiert.
 */
export function pruefeDokumentOhneUeberschneidung(
  datenbank: DatabaseSync,
  mietverhaeltnisId: number,
  jahr: number,
): void {
  const ueberschneidung = mietverhaeltnisuebersicht(datenbank, jahr).ueberschneidungen.find(
    (eintrag) =>
      eintrag.mietverhaeltnisIds.includes(mietverhaeltnisId) &&
      ueberschneidungInPeriode(eintrag, jahr),
  )
  if (ueberschneidung !== undefined) {
    const bis = ueberschneidung.bis ?? 'offen'
    throw new Eingabefehler(
      `Betriebskostenabrechnung: die Nutzungszeiträume überschneiden sich vom ${ueberschneidung.von} bis ${bis}. Korrigiere die Mietverhältnisse, bevor ein endgültiges Dokument entsteht.`,
    )
  }

  const abrechnungDerNutzung = abrechnung(datenbank, mietverhaeltnisId, jahr)
  if (abrechnungDerNutzung.klaerungsbedarf.length > 0) {
    throw new Eingabefehler(`Betriebskostenabrechnung: ${abrechnungDerNutzung.klaerungsbedarf.join(' ')}`)
  }
}

function ueberschneidungInPeriode(ueberschneidung: Ueberschneidung, jahr: number): boolean {
  return (
    ueberschneidung.von <= `${jahr}-12-31` &&
    (ueberschneidung.bis === null || ueberschneidung.bis >= `${jahr}-01-01`)
  )
}

/**
 * Die Abrechnung eines einzelnen Mietverhältnisses — das, woraus das Dokument
 * für seinen Mieter entsteht.
 *
 * Ein Mietverhältnis, das in der Periode nicht bestand, ist ein
 * `Eingabefehler`: für einen Zeitraum, den es nicht gab, gibt es nichts
 * abzurechnen, und eine leere Abrechnung sähe aus wie eine, in der nichts
 * angefallen ist.
 */
export function abrechnung(
  datenbank: DatabaseSync,
  mietverhaeltnisId: number,
  jahr?: number,
): Betriebskostenabrechnung {
  pruefeForm('Betriebskostenabrechnung', [
    ['mietverhaeltnisId', mietverhaeltnisId, 'ganzzahlAbNull'],
  ])

  const alle = uebersicht(datenbank, jahr)
  const gefunden = alle.abrechnungen.find(
    (eintrag) => eintrag.mietverhaeltnis.id === mietverhaeltnisId,
  )
  if (gefunden !== undefined) return gefunden

  throw new Eingabefehler(
    alle.jahr === null
      ? 'Betriebskostenabrechnung: es ist noch keine Wirtschaftsperiode abgeschlossen. ' +
        'Sie entsteht erst danach.'
      : `Betriebskostenabrechnung: das Mietverhältnis ${mietverhaeltnisId} bestand ${alle.jahr} nicht.`,
  )
}

/**
 * Was auf einer Einheit abzurechnen ist: je Mietverhältnis eine Abrechnung.
 *
 * Verteilt wird einmal je Kostenart über alle Nutzungen der Einheit und nicht
 * je Mietverhältnis neu — nur so geht die Summe der Anteile exakt auf den
 * Einheitsbetrag auf, und nur so bekommt derselbe Restcent nicht zweimal einen
 * Empfänger.
 */
function abrechnungenDerEinheit(
  zeile: Einheitsheizkosten,
  anteile: readonly Einheitskostenanteil[],
  mietverhaeltnisse: ReadonlyMap<number, Periodenmietverhaeltnis>,
  periode: Kostenanteile,
  verbrauch: Einheitsverbrauchsaufteilung | undefined,
  externePositionen: readonly ExterneBetragsposition[],
  alteHeizkostenAusweisen: boolean,
  alteZuordnungUnklar: boolean,
  geleistet: ReadonlyMap<string, ErfassteVorauszahlung>,
): readonly Betriebskostenabrechnung[] {
  const gewichte = zeile.zeitraeume.map((zeitraum) => zeitraum.tage)
  const umlagefaehig = anteile.filter((anteil) => anteil.kostenart.umlagefaehig)
  const verteilungen = umlagefaehig.map((anteil) =>
    anteil.schluessel === 'verbrauch'
      ? null
      : verteile(anteil.betragCent, gewichte) ?? gewichte.map(() => 0),
  )

  return zeile.zeitraeume.flatMap((zeitraum, stelle) => {
    // Die Tage ohne Mietverhältnis tragen ihren Anteil, bekommen aber keine
    // Abrechnung: sie fallen dem Eigentümer zu, und der ist hier niemand außer
    // seiner Einheit.
    if (zeitraum.ziel.art !== 'mietverhaeltnis') return []

    const mietverhaeltnis = mietverhaeltnisse.get(zeitraum.ziel.mietverhaeltnisId)
    if (mietverhaeltnis === undefined) {
      throw new Error(
        `Mietverhältnis ${zeitraum.ziel.mietverhaeltnisId} fehlt, obwohl es einen Zeitraum hat`,
      )
    }

    const positionen: readonly Abrechnungsposition[] = umlagefaehig.map((anteil, position) => {
      const externePosition = externePositionen.find(
        (eintrag) => eintrag.kostenartId === anteil.kostenart.id,
      )
      const externeNutzung = externePosition?.nutzungen.find(
        (eintrag) => zielschluessel(eintrag.ziel) === zielschluessel(zeitraum.ziel),
      )
      const verbrauchsposition = verbrauch?.positionen.find(
        (eintrag) => eintrag.kostenartId === anteil.kostenart.id,
      )
      const verbrauchsNutzung = verbrauchsposition?.nutzungen.find(
        (eintrag) => zielschluessel(eintrag.ziel) === zielschluessel(zeitraum.ziel),
      )
      const nutztExterneBetraege =
        externePosition !== undefined && externePosition.status !== 'nicht-erfasst'
      const betragCent = nutztExterneBetraege
        ? externePosition.status === 'vollstaendig' && externeNutzung?.betragCent !== null
          ? -(externeNutzung?.betragCent ?? 0)
          : null
        : anteil.schluessel === 'verbrauch'
          ? verbrauchsNutzung?.betragCent ?? null
          : verteilungen[position]?.[stelle] ?? 0

      return {
        bezeichnung: anteil.kostenart.bezeichnung,
        schluessel: anteil.schluessel,
        verteilungsgrundlage: anteil.verteilungsgrundlage,
        einheitsbetragCent: anteil.betragCent,
        betragCent,
        ...(anteil.verbrauch === undefined ? {} : { verbrauch: anteil.verbrauch }),
        ...(verbrauchsposition === undefined
          ? {}
          : { verbrauchsstatus: verbrauchsposition.status }),
        ...(verbrauchsNutzung?.menge === null || verbrauchsNutzung === undefined || verbrauchsposition === undefined
          ? {}
          : {
              verbrauchsNutzung: {
                menge: verbrauchsNutzung.menge,
                masseinheit: verbrauchsposition.masseinheit,
                jahresmenge: verbrauchsposition.einheitsmenge ?? '',
                summeNutzungsmengen: verbrauchsposition.summeNutzungsmengen,
                gesamtmenge: verbrauchsposition.gesamtmenge,
              },
            }),
        ...(nutztExterneBetraege && externePosition.quelle !== null
          ? { externeBetragsquelle: externePosition.quelle }
          : {}),
        ...(nutztExterneBetraege && externeNutzung?.betragCent !== null && externeNutzung !== undefined
          ? { externerBetragCent: externeNutzung.betragCent ?? undefined }
          : {}),
        ...(nutztExterneBetraege && externePosition.status !== 'vollstaendig'
          ? { externeBetragsstatus: externePosition.status }
          : {}),
      }
    })

    const betriebskostenCent = summe(positionen.map((eintrag) => eintrag.betragCent ?? 0))
    // Der Ablesedienst weist einen Betrag ohne Vorzeichen aus; in dieser
    // Abrechnung ist er Aufwand und trägt damit dasselbe Vorzeichen wie jede
    // andere Kostenzeile.
    const heizkostenCent =
      !alteHeizkostenAusweisen || alteZuordnungUnklar
        ? 0
        : zeitraum.betragCent === null
          ? null
          : -zeitraum.betragCent

    const { von, bis } = mietverhaeltnis.nutzungszeitraum
    const betriebskostenvorauszahlung = vorauszahlungsangabe(
      geleistet.get(schluessel(mietverhaeltnis.id, 'betriebskosten')),
      mietverhaeltnis.betriebskostenvorauszahlungMonatlichCent,
      von,
      bis,
    )
    const heizkostenvorauszahlung = vorauszahlungsangabe(
      geleistet.get(schluessel(mietverhaeltnis.id, 'heizkosten')),
      mietverhaeltnis.heizkostenvorauszahlungMonatlichCent,
      von,
      bis,
    )

    const kostenCent = betriebskostenCent + (heizkostenCent ?? 0)
    const vorauszahlungenCent =
      betriebskostenvorauszahlung.betragCent + heizkostenvorauszahlung.betragCent

    return [
      {
        jahr: periode.jahr,
        fassung: periode.fassung,
        einheit: zeile.einheit,
        mietverhaeltnis,
        // Die Gewichtssumme und nicht die Länge des Jahres: der Maßstab soll
        // die Zahl nennen, mit der tatsächlich geteilt wurde.
        periodentage: summe(gewichte),
        positionen,
        klaerungsbedarf: alteZuordnungUnklar
          ? [
              'Alte externe Heizkosten und eine allgemeine Heizkostenposition sind noch nicht eindeutig verbunden. Ordnen Sie die alte Abrechnung im gemeinsamen Eingabeweg einer Kostenart zu.',
            ]
          : [],
        betriebskostenCent,
        heizkostenCent,
        alteHeizkostenAusgewiesen: alteHeizkostenAusweisen && !alteZuordnungUnklar,
        kostenCent,
        betriebskostenvorauszahlung,
        heizkostenvorauszahlung,
        vorauszahlungenCent,
        // Kosten sind negativ, Vorauszahlungen positiv: die Summe ist damit
        // schon die Differenz, die der Saldo meint.
        saldoCent: vorauszahlungenCent + kostenCent,
      },
    ]
  })
}

/**
 * Die Vorauszahlung, die diese Abrechnung ausweist — und woher ihre Zahl kommt.
 *
 * Ist ein Wert erfasst, gilt er; sonst der aus dem Monatsbetrag abgeleitete.
 * Der Unterschied steht in der Angabe und nicht nur in der Zahl: das Blatt
 * behauptet sonst eine Tatsache über Zahlungen, die das System nicht kennt.
 *
 * Ein Fehlbetrag wird dabei nicht ausgewiesen. Er wirkt auf den Saldo, aber
 * eine im Abrechnungsschreiben versteckte Forderung ginge unter und machte die
 * Abrechnung angreifbar — der Vermieter mahnt getrennt.
 */
function vorauszahlungsangabe(
  erfasst: ErfassteVorauszahlung | undefined,
  monatlichCent: number,
  von: string,
  bis: string,
): Vorauszahlungsangabe {
  if (erfasst !== undefined) {
    return { herkunft: 'geleistet', betragCent: erfasst.betragCent }
  }

  return {
    herkunft: 'vereinbart',
    betragCent: vorauszahlung(monatlichCent, von, bis),
    monatlichCent,
    monate: volleMonate(von, bis),
  }
}

/**
 * Die Zahl der Monate, wenn der Zeitraum aus ganzen besteht — sonst `null`.
 *
 * Sie ist die Rechnung, die auf dem Blatt hinter der vereinbarten
 * Vorauszahlung steht: „12 × 145,00 €". Bei einem angebrochenen Monat gibt es
 * diese Rechnung nicht, und eine erfundene — „11,4 ×" — hätte niemand
 * angestellt; dann nennt das Blatt den Monatsbetrag und sagt „zeitanteilig".
 */
function volleMonate(von: string, bis: string): number | null {
  const spannen = monate(von, bis)
  const ganz = spannen.every((monat) => monat.von >= von && monat.bis <= bis)
  return ganz ? spannen.length : null
}

/**
 * Was ein Mieter im Zeitraum nach dem Mietvertrag vorauszuzahlen hatte, aus dem
 * monatlichen Betrag.
 *
 * Gerechnet wird Monat für Monat und nicht über das Jahr: ein Mieter zahlt
 * monatlich, und wer vom 1. April an wohnt, hat neun Vorauszahlungen geleistet
 * und nicht 275/365 von zwölf. Ein voller Monat zählt voll, nur der
 * angebrochene wird tagesanteilig geteilt.
 *
 * Jedes Mietverhältnis wird dabei für sich gerechnet, und das ist Absicht: es
 * ist ein eigener Vertrag mit einem eigenen Monatsbetrag, und nicht der Anteil
 * eines Vor- oder Nachnutzers an einem gemeinsamen Topf. Die Zusicherung der
 * Verteilung — die Summe geht exakt auf — gilt deshalb hier nicht: teilen sich
 * zwei Mietverhältnisse einen Monat auf den halben Cent genau, wird beiden
 * aufgerundet, und ihre Anteile ergeben zusammen einen Cent mehr als ein
 * Monatsbetrag. Jede der beiden Abrechnungen ist für sich richtig gerundet,
 * und keine der beiden darf zulasten der anderen abweichen.
 *
 * Es ist ein abgeleiteter Betrag und kein erfasster: tatsächliche
 * Mietzahlungen sind nicht Gegenstand dieses Kontexts. Wer nicht gezahlt hat,
 * erscheint hier trotzdem als jemand, der gezahlt hat — die Forderung daraus
 * verfolgt der Vermieter außerhalb dieses Programms.
 */
function vorauszahlung(monatlichCent: number, von: string, bis: string): number {
  return summe(
    monate(von, bis).map((monat) => {
      const imZeitraum = tage(monat.von > von ? monat.von : von, monat.bis < bis ? monat.bis : bis)
      const verteilt = verteile(monatlichCent, [imZeitraum, tage(monat.von, monat.bis) - imZeitraum])
      return verteilt?.[0] ?? 0
    }),
  )
}

function summe(betraege: readonly number[]): number {
  return betraege.reduce((bisher, betrag) => bisher + betrag, 0)
}

function zielschluessel(ziel: { readonly art: 'einheit'; readonly einheitId: number } | { readonly art: 'mietverhaeltnis'; readonly mietverhaeltnisId: number }): string {
  return ziel.art === 'mietverhaeltnis'
    ? `mietverhaeltnis/${ziel.mietverhaeltnisId}`
    : `einheit/${ziel.einheitId}`
}
