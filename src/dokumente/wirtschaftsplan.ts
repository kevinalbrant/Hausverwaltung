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
  absaetze,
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
 * gäbe. Der Plan wird aus den aktuellen Erfassungen berechnet und trägt daher
 * keinen gesonderten Abrechnungsstand.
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
      `Wirtschaftsplan ${plan.jahr} nicht vollständig: Rücklagensumme oder deren Verteilung fehlt.`,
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
      kleinereTabellen: true,
      anschreiben: erfasst.dokument.anschreibenWirtschaftsplan,
      fusszeile: erfasst.dokument.fusszeile,
      abschnitte: [
        ...ausgaben(plan, eigene),
        einnahmen(plan, eigene),
        ruecklagen(plan, eigene),
        gesamtsummen(plan, eigene),
        neufestsetzung(plan, eigentuemerId, eigene),
        ...(plan.ruecklagenVorjahrGesamtCent === null
          ? []
          : [ruecklagenVorjahr(plan, eigene)]),
        absaetze('Bitte denken Sie daran, Ihren Dauerauftrag entsprechend anzupassen. Vielen Dank.'),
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
): readonly string[] {
  const gruppen = [
    { umlagefaehig: true, titel: '1. Ausgaben - auf Mieter umlagefähig' },
    { umlagefaehig: false, titel: '1. Ausgaben - nicht auf Mieter umlagefähig' },
  ]
  const tabellen = gruppen.flatMap((gruppe) => {
    const posten = plan.posten.filter(
      (eintrag) =>
        eintrag.betragCent >= 0 &&
        eintrag.kostenart !== null &&
        eintrag.kostenart.umlagefaehig === gruppe.umlagefaehig,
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
          { wert: schluesselwortImWirtschaftsplan(eintrag.schluessel, eintrag.personenzeiten !== undefined) },
          {
            wert: alsPlangeschluesselwertGesamt(eintrag, {
              gesamtgewicht: gewichtssumme(eintrag.anteile),
              personentage: eintrag.personenzeiten !== undefined,
              verbrauch: eintrag.verbrauch,
            }),
          },
          { wert: eigenerSchluesselwert(plan, eigene, eintrag) },
          { wert: alsEuro(eintrag.betragCent) },
          { wert: alsEuro(eigenerAnteil(plan, eigene, eintrag)) },
        ]),
        zwischensumme: [
          { wert: 'Zwischensumme', spannt: 4 },
          { wert: alsEuro(summe(posten.map((eintrag) => eintrag.betragCent))) },
          { wert: alsEuro(anteilGesamt) },
        ],
        leer: 'Keine Kostenart erfasst.',
      }),
    ]
  })

  return [
    ...tabellen,
    tabelle({
      titel: 'Ausgaben Voranschlag',
      spalten: [{ kopf: 'Ausgaben' }, { kopf: 'Gesamt', zahl: true }, { kopf: 'Ihr Anteil', zahl: true }],
      zeilen: [[
        { wert: 'Geplante Ausgaben insgesamt' },
        { wert: alsEuro(plan.ausgabenCent) },
        { wert: alsEuro(summe(
          plan.posten
            .filter((eintrag) => eintrag.betragCent > 0)
            .map((eintrag) => eigenerAnteil(plan, eigene, eintrag)),
        )) },
      ]],
      ungeteilt: true,
    }),
  ]
}

/** Einnahmen bleiben im Dokument negativ, damit ihr Abzug direkt erkennbar ist. */
function einnahmen(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
): string {
  const posten = plan.posten.filter((eintrag) => eintrag.betragCent < 0)
  return `<div class="wirtschaftsplan-einnahmen ungeteilt">${tabelle({
    titel: '2. Einnahmen',
    spalten: [
      { kopf: 'Einnahme' },
      { kopf: 'Umlageschlüssel' },
      { kopf: 'Schlüsselwert gesamt' },
      { kopf: 'Ihr Schlüsselwert' },
      { kopf: 'Gesamt', zahl: true },
      { kopf: 'Ihr Anteil', zahl: true },
    ],
    zeilen: posten.map((eintrag) => [
      { wert: eintrag.bezeichnung },
      { wert: schluesselwortImWirtschaftsplan(eintrag.schluessel, eintrag.personenzeiten !== undefined) },
      {
          wert: alsPlangeschluesselwertGesamt(eintrag, {
          gesamtgewicht: gewichtssumme(eintrag.anteile),
          personentage: eintrag.personenzeiten !== undefined,
          verbrauch: eintrag.verbrauch,
        }),
      },
      { wert: eigenerSchluesselwert(plan, eigene, eintrag) },
      { wert: alsEuro(eintrag.betragCent) },
      { wert: alsEuro(eigenerAnteil(plan, eigene, eintrag)) },
    ]),
    zwischensumme: [
      { wert: 'Zwischensumme', spannt: 4 },
      { wert: alsEuro(-plan.einnahmenCent) },
      { wert: alsEuro(summe(posten.map((eintrag) => eigenerAnteil(plan, eigene, eintrag)))) },
    ],
    leer: 'Keine geplanten Einnahmen.',
  })}</div>`
}

/** Die eine geplante Jahressumme der Rücklage und der Anteil des Empfängers. */
function ruecklagen(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
): string {
  const gesamt = plan.ruecklagenGesamtCent ?? 0
  const eigenerAnteil = summe(eigene.map((eintrag) => eintrag.ruecklagenJahrCent ?? 0))
  const posten = plan.ruecklagenposten

  return tabelle({
    titel: '3. Rücklagen',
    spalten: [
      { kopf: 'Posten' },
      { kopf: 'Umlageschlüssel' },
      { kopf: 'Schlüsselwert gesamt' },
      { kopf: 'Ihr Schlüsselwert' },
      { kopf: 'Gesamt', zahl: true },
      { kopf: 'Ihr Anteil', zahl: true },
    ],
    zeilen: [[
      { wert: 'Rücklagen im Jahr' },
      { wert: plan.ruecklagenSchluessel === null
        ? '—'
        : schluesselwortImWirtschaftsplan(plan.ruecklagenSchluessel, posten?.personenzeiten !== undefined) },
      { wert: posten === null ? 'Schlüsselwerte nicht überliefert.' : alsPlangeschluesselwertGesamt(posten, {
        gesamtgewicht: gewichtssumme(posten.anteile),
        personentage: posten.personenzeiten !== undefined,
        verbrauch: posten.verbrauch,
      }) },
      { wert: posten === null ? 'Schlüsselwerte nicht überliefert.' : eigenerSchluesselwert(plan, eigene, posten) },
      { wert: alsEuro(gesamt) },
      { wert: alsEuro(eigenerAnteil) },
    ]],
    zwischensumme: [
      { wert: 'Zwischensumme', spannt: 4 },
      { wert: alsEuro(gesamt) },
      { wert: alsEuro(eigenerAnteil) },
    ],
    ungeteilt: true,
  })
}

/** Die Jahresgesamtsumme und ihr ungerundeter monatlicher Anteil. */
function gesamtsummen(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
): string {
  const ruecklagenGesamt = plan.ruecklagenGesamtCent ?? 0
  const ruecklagenEigene = summe(eigene.map((eintrag) => eintrag.ruecklagenJahrCent ?? 0))
  const jahresbetrag = summe(plan.jeEinheit.map((eintrag) => eintrag.vorschussCent))
  const eigenerJahresbetrag = summe(eigene.map((eintrag) => eintrag.vorschussCent))

  return tabelle({
    titel: '4. Gesamtsummen',
    spalten: [{ kopf: 'Posten' }, { kopf: 'Gesamt', zahl: true }, { kopf: 'Ihr Anteil', zahl: true }],
    zeilen: [
      [
        { wert: 'Ausgaben' },
        { wert: alsEuro(plan.ausgabenCent) },
        { wert: alsEuro(summe(
          plan.posten
            .filter((eintrag) => eintrag.betragCent > 0)
            .map((eintrag) => eigenerAnteil(plan, eigene, eintrag)),
        )) },
      ],
      [
        { wert: 'Einnahmen' },
        { wert: alsEuro(-plan.einnahmenCent) },
        { wert: alsEuro(summe(
          plan.posten
            .filter((eintrag) => eintrag.betragCent < 0)
            .map((eintrag) => eigenerAnteil(plan, eigene, eintrag)),
        )) },
      ],
      [
        { wert: 'Zuführung zur Instandhaltungsrücklage' },
        { wert: alsEuro(ruecklagenGesamt) },
        { wert: alsEuro(ruecklagenEigene) },
      ],
    ],
    fuss: [[
      { wert: 'Gesamt' },
      { wert: alsEuro(jahresbetrag) },
      { wert: alsEuro(eigenerJahresbetrag) },
    ]],
    ungeteilt: true,
  })
}

/** Der neue Monatsvorschuss wird auf volle Euro aufgerundet. */
function neufestsetzung(
  plan: Wirtschaftsplan,
  eigentuemerId: number,
  eigene: readonly Planvorschuss[],
): string {
  const bisher = plan.jeEigentuemer.find((zeile) => zeile.eigentuemer.id === eigentuemerId)
    ?.vorjahrGezahltCent
  const jahresbetrag = summe(eigene.map((eintrag) => eintrag.vorschussCent))
  const neuerMonatsvorschuss = monatlichAufrunden(jahresbetrag)
  const ruecklagenJahr = summe(eigene.map((eintrag) => eintrag.ruecklagenJahrCent ?? 0))

  return tabelle({
    titel: '5. Neufestsetzung der Beträge',
    spalten: [
      { kopf: 'Posten' },
      { kopf: 'Gesamt', zahl: true },
      { kopf: 'Ihr Anteil', zahl: true },
    ],
    zeilen: [
      [
        { wert: 'Gesamtausgaben Haus - sonstige Einnahmen + Rücklagen (Jahr)' },
        { wert: alsEuro(plan.ausgabenCent - plan.einnahmenCent + (plan.ruecklagenGesamtCent ?? 0)) },
        { wert: '' },
      ],
      [
        { wert: 'Summe Ausgaben - sonstige Einnahmen + Rücklagen (Ihr Anteil, Jahr)' },
        { wert: '' },
        { wert: alsEuro(jahresbetrag) },
      ],
      [
        { wert: 'Summe Hausgeldvorauszahlungen (Ihr Anteil, Jahr)' },
        { wert: '' },
        { wert: alsEuro(neuerMonatsvorschuss * 12) },
      ],
      [
        { wert: 'Ihr alter monatlicher Hausgeldvorschuss (gerundet)' },
        { wert: '' },
        { wert: bisher === null || bisher === undefined ? '—' : alsEuro(monatlichAufrunden(bisher)) },
      ],
      [
        { wert: 'Ihr neuer monatlicher Hausgeldvorschuss (gerundet)' },
        { wert: '' },
        { wert: alsEuro(neuerMonatsvorschuss) },
      ],
      [
        { wert: 'davon Rücklagen-Vorauszahlung (monatlich)' },
        { wert: '' },
        { wert: alsEuro(Math.round(ruecklagenJahr / 12)) },
      ],
    ],
    ungeteilt: true,
  })
}

function monatlichAufrunden(jahresbetragCent: number): number {
  return Math.max(0, Math.ceil(jahresbetragCent / 1200) * 100)
}

function schluesselwortImWirtschaftsplan(
  schluessel: Parameters<typeof alsSchluesselwort>[0],
  personentage: boolean,
): string {
  return schluessel === 'personenzahl' && personentage
    ? 'Personentage'
    : alsSchluesselwort(schluessel)
}

/** Die Rücklagenverteilung des Vorjahres als Vergleich zum neuen Planjahr. */
function ruecklagenVorjahr(
  plan: Wirtschaftsplan,
  eigene: readonly Planvorschuss[],
): string {
  const eigenerAnteilCent = summe(eigene.map((eintrag) => eintrag.ruecklagenVorjahrCent ?? 0))
  return tabelle({
    titel: '6. Rücklagen aus dem Vorjahr',
    spalten: [
      { kopf: 'Einheit' },
      { kopf: 'Umlageschlüssel' },
      { kopf: 'Ihr Anteil', zahl: true },
    ],
    zeilen: eigene.map((eintrag) => [
      { wert: eintrag.einheit.bezeichnung },
      { wert: schluesselwortImWirtschaftsplan(plan.ruecklagenVorjahrSchluessel, true) },
      { wert: eintrag.ruecklagenVorjahrCent === null ? '—' : alsEuro(eintrag.ruecklagenVorjahrCent) },
    ]),
    fuss: [
      [
        { wert: `Rücklagen gesamt: ${alsEuro(plan.ruecklagenVorjahrGesamtCent ?? 0)}` },
        { wert: schluesselwortImWirtschaftsplan(plan.ruecklagenVorjahrSchluessel, true) },
        { wert: alsEuro(eigenerAnteilCent) },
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
        alsEigenerSchluesselwert(posten.schluessel, {
          gewicht: anteil?.gewicht,
          gesamtgewicht: gewichtssumme(posten.anteile),
          personentage: posten.personenzeiten !== undefined,
          festeZuordnungCent: anteil?.betragCent,
          verbrauch: anteil?.verbrauch,
          ueberliefert: true,
        }),
      ]
    })
    .join(' · ')
}

function alsEigenerSchluesselwert(
  schluessel: Verteilungsposten['schluessel'],
  angaben: Parameters<typeof alsSchluesselwert>[1],
): string {
  const wert = alsSchluesselwert(schluessel, angaben)
  if (schluessel === 'verbrauch') {
    if (!wert.startsWith('Direktverbrauch der Einheit: ')) return '—'
    return wert.slice('Direktverbrauch der Einheit: '.length).split(';')[0]?.trim() ?? '—'
  }

  const trenner = wert.indexOf(' von ')
  if (trenner === -1) return wert

  const eigenerWert = wert.slice(0, trenner)
  const einheit = wert.slice(trenner + ' von '.length).match(/(m²|MEA|Einheiten|Personen|Personentage|Gewichtspunkte)$/)?.[0]
  return einheit !== undefined && !eigenerWert.endsWith(einheit)
    ? `${eigenerWert} ${einheit}`
    : eigenerWert
}

function alsPlangeschluesselwertGesamt(
  posten: Verteilungsposten,
  angaben: {
    readonly gesamtgewicht: number
    readonly personentage: boolean
    readonly verbrauch: Verteilungsposten['verbrauch']
  },
): string {
  const wert = alsGesamtschluesselwert(posten.schluessel, {
    ...angaben,
    ueberliefert: true,
  })
  if (
    wert === 'Kein Umlageschlüssel gewählt.' ||
    wert === 'Feste Zuordnung je Einheit; kein relatives Gewicht.' ||
    wert.endsWith('nicht überliefert.')
  ) {
    return '—'
  }
  return wert.replace(/^(?:Gesamtverbrauch|Gesamtschlüsselwert):\s*/, '')
}
