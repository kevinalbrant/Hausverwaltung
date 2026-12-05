import {
  alsEuro,
  alsTag,
  alsSchluesselwortMitPersonentagen,
  jahreskontostandAbweichung,
  jahreskontostandHerkunftwort,
  summe,
} from '../darstellung/format.ts'
import { gewichtssumme } from '../rechnen/verteilung.ts'
import { alsSchluesselwert } from './rechenweg.ts'
import {
  Eingabefehler,
  type Einzelabrechnung,
  type GemeinschaftStammdaten,
  type Jahresabrechnung,
  type Vermoegensuebersicht,
  type Vorschusszeile,
} from '../gemeinschaft/begriffe.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import {
  alsAbsender,
  blatt,
  dateiname,
  erfassteStammdaten,
  tabelle,
  type Absender,
  type Dokument,
} from './blatt.ts'

/**
 * Das Dokument, das die verwaltende Person verschickt: je Eigentümer eine
 * Einzelabrechnung.
 *
 * Es entsteht aus den aktuell erfassten Zahlen.
 *
 * Gerechnet wird hier nichts. Was auf dem Blatt steht, ist die Jahresabrechnung,
 * die auch am Bildschirm steht — sonst gäbe es zwei Rechnungen, die
 * voneinander abweichen könnten.
 */

/**
 * Die Einzelabrechnung eines Eigentümers — ein eigenständiges Blatt, das die
 * Zahlen anderer Eigentümer nicht enthält.
 *
 * Es geht an den Eigentümer und nicht an die Einheit: wem zwei Wohnungen
 * gehören, bekommt einen Brief, und darin je Einheit einen Abschnitt. Die
 * Gesamtaufstellung und die Vermögensübersicht der Gemeinschaft stehen darin,
 * denn ohne sie ließe sich der eigene Anteil nicht nachrechnen; die
 * Aufschlüsselung, wer sonst was trägt, steht darin nicht.
 */
export function einzelabrechnung(
  abrechnung: Jahresabrechnung,
  stammdaten: GemeinschaftStammdaten | null,
  eigentuemerId: number,
  drucktag: string,
  zahlungen: Vorschusszeile | undefined,
): Dokument {
  const grund = grundlage(abrechnung, stammdaten)
  const bankbestaende = jahreskontostaende(abrechnung, grund.jahr)
  const eigene = abrechnung.einzelabrechnungen.filter(
    (eintrag) => eintrag.einheit.eigentuemer.id === eigentuemerId,
  )

  const erste = eigene[0]
  if (erste === undefined) {
    throw new Eingabefehler(
      `In der Jahresabrechnung ${grund.jahr} gehört keine Einheit dem ` +
        'Eigentümer mit der Kennung ' +
        `${eigentuemerId}. Ohne eigene Einheit gibt es nichts abzurechnen.`,
    )
  }
  const eigentuemer = erste.einheit.eigentuemer
  const titel = `Jahresabrechnung ${grund.jahr}`

  return {
    titel,
    dateiname: dateiname([titel, eigentuemer.name]),
    html: blatt({
      titel,
      untertitel: `Einzelabrechnung für ${eigentuemer.name}`,
      drucktag,
      absender: grund.absender,
      empfaenger: { name: eigentuemer.name, anschrift: eigentuemer.anschrift },
      anschreiben: grund.stammdaten.dokument.anschreibenJahresabrechnung,
      fusszeile: grund.stammdaten.dokument.fusszeile,
      abschnitte: [
        ...eigene.map((eintrag) => eigenerAnteil(eintrag, abrechnung.gesamtaufstellung)),
        ...(eigene.length > 1 ? [zusammen(eigene)] : []),
        ...(zahlungen === undefined ? [] : [vorschusszahlungen(zahlungen, grund.jahr)]),
        ...(bankbestaende === null ? [] : [bankbestaende]),
        ...(bankbestaende !== null || abrechnung.vermoegen === null
          ? []
          : [vermoegen(abrechnung.vermoegen)]),
      ],
    }),
  }
}

/**
 * Was jedes Dokument voraussetzt: erfasste Stammdaten und vollständige Zahlen.
 *
 * Beides wird hier geprüft und nicht in der Oberfläche — sie ist nicht die
 * einzige, die drucken lassen kann, und eine zweite Prüfung wäre eine zweite
 * Gelegenheit, sie zu vergessen.
 */
function grundlage(
  abrechnung: Jahresabrechnung,
  stammdaten: GemeinschaftStammdaten | null,
): {
  readonly jahr: number
  readonly stammdaten: GemeinschaftStammdaten
  readonly absender: Absender
} {
  const erfasst = erfassteStammdaten(stammdaten)
  if (abrechnung.jahr === null) {
    throw new Eingabefehler(
      'Noch keine Wirtschaftsperiode angelegt — es gibt nichts, worüber ein Dokument berichten könnte.',
    )
  }
  if (!abrechnung.vollstaendigkeit.vollstaendig) {
    throw new Eingabefehler(
      `Jahresabrechnung ${abrechnung.jahr} nicht vollständig: ${vollstaendigkeitsmeldung(abrechnung.vollstaendigkeit)}`,
    )
  }

  return {
    jahr: abrechnung.jahr,
    stammdaten: erfasst,
    absender: alsAbsender(erfasst),
  }
}

/**
 * Die unabhängig erfassten Anfangs- und Endbestände gehören neben die
 * Kostenaufstellung, nicht in die aus Bewegungen berechnete Vermögensübersicht.
 * Ohne diese Angaben lässt die Tabelle aus: spätere Eingaben dürfen einem
 * früheren Stand keine fremde Herkunft nachreichen.
 */
function jahreskontostaende(abrechnung: Jahresabrechnung, jahr: number): string | null {
  const staende = abrechnung.jahreskontostaende
  if (staende === null || staende.length === 0) return null
  const vermoegen = abrechnung.vermoegen

  return tabelle({
    titel: `Entwicklung der Geldkonten ${jahr}`,
    spalten: [
      { kopf: 'Bankkonto' },
      { kopf: 'Anfangsbestand', zahl: true },
      { kopf: 'Berechneter Endbestand', zahl: true },
    ],
    zeilen: staende.map((stand) => {
      const herkunft =
        stand.anfangsbestandHerkunft === null
          ? undefined
          : jahreskontostandHerkunftwort(stand.anfangsbestandHerkunft, jahr - 1)
      const abweichung =
        stand.abweichungZumVorjahrCent === null || stand.abweichungZumVorjahrCent === 0
          ? undefined
          : jahreskontostandAbweichung(stand.abweichungZumVorjahrCent)

      return [
        {
          wert: stand.bankkonto.bezeichnung,
          nebenbei:
            stand.bankkonto.zweck === 'erhaltungsruecklage'
              ? 'Erhaltungsrücklage'
              : 'Bewirtschaftung',
        },
        {
          wert: stand.anfangsbestandCent === null ? 'Nicht erfasst' : alsEuro(stand.anfangsbestandCent),
          nebenbei: [herkunft, abweichung].filter((text): text is string => text !== undefined).join(' · ') || undefined,
        },
        {
          wert: stand.endbestandCent === null ? 'Nicht berechenbar' : alsEuro(stand.endbestandCent),
        },
      ]
    }),
    fuss:
      vermoegen === null
        ? []
        : [
            [
              { wert: 'Vermögen der Gemeinschaft', spannt: 2 },
              {
                wert:
                  vermoegen.summeCent === null
                    ? 'Nicht berechenbar'
                    : alsEuro(vermoegen.summeCent),
              },
            ],
            ...(vermoegen.erhaltungsruecklageCent === null
              ? []
              : [
                  [
                    { wert: 'davon Erhaltungsrücklage', spannt: 2 },
                    { wert: alsEuro(vermoegen.erhaltungsruecklageCent) },
                  ],
                ]),
          ],
    leer: 'Kein Bankkonto angelegt.',
    ungeteilt: true,
  })
}

/** Die Jahresabrechnung zeigt einen Zahlungssaldo aus Ist-Zahlungen, keine Forderung. */
function zahlungssaldoHinweis(): string {
  return '<p class="nebenbei">Der Zahlungssaldo vergleicht die Kosten mit tatsächlich erfassten Zahlungen. Ein positiver Wert bedeutet, dass die Zahlungen die Kosten übersteigen; ein negativer Wert zeigt Kosten, die durch die erfassten Zahlungen nicht gedeckt sind.</p>'
}

/**
 * Was auf eine Einheit entfallen ist, Posten für Posten — und darunter das
 * Ergebnis, um dessentwillen der Brief geöffnet wird.
 */
function eigenerAnteil(
  eintrag: Einzelabrechnung,
  gesamtaufstellung: Jahresabrechnung['gesamtaufstellung'],
): string {
  const kosten = eintrag.anteile
    .map((anteil, stelle) => ({ anteil, posten: gesamtaufstellung[stelle] }))
    .filter(({ anteil }) => anteil.kostenart !== null)
  const ruecklage = eintrag.anteile.find((anteil) => anteil.kostenart === null)
  const ruecklagenposten = gesamtaufstellung.find((posten) => posten.kostenart === null)
  const bloecke = [
    {
      titel: 'Zur Umlage auf evtl. Mieter bestimmte Kosten',
      anteile: kosten.filter(({ anteil }) => anteil.kostenart?.umlagefaehig),
    },
    {
      titel: 'Nicht zur Umlage auf evtl. Mieter bestimmte Kosten',
      anteile: kosten.filter(({ anteil }) => !anteil.kostenart?.umlagefaehig),
    },
  ]
  const kostenSummeCent = summe(kosten.map(({ anteil }) => anteil.betragCent))

  return (
    bloecke
      .filter((block) => block.anteile.length > 0)
      .map((block) =>
        tabelle({
          titel: `${block.titel} — ${eintrag.einheit.bezeichnung}`,
          spalten: [
            { kopf: 'Abrechnungsposten' },
            { kopf: 'Verteilt nach' },
            { kopf: 'Gesamt', zahl: true },
            { kopf: 'Ihr Anteil', zahl: true },
          ],
          zeilen: block.anteile.map(({ anteil, posten }) => {
            const nachweis = posten?.nachweis
            const gewicht = nachweis?.gewichte.find((wert) => wert.einheitId === eintrag.einheit.id)

            return [
              { wert: anteil.bezeichnung },
              {
                wert:
                  posten === undefined
                    ? 'Nicht überliefert'
                    : alsSchluesselwortMitPersonentagen(
                        posten.schluessel,
                        nachweis?.personenzeiten !== undefined,
                      ),
                nebenbei:
                  posten === undefined
                    ? 'Schlüsselwerte nicht überliefert.'
                    : alsSchluesselwert(posten.schluessel, {
                        gewicht: gewicht?.gewicht,
                        gesamtgewicht:
                          nachweis === null ? null : gewichtssumme(nachweis?.gewichte ?? []),
                        personentage: nachweis?.personenzeiten !== undefined,
                        festeZuordnungCent: anteil.betragCent,
                        verbrauch: anteil.verbrauch,
                        ueberliefert: nachweis !== null && gewicht !== undefined,
                      }),
              },
              { wert: posten === undefined ? 'Nicht überliefert' : alsKostenbetrag(posten.betragCent) },
              { wert: anteil.betragErfasst === false ? 'Nicht erfasst' : alsKostenbetrag(anteil.betragCent) },
            ]
          }),
          fuss: [
            [
              { wert: 'Zwischensumme', spannt: 3 },
              { wert: alsKostenbetrag(summe(block.anteile.map(({ anteil }) => anteil.betragCent))) },
            ],
          ],
          leer: 'Keine Kostenart erfasst.',
          ungeteilt: true,
        }),
      )
      .join('') +
    (ruecklage === undefined
      ? ''
      : tabelle({
          titel: `Zuführung zur Erhaltungsrücklage — ${eintrag.einheit.bezeichnung}`,
          spalten: [
            { kopf: 'Abrechnungsposten' },
            { kopf: 'Verteilt nach' },
            { kopf: 'Gesamt', zahl: true },
            { kopf: 'Ihr Anteil', zahl: true },
          ],
          zeilen: [
            [
              { wert: ruecklage.bezeichnung },
              {
                wert: alsSchluesselwortMitPersonentagen(
                  ruecklagenposten?.schluessel ?? null,
                  false,
                ),
              },
              {
                wert:
                  ruecklagenposten === undefined
                    ? 'Nicht überliefert'
                    : alsKostenbetrag(ruecklagenposten.betragCent),
              },
              { wert: alsKostenbetrag(ruecklage.betragCent) },
            ],
          ],
          ungeteilt: true,
        })) +
    tabelle({
      titel: `Kosten und Lasten — ${eintrag.einheit.bezeichnung}`,
      spalten: [{ kopf: 'Zusammenfassung' }, { kopf: 'Betrag', zahl: true }],
      zeilen: [
        [{ wert: 'Ihr Anteil an den Kosten' }, { wert: alsKostenbetrag(kostenSummeCent) }],
        ...(ruecklage === undefined
          ? []
          : [
              [
                { wert: 'Ihr Anteil an der Zuführung zur Erhaltungsrücklage' },
                { wert: alsKostenbetrag(ruecklage.betragCent) },
              ],
            ]),
        [{ wert: 'Ihr Anteil insgesamt' }, { wert: alsKostenbetrag(eintrag.kostenCent) }],
        [{ wert: 'Tatsächlich erfasste Vorschüsse' }, { wert: alsEuro(eintrag.vorschuesseCent) }],
        [{ wert: 'Zahlungssaldo' }, { wert: alsEuro(eintrag.zahlungssaldoCent) }],
      ],
      ungeteilt: true,
    }) +
    zahlungssaldoHinweis()
  )
}

/** Aufwendungen sind in der Verteilung negativ, auf dem Blatt positiv. */
function alsKostenbetrag(betragCent: number): string {
  return alsEuro(betragCent === 0 ? 0 : -betragCent)
}

/** Die einzelnen tatsächlichen Zahlungseingänge eines Eigentümers im Jahr. */
function vorschusszahlungen(zeile: Vorschusszeile, jahr: number): string {
  return tabelle({
    titel: `Ihre Vorschüsse ${jahr}`,
    spalten: [
      { kopf: 'Zuordnung' },
      { kopf: 'Zahlungstag' },
      { kopf: 'Betrag', zahl: true },
    ],
    zeilen: zeile.vorschuesse.map((zahlung) => [
      {
        wert:
          zahlung.zuordnungsmonat === null
            ? 'Ohne Monatszuordnung'
            : new Intl.DateTimeFormat('de-DE', { month: 'long' }).format(
                new Date(jahr, zahlung.zuordnungsmonat - 1, 1),
              ),
      },
      { wert: zahlung.datum === null ? 'Nicht erfasst' : alsTag(zahlung.datum) },
      { wert: alsEuro(zahlung.betragCent) },
    ]),
    fuss: [[{ wert: 'Summe', spannt: 2 }, { wert: alsEuro(zeile.summeCent) }]],
    leer: 'Keine Vorschüsse erfasst.',
    ungeteilt: true,
  })
}

/**
 * Die Zusammenfassung für den, dem mehrere Einheiten gehören: er zahlt einen
 * Betrag und will wissen, welchen.
 */
function zusammen(eigene: readonly Einzelabrechnung[]): string {
  return (
    zahlungssaldoHinweis() +
    tabelle({
      titel: 'Ihre Einheiten zusammen',
      spalten: [
        { kopf: 'Einheit' },
        { kopf: 'Kosten', zahl: true },
        { kopf: 'Geleistete Vorschüsse', zahl: true },
        { kopf: 'Zahlungssaldo', zahl: true },
      ],
      zeilen: eigene.map((eintrag) => [
        { wert: eintrag.einheit.bezeichnung },
        { wert: alsEuro(eintrag.kostenCent) },
        { wert: alsEuro(eintrag.vorschuesseCent) },
        { wert: alsEuro(eintrag.zahlungssaldoCent) },
      ]),
      fuss: [
        [
          { wert: 'Zusammen' },
          { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.kostenCent))) },
          { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.vorschuesseCent))) },
          { wert: alsEuro(summe(eigene.map((eintrag) => eintrag.zahlungssaldoCent))) },
        ],
      ],
      ungeteilt: true,
    })
  )
}

/**
 * Was die Gemeinschaft am Ende der Periode auf ihren Konten hatte. Die
 * Erhaltungsrücklage steht in der Fußzeile ein zweites Mal — nicht als Abzug,
 * sondern als Angabe darüber, welcher Teil des Vermögens gebunden ist.
 */
function vermoegen(uebersicht: Vermoegensuebersicht): string {
  return tabelle({
    titel: `Aus Bewegungen berechnetes Vermögen zum ${alsTag(uebersicht.stichtag)}`,
    spalten: [{ kopf: 'Bankkonto' }, { kopf: 'Berechneter Stand', zahl: true }],
    zeilen: uebersicht.bankkonten.map((konto) => [
      {
        wert: konto.bezeichnung,
        nebenbei: konto.zweck === 'erhaltungsruecklage' ? 'Erhaltungsrücklage' : 'Bewirtschaftung',
      },
      {
        wert:
          konto.anfangsbestandCent === null || konto.anfangsjahr === null
            ? 'Anfangsbestand fehlt'
            : alsEuro(konto.standCent),
      },
    ]),
    fuss:
      uebersicht.bankkonten.length === 0
        ? []
        : [
            [{ wert: 'Vermögen der Gemeinschaft' }, { wert: uebersicht.summeCent === null ? 'Nicht berechenbar' : alsEuro(uebersicht.summeCent) }],
            ...(uebersicht.erhaltungsruecklageCent === null
              ? []
              : [
                  [
                    { wert: 'davon Erhaltungsrücklage' },
                    { wert: alsEuro(uebersicht.erhaltungsruecklageCent) },
                  ],
                ]),
          ],
    leer: 'Kein Bankkonto angelegt.',
    ungeteilt: true,
  })
}
