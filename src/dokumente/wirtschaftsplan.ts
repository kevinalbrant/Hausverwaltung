import {
  alsEuro,
  alsSchluesselwort,
  summe,
} from '../darstellung/format.ts'
import {
  Eingabefehler,
  type GemeinschaftStammdaten,
  type Planvorschuss,
  type Verteilungsposten,
  type Wirtschaftsplan,
} from '../gemeinschaft/begriffe.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import { gewichtssumme } from '../rechnen/verteilung.ts'
import { alsGesamtschluesselwert, alsSchluesselwert } from './rechenweg.ts'
import {
  alsAbsender,
  blatt,
  dateiname,
  erfassteStammdaten,
  tabelle,
  type Dokument,
} from './blatt.ts'

/**
 * Der Wirtschaftsplan, wie ein Eigentümer ihn bekommt: die geplanten Kosten der
 * Gemeinschaft und der Vorschuss, der daraus auf seine Einheiten entfällt.
 *
 * Anders als die Jahresabrechnung entsteht er auch aus einer offenen Periode —
 * er ist eine Vorausschau und wird verschickt, bevor es etwas abzuschließen
 * gäbe. Er trägt deshalb als einziges Dokument keine Fassungsnummer: der Plan
 * kennt keine Fassungen, und ein erfundener Vermerk versprach eine
 * Zuordenbarkeit, die es nicht gibt (ADR-0008).
 *
 * Gerechnet wird hier nichts. Was auf dem Blatt steht, ist der Wirtschaftsplan,
 * der auch am Bildschirm steht.
 */
export function wirtschaftsplan(
  plan: Wirtschaftsplan,
  stammdaten: GemeinschaftStammdaten | null,
  eigentuemerId: number,
  drucktag: string,
): Dokument {
  const erfasst = erfassteStammdaten(stammdaten)
  if (plan.jahr === null) {
    throw new Eingabefehler(
      'Noch keine Wirtschaftsperiode angelegt — es gibt nichts, wofür sich planen ließe.',
    )
  }
  if (!plan.vollstaendigkeit.vollstaendig) {
    throw new Eingabefehler(
      `Wirtschaftsplan ${plan.jahr} nicht vollständig: ${vollstaendigkeitsmeldung(plan.vollstaendigkeit)}`,
    )
  }
  if (!plan.vorschussplanungVollstaendig) {
    throw new Eingabefehler(
      `Wirtschaftsplan ${plan.jahr} nicht vollständig: bisherige Monatsrate und Rücklagen je Einheit fehlen.`,
    )
  }

  const eigene = plan.jeEinheit.filter(
    (eintrag) => eintrag.einheit.eigentuemer.id === eigentuemerId,
  )
  const erste = eigene[0]
  if (erste === undefined) {
    throw new Eingabefehler(
      `Im Wirtschaftsplan ${plan.jahr} gehört keine Einheit dem Eigentümer mit der Kennung ` +
        `${eigentuemerId}. Ohne eigene Einheit gibt es nichts zu planen.`,
    )
  }

  const eigentuemer = erste.einheit.eigentuemer
  const titel = `Wirtschaftsplan ${plan.jahr}`

  return {
    titel,
    dateiname: dateiname([titel, eigentuemer.name]),
    html: blatt({
      titel,
      untertitel: `Vorschüsse für ${eigentuemer.name} - Berechnungszeitraum 01.01.${plan.jahr} - 31.12.${plan.jahr}`,
      drucktag,
      absender: alsAbsender(erfasst),
      empfaenger: { name: eigentuemer.name, anschrift: eigentuemer.anschrift },
      zahlungsverbindung: { name: erfasst.name, bankverbindung: erfasst.bankverbindung },
      seitenzahlen: true,
      anschreiben: erfasst.dokument.anschreibenWirtschaftsplan,
      fusszeile: erfasst.dokument.fusszeile,
      abschnitte: [
        ...ausgaben(plan, eigene, plan.jahr),
        ruecklagen(plan, eigene, plan.jahr),
        einnahmen(plan, eigene, eigentuemerId, plan.jahr),
        gesamtsummen(plan, eigene, plan.jahr),
        monatsraten(eigene, plan.jahr),
      ],
    }),
  }
}

/**
 * Die Ausgaben nach derselben Kostenart-Einteilung wie in der Mieterabrechnung.
 * Gesamtbetrag und Anteil des Empfängers stehen nebeneinander, damit der eigene
 * Anteil auf dem Blatt nachgerechnet werden kann.
 */
function ausgaben(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
  jahr: number,
): readonly string[] {
  const gruppen = [
    { umlagefaehig: true, titel: `1. Ausgaben - auf Mieter umlagefähig ${jahr}` },
    { umlagefaehig: false, titel: `1. Ausgaben - nicht auf Mieter umlagefähig ${jahr}` },
  ]
  const tabellen = gruppen.flatMap((gruppe) => {
    const posten = plan.posten.filter(
      (eintrag) => eintrag.kostenart?.umlagefaehig === gruppe.umlagefaehig,
    )
    if (posten.length === 0) return []

    const anteilGesamt = summe(posten.map((eintrag) => eigenerAnteil(plan, eigene, eintrag)))
    return [
      tabelle({
        titel: gruppe.titel,
        spalten: [
          { kopf: 'Kostenart' },
          { kopf: 'Umlageschlüssel' },
          { kopf: 'Schlüsselwert gesamt' },
          { kopf: 'Ihr Schlüsselwert' },
          { kopf: 'Gesamt', zahl: true },
          { kopf: 'Ihr Anteil', zahl: true },
        ],
        zeilen: posten.map((eintrag) => [
          { wert: eintrag.bezeichnung },
          { wert: alsSchluesselwort(eintrag.schluessel) },
          {
            wert: alsGesamtschluesselwert(eintrag.schluessel, {
              gesamtgewicht: gewichtssumme(eintrag.anteile),
              personentage: eintrag.personenzeiten !== undefined,
              verbrauch: eintrag.verbrauch,
              ueberliefert: true,
            }),
          },
          { wert: eigenerSchluesselwert(plan, eigene, eintrag) },
          { wert: alsEuro(eintrag.betragCent) },
          { wert: alsEuro(eigenerAnteil(plan, eigene, eintrag)) },
        ]),
        fuss: [
          [
            { wert: 'Zwischensumme', spannt: 4 },
            { wert: alsEuro(summe(posten.map((eintrag) => eintrag.betragCent))) },
            { wert: alsEuro(anteilGesamt) },
          ],
        ],
        leer: 'Keine Kostenart erfasst.',
      }),
    ]
  })

  return [
    ...tabellen,
    tabelle({
      titel: `Ausgaben Voranschlag ${jahr}`,
      spalten: [{ kopf: 'Ausgaben' }, { kopf: 'Gesamt', zahl: true }, { kopf: 'Ihr Anteil', zahl: true }],
      zeilen: [[
        { wert: 'Geplante Ausgaben insgesamt' },
        { wert: alsEuro(plan.kostenCent) },
        { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.kostenCent))) },
      ]],
      ungeteilt: true,
    }),
  ]
}

/**
 * Die Rücklagen werden pro Monat je Einheit eingegeben und für die
 * Jahresaufstellung mit zwölf multipliziert.
 */
function ruecklagen(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
  jahr: number,
): string {
  const monatlichGesamt = summe(
    plan.jeEinheit.map((eintrag) => eintrag.ruecklagenMonatlichCent ?? 0),
  )
  const monatlichEigene = summe(eigene.map((eintrag) => eintrag.ruecklagenMonatlichCent ?? 0))

  return tabelle({
    titel: `2. Rücklagen ${jahr}`,
    spalten: [{ kopf: 'Zeitraum' }, { kopf: 'Gesamt', zahl: true }, { kopf: 'Ihr Anteil', zahl: true }],
    zeilen: [
      [
        { wert: 'Rücklagen pro Monat' },
        { wert: alsEuro(monatlichGesamt) },
        { wert: alsEuro(monatlichEigene) },
      ],
      [
        { wert: 'Rücklagen im Jahr' },
        { wert: alsEuro(monatlichGesamt * 12) },
        { wert: alsEuro(monatlichEigene * 12) },
      ],
    ],
    ungeteilt: true,
  })
}

/**
 * Geplante Hausgeld-Vorschüsse und tatsächliche Zahlungseingänge bleiben
 * getrennte Zeilen.
 */
function einnahmen(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
  eigentuemerId: number,
  jahr: number,
): string {
  const gezahltEigene =
    plan.jeEigentuemer.find((eintrag) => eintrag.eigentuemer.id === eigentuemerId)?.gezahltCent ?? 0

  return tabelle({
    titel: `3. Einnahmen ${jahr}`,
    spalten: [{ kopf: 'Hausgeld' }, { kopf: 'Gesamt', zahl: true }, { kopf: 'Ihr Anteil', zahl: true }],
    zeilen: [
      [
        { wert: 'Vorschüsse geplant' },
        { wert: alsEuro(summe(plan.jeEinheit.map((eintrag) => eintrag.vorschussCent ?? 0))) },
        { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.vorschussCent ?? 0))) },
      ],
      [
        { wert: 'Vorschüsse eingegangen' },
        { wert: alsEuro(summe(plan.jeEigentuemer.map((eintrag) => eintrag.gezahltCent))) },
        { wert: alsEuro(gezahltEigene) },
      ],
    ],
    ungeteilt: true,
  })
}

/** Die Jahresgesamtsumme aus laufenden Kosten und Rücklagen. */
function gesamtsummen(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
  jahr: number,
): string {
  const ruecklagenGesamt = summe(
    plan.jeEinheit.map((eintrag) => (eintrag.ruecklagenMonatlichCent ?? 0) * 12),
  )
  const ruecklagenEigene = summe(
    eigene.map((eintrag) => (eintrag.ruecklagenMonatlichCent ?? 0) * 12),
  )

  return tabelle({
    titel: `4. Gesamtsummen ${jahr}`,
    spalten: [{ kopf: 'Posten' }, { kopf: 'Gesamt', zahl: true }, { kopf: 'Ihr Anteil', zahl: true }],
    zeilen: [
      [
        { wert: 'Ausgaben' },
        { wert: alsEuro(plan.kostenCent) },
        { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.kostenCent))) },
      ],
      [
        { wert: 'Rücklagen' },
        { wert: alsEuro(ruecklagenGesamt) },
        { wert: alsEuro(ruecklagenEigene) },
      ],
      [
        { wert: 'Hausgeld-Vorschüsse geplant' },
        { wert: alsEuro(summe(plan.jeEinheit.map((eintrag) => eintrag.vorschussCent ?? 0))) },
        { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.vorschussCent ?? 0))) },
      ],
    ],
    ungeteilt: true,
  })
}

/** Der Vergleich von bisheriger und neu berechneter Monatsrate je Einheit. */
function monatsraten(eigene: readonly Planvorschuss[], jahr: number): string {
  const neuJeEinheit = eigene.map((eintrag) => ({
    ...eintrag,
    neuCent:
      Math.round(eintrag.kostenCent / 12) + (eintrag.ruecklagenMonatlichCent ?? 0),
  }))
  const bisherGesamt = summe(
    neuJeEinheit.map((eintrag) => eintrag.bisherigerVorschussMonatlichCent ?? 0),
  )
  const neuGesamt = summe(neuJeEinheit.map((eintrag) => eintrag.neuCent))

  return tabelle({
    titel: `5. Neufestsetzung der Beträge ab 1.1.${String(jahr).slice(-2)}`,
    spalten: [
      { kopf: 'Einheit' },
      { kopf: 'Bisher monatlich', zahl: true },
      { kopf: 'Neu monatlich', zahl: true },
      { kopf: 'Differenz', zahl: true },
    ],
    zeilen: neuJeEinheit.map((eintrag) => [
      { wert: eintrag.einheit.bezeichnung },
      { wert: alsEuro(eintrag.bisherigerVorschussMonatlichCent ?? 0) },
      { wert: alsEuro(eintrag.neuCent) },
      {
        wert: alsEuro(
          eintrag.neuCent - (eintrag.bisherigerVorschussMonatlichCent ?? 0),
        ),
      },
    ]),
    fuss: [
      [
        { wert: 'Gesamt' },
        { wert: alsEuro(bisherGesamt) },
        { wert: alsEuro(neuGesamt) },
        { wert: alsEuro(neuGesamt - bisherGesamt) },
      ],
    ],
    ungeteilt: true,
  })
}

function eigenerAnteil(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
  posten: Verteilungsposten,
): number {
  const eigeneIds = new Set(eigene.map((eintrag) => eintrag.einheit.id))
  return summe(
    plan.einheiten.flatMap((einheit, stelle) =>
      eigeneIds.has(einheit.id) ? [posten.anteile[stelle]?.betragCent ?? 0] : [],
    ),
  )
}

function eigenerSchluesselwert(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
  posten: Verteilungsposten,
): string {
  const eigeneIds = new Set(eigene.map((eintrag) => eintrag.einheit.id))
  return plan.einheiten
    .flatMap((einheit, stelle) => {
      if (!eigeneIds.has(einheit.id)) return []
      const anteil = posten.anteile[stelle]
      return [
        `${einheit.bezeichnung}: ${alsSchluesselwert(posten.schluessel, {
          gewicht: anteil?.gewicht,
          gesamtgewicht: gewichtssumme(posten.anteile),
          personentage: posten.personenzeiten !== undefined,
          festeZuordnungCent: anteil?.betragCent,
          verbrauch: anteil?.verbrauch,
          ueberliefert: true,
        })}`,
      ]
    })
    .join(' · ')
}
