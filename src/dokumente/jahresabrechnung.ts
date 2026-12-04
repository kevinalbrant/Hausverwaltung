import {
  alsEuro,
  alsTag,
  alsSchluesselwortFuerFassung,
  jahreskontostandAbweichung,
  jahreskontostandHerkunftwort,
  summe,
  unverteiltNachSchluessel,
} from '../darstellung/format.ts'
import { gewichtssumme } from '../rechnen/verteilung.ts'
import { alsGesamtschluesselwert, alsSchluesselwert } from './rechenweg.ts'
import {
  Eingabefehler,
  type Abrechnungsposten,
  type Einzelabrechnung,
  type GemeinschaftStammdaten,
  type Jahresabrechnung,
  type Vermoegensuebersicht,
} from '../gemeinschaft/begriffe.ts'
import { istZufuehrungZurErhaltungsruecklage } from '../gemeinschaft/verteilung-begriffe.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
import {
  alsAbsender,
  blatt,
  dateiname,
  erfassteStammdaten,
  tabelle,
  type Absender,
  type Dokument,
  type Zelle,
} from './blatt.ts'

/**
 * Die Dokumente, die die verwaltende Person tatsächlich verschickt: die
 * Gesamtabrechnung für die eigenen Unterlagen und je Eigentümer eine
 * Einzelabrechnung.
 *
 * Beide entstehen aus einer abgeschlossenen Fassung und tragen deren Nummer.
 * Aus einer offenen Periode entsteht keines: ein Dokument im Umlauf, dessen
 * Zahlen sich morgen ändern können, wäre genau das, wogegen die
 * Fassungsverwaltung gebaut ist (ADR-0005).
 *
 * Gerechnet wird hier nichts. Was auf dem Blatt steht, ist die Jahresabrechnung,
 * die auch am Bildschirm steht — sonst gäbe es zwei Rechnungen, die
 * voneinander abweichen könnten.
 */

/** Die Gesamtabrechnung: alle Posten, alle Einheiten, das Vermögen. */
export function gesamtabrechnung(
  abrechnung: Jahresabrechnung,
  stammdaten: GemeinschaftStammdaten | null,
  drucktag: string,
): Dokument {
  const grund = grundlage(abrechnung, stammdaten)
  const titel = `Jahresabrechnung ${grund.jahr}`
  const bankbestaende = jahreskontostaende(abrechnung, grund.jahr)

  return {
    titel,
    dateiname: dateiname([titel, `Fassung ${grund.fassung}`, 'Gesamtabrechnung']),
    html: blatt({
      titel,
      untertitel: `Gesamtabrechnung der Wirtschaftsperiode ${grund.jahr} — Fassung ${grund.fassung}`,
      vermerk: `Fassung ${grund.fassung}`,
      drucktag,
      absender: grund.absender,
      fusszeile: grund.stammdaten.dokument.fusszeile,
      abschnitte: [
        gesamtaufstellung(abrechnung, grund.jahr),
        ...rechenwege(abrechnung, abrechnung.einzelabrechnungen),
        ...(bankbestaende === null ? [] : [bankbestaende]),
        einheitenuebersicht(abrechnung, grund.jahr),
        ...(abrechnung.vermoegen === null ? [] : [vermoegen(abrechnung.vermoegen)]),
      ],
    }),
  }
}

/**
 * Die Einzelabrechnung eines Eigentümers — ein eigenständiges Blatt, das die
 * Zahlen der anderen Eigentümer nicht enthält.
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
): Dokument {
  const grund = grundlage(abrechnung, stammdaten)
  const eigene = abrechnung.einzelabrechnungen.filter(
    (eintrag) => eintrag.einheit.eigentuemer.id === eigentuemerId,
  )

  const erste = eigene[0]
  if (erste === undefined) {
    throw new Eingabefehler(
      `In der Jahresabrechnung ${grund.jahr}, Fassung ${grund.fassung}, gehört keine Einheit dem ` +
        'Eigentümer mit der Kennung ' +
        `${eigentuemerId}. Ohne eigene Einheit gibt es nichts abzurechnen.`,
    )
  }
  const eigentuemer = erste.einheit.eigentuemer
  const titel = `Jahresabrechnung ${grund.jahr}`

  return {
    titel,
    dateiname: dateiname([titel, `Fassung ${grund.fassung}`, eigentuemer.name]),
    html: blatt({
      titel,
      untertitel: `Einzelabrechnung für ${eigentuemer.name} — Fassung ${grund.fassung}`,
      vermerk: `Fassung ${grund.fassung}`,
      drucktag,
      absender: grund.absender,
      empfaenger: { name: eigentuemer.name, anschrift: eigentuemer.anschrift },
      anschreiben: grund.stammdaten.dokument.anschreibenJahresabrechnung,
      fusszeile: grund.stammdaten.dokument.fusszeile,
      abschnitte: [
        gesamtaufstellung(abrechnung, grund.jahr),
        zahlungssaldoHinweis(),
        ...eigene.map((eintrag) => eigenerAnteil(eintrag, abrechnung.gesamtaufstellung)),
        ...(eigene.length > 1 ? [zusammen(eigene)] : []),
        ...(abrechnung.vermoegen === null ? [] : [vermoegen(abrechnung.vermoegen)]),
      ],
    }),
  }
}

/**
 * Was jedes Dokument voraussetzt: erfasste Stammdaten und eine Fassung, deren
 * Nummer es tragen kann.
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
  readonly fassung: number
  readonly stammdaten: GemeinschaftStammdaten
  readonly absender: Absender
} {
  const erfasst = erfassteStammdaten(stammdaten)
  if (abrechnung.jahr === null) {
    throw new Eingabefehler(
      'Noch keine Wirtschaftsperiode angelegt — es gibt nichts, worüber ein Dokument berichten könnte.',
    )
  }
  if (abrechnung.fassung === null) {
    throw new Eingabefehler(
      `Die Wirtschaftsperiode ${abrechnung.jahr} ist nicht abgeschlossen. Ein Dokument entsteht ` +
        'erst aus einer Fassung: was verschickt wird, muss die Nummer des Standes tragen, den ' +
        'der Empfänger in der Hand hält.',
    )
  }
  if (!abrechnung.vollstaendigkeit.vollstaendig) {
    throw new Eingabefehler(
      `Jahresabrechnung ${abrechnung.jahr} nicht vollständig: ${vollstaendigkeitsmeldung(abrechnung.vollstaendigkeit)}`,
    )
  }

  return {
    jahr: abrechnung.jahr,
    fassung: abrechnung.fassung,
    stammdaten: erfasst,
    absender: alsAbsender(erfasst),
  }
}

/**
 * Was die Periode gekostet hat und wonach es verteilt wurde. Steht auf beiden
 * Dokumenten: es sind die Kosten der Gemeinschaft und keine Zahl eines
 * einzelnen Eigentümers.
 */
function gesamtaufstellung(abrechnung: Jahresabrechnung, jahr: number): string {
  const unverteilt = abrechnung.verteiltCent !== abrechnung.kostenCent

  return tabelle({
    titel: `Gesamtaufstellung ${jahr}`,
    spalten: [{ kopf: 'Posten' }, { kopf: 'Umlageschlüssel' }, { kopf: 'Betrag', zahl: true }],
    zeilen: abrechnung.gesamtaufstellung.map((posten) => [
      { wert: posten.bezeichnung, nebenbei: postenhinweis(posten) },
      {
        wert: alsSchluesselwortFuerFassung(
          posten.schluessel,
          posten.nachweis?.personenzeiten !== undefined,
        ),
        nebenbei: [
          alsGesamtschluesselwert(posten.schluessel, {
            gesamtgewicht:
              posten.nachweis === null
                ? null
                : gewichtssumme(posten.nachweis.gewichte),
            personentage: posten.nachweis?.personenzeiten !== undefined,
            verbrauch: posten.verbrauch,
            ueberliefert: posten.nachweis !== null,
          }),
          posten.verteilbar || posten.betragCent === 0
            ? undefined
            : unverteilbarkeit(posten),
        ]
          .filter((text): text is string => text !== undefined)
          .join(' · ') || undefined,
      },
      { wert: alsEuro(posten.betragCent) },
    ]),
    fuss:
      abrechnung.gesamtaufstellung.length === 0
        ? []
        : [
            [
              { wert: 'Gesamtsumme der umlagerelevanten Kosten', spannt: 2 },
              { wert: alsEuro(abrechnung.kostenCent) },
            ],
            ...(unverteilt
              ? [
                  [
                    { wert: 'davon auf die Einheiten verteilt', spannt: 2 },
                    { wert: alsEuro(abrechnung.verteiltCent) },
                  ],
                ]
              : []),
          ],
    leer: 'Keine Kostenart erfasst.',
  })
}

/** Je Kostenart der eingefrorene Schlüsselwert und der Anteil jeder Einheit. */
function rechenwege(
  abrechnung: Jahresabrechnung,
  eintraege: readonly Einzelabrechnung[],
): readonly string[] {
  return abrechnung.gesamtaufstellung.map((posten, stelle) => {
    const nachweis = posten.nachweis
    const gewichte = nachweis?.gewichte ?? []
    const gesamtgewicht =
      nachweis === null ? null : gewichtssumme(gewichte)
    const schluessel = alsSchluesselwortFuerFassung(
      posten.schluessel,
      nachweis?.personenzeiten !== undefined,
    )

    return tabelle({
      titel: `Rechenweg: ${posten.bezeichnung} · Ausgangsbetrag ${alsEuro(posten.betragCent)} · ${schluessel}`,
      spalten: [{ kopf: 'Einheit' }, { kopf: 'Schlüsselwert' }, { kopf: 'Euroanteil', zahl: true }],
      zeilen: eintraege.map((eintrag) => {
        const anteil = eintrag.anteile[stelle]
        const gewicht = gewichte.find((wert) => wert.einheitId === eintrag.einheit.id)

        return [
          {
            wert: eintrag.einheit.bezeichnung,
            nebenbei: eintrag.einheit.eigentuemer.name,
          },
          {
            wert: alsSchluesselwert(posten.schluessel, {
              gewicht: gewicht?.gewicht,
              gesamtgewicht,
              personentage: nachweis?.personenzeiten !== undefined,
              festeZuordnungCent: anteil?.betragCent,
              verbrauch: anteil?.verbrauch,
              ueberliefert: nachweis !== null && gewicht !== undefined,
            }),
          },
          {
            wert:
              anteil === undefined || anteil.betragErfasst === false
                ? 'Nicht erfasst'
                : alsEuro(anteil.betragCent),
          },
        ]
      }),
      leer: 'Keine Einheit angelegt.',
      ungeteilt: true,
    })
  })
}

/** Alte Fassungen ohne Zeitnachweis dürfen keine neue Rechenweise behaupten. */
function unverteilbarkeit(posten: Abrechnungsposten): string {
  if (posten.schluessel === 'personenzahl' && posten.nachweis?.personenzeiten === undefined) {
    return 'Personenzahl im Jahreswert fehlt — dieser Betrag bleibt unverteilt.'
  }
  return unverteiltNachSchluessel(posten.schluessel)
}

/**
 * Die unabhängig erfassten Anfangs- und Endbestände gehören neben die
 * Kostenaufstellung, nicht in die aus Bewegungen berechnete Vermögensübersicht.
 * Eine historische Fassung ohne diese Angaben lässt die Tabelle aus: heutige
 * Eingaben dürfen ihr keine fremde Herkunft nachreichen.
 */
function jahreskontostaende(abrechnung: Jahresabrechnung, jahr: number): string | null {
  const staende = abrechnung.jahreskontostaende
  if (staende === null || staende.length === 0) return null

  return tabelle({
    titel: `Jahresbestände je Bankkonto ${jahr}`,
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
    leer: 'Kein Bankkonto angelegt.',
    ungeteilt: true,
  })
}

/** Der eine Posten ohne Kostenart braucht die Erklärung, warum er dort steht. */
function postenhinweis(posten: Abrechnungsposten): string | undefined {
  if (!istZufuehrungZurErhaltungsruecklage(posten)) return undefined

  if (posten.nachweis?.herkunft === 'jahresbetrag') {
    return (
      'Separat als Jahresbetrag erfasst: ' +
      alsEuro(posten.nachweis.nettoZugefuehrtCent ?? 0) +
      ' netto zugeführt; historische Umbuchungen sind nicht zusätzlich angesetzt.'
    )
  }

  if (posten.nachweis === null) {
    return 'Zuführung zur Erhaltungsrücklage — kein Aufwand der Gemeinschaft, aber von den Eigentümern aufzubringen.'
  }

  return 'Aus historischen Umbuchungen abgeleitet — kein Aufwand der Gemeinschaft, aber von den Eigentümern aufzubringen.'
}

/**
 * Alle Einheiten nebeneinander: was jede gekostet hat, was für sie gezahlt
 * wurde und was daraus folgt. Nur auf der Gesamtabrechnung — sie ist das
 * Blatt, das alles nebeneinanderlegt.
 */
function einheitenuebersicht(abrechnung: Jahresabrechnung, jahr: number): string {
  const eintraege = abrechnung.einzelabrechnungen

  const hinweis =
    abrechnung.nichtZugeordneteVorschuesseCent === 0
      ? ''
      : `\n<p class="hinweis">${alsEuro(abrechnung.nichtZugeordneteVorschuesseCent)} an Vorschüssen stehen in keiner Einzelabrechnung: sie stammen von jemandem, dem keine Einheit gehört.</p>`

  return (
    gegenueberstellung({
      titel: `Einzelabrechnungen ${jahr}`,
      eintraege,
      mitEigentuemer: true,
      summenwort: 'Summe',
      leer: 'Keine Einheit angelegt.',
    }) + hinweis
  )
}

/**
 * Einheiten nebeneinander: Kosten, tatsächlich geleistete Vorschüsse und
 * Zahlungssaldo je Zeile.
 *
 * Dieselbe Tabelle trägt die Gesamtabrechnung — dort alle Einheiten — und die
 * Einzelabrechnung eines Eigentümers mit mehreren — dort seine. Nur der
 * Eigentümername unter der Einheit unterscheidet sie: wer sein eigenes Blatt
 * liest, weiß, wem die Wohnungen gehören.
 */
function gegenueberstellung(eigenschaften: {
  readonly titel: string
  readonly eintraege: readonly Einzelabrechnung[]
  readonly mitEigentuemer: boolean
  readonly summenwort: string
  readonly leer?: string
}): string {
  const { titel, eintraege, mitEigentuemer, summenwort, leer } = eigenschaften

  return zahlungssaldoHinweis() + tabelle({
    titel,
    spalten: [
      { kopf: 'Einheit' },
      { kopf: 'Kosten', zahl: true },
      { kopf: 'Geleistete Vorschüsse', zahl: true },
      { kopf: 'Zahlungssaldo', zahl: true },
    ],
    zeilen: eintraege.map((eintrag) => [
      {
        wert: eintrag.einheit.bezeichnung,
        ...(mitEigentuemer ? { nebenbei: eintrag.einheit.eigentuemer.name } : {}),
      },
      { wert: alsEuro(eintrag.kostenCent) },
      { wert: alsEuro(eintrag.vorschuesseCent) },
      { wert: alsEuro(eintrag.zahlungssaldoCent) },
    ]),
    fuss: eintraege.length === 0 ? [] : [summenzeile(summenwort, eintraege)],
    ...(leer === undefined ? {} : { leer }),
    // Die eigenen Einheiten sind wenige und bleiben beisammen; die Aufstellung
    // aller acht auf der Gesamtabrechnung muss umbrechen dürfen.
    ungeteilt: !mitEigentuemer,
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
  return tabelle({
    titel: `Ihr Anteil — ${eintrag.einheit.bezeichnung}`,
    spalten: [
      { kopf: 'Kostenart' },
      { kopf: 'Ausgangsbetrag', zahl: true },
      { kopf: 'Schlüsselwert' },
      { kopf: 'Ihr Euroanteil', zahl: true },
    ],
    zeilen: eintrag.anteile.map((anteil, stelle) => {
      const posten = gesamtaufstellung[stelle]
      const nachweis = posten?.nachweis
      const gewicht = nachweis?.gewichte.find((wert) => wert.einheitId === eintrag.einheit.id)

      return [
        {
          wert: anteil.bezeichnung,
          nebenbei:
            posten === undefined
              ? undefined
              : alsSchluesselwortFuerFassung(
                  posten.schluessel,
                  nachweis?.personenzeiten !== undefined,
                ),
        },
        { wert: posten === undefined ? 'Nicht überliefert' : alsEuro(posten.betragCent) },
        {
          wert:
            posten === undefined
              ? 'Schlüsselwerte dieser Fassung nicht überliefert.'
              : alsSchluesselwert(posten.schluessel, {
                  gewicht: gewicht?.gewicht,
                  gesamtgewicht:
                    nachweis === null
                      ? null
                      : gewichtssumme(nachweis?.gewichte ?? []),
                  personentage: nachweis?.personenzeiten !== undefined,
                  festeZuordnungCent: anteil.betragCent,
                  verbrauch: anteil.verbrauch,
                  ueberliefert: nachweis !== null && gewicht !== undefined,
                }),
        },
        {
          wert:
            anteil.betragErfasst === false ? 'Nicht erfasst' : alsEuro(anteil.betragCent),
        },
      ]
    }),
    fuss: [
      [{ wert: 'Ihre Kosten', spannt: 3 }, { wert: alsEuro(eintrag.kostenCent) }],
      [
        { wert: 'Ihre geleisteten Vorschüsse', spannt: 3 },
        { wert: alsEuro(eintrag.vorschuesseCent) },
      ],
      [{ wert: 'Zahlungssaldo', spannt: 3 }, { wert: alsEuro(eintrag.zahlungssaldoCent) }],
    ],
    leer: 'Keine Kostenart erfasst.',
    ungeteilt: true,
  })
}

/**
 * Die Zusammenfassung für den, dem mehrere Einheiten gehören: er zahlt einen
 * Betrag und will wissen, welchen.
 */
function zusammen(eigene: readonly Einzelabrechnung[]): string {
  return gegenueberstellung({
    titel: 'Ihre Einheiten zusammen',
    eintraege: eigene,
    mitEigentuemer: false,
    summenwort: 'Zusammen',
  })
}

/** Dieselbe Fußzeile für jede Aufstellung von Einzelabrechnungen. */
function summenzeile(wort: string, eintraege: readonly Einzelabrechnung[]): readonly Zelle[] {
  return [
    { wert: wort },
    { wert: alsEuro(summe(eintraege.map((eintrag) => eintrag.kostenCent))) },
    { wert: alsEuro(summe(eintraege.map((eintrag) => eintrag.vorschuesseCent))) },
    { wert: alsEuro(summe(eintraege.map((eintrag) => eintrag.zahlungssaldoCent))) },
  ]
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
