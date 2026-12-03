import {
  alsEuro,
  alsSchluesselwort,
  summe,
  unverteiltNachSchluessel,
} from '../darstellung/format.ts'
import {
  Eingabefehler,
  type GemeinschaftStammdaten,
  type Planvorschuss,
  type Verteilungsposten,
  type Wirtschaftsplan,
} from '../gemeinschaft/begriffe.ts'
import { vollstaendigkeitsmeldung } from '../gemeinschaft/vollstaendigkeit.ts'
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
      untertitel: `Geplante Vorschüsse für ${eigentuemer.name} — Wirtschaftsperiode ${plan.jahr}`,
      drucktag,
      absender: alsAbsender(erfasst),
      empfaenger: { name: eigentuemer.name, anschrift: eigentuemer.anschrift },
      anschreiben: erfasst.dokument.anschreibenWirtschaftsplan,
      fusszeile: erfasst.dokument.fusszeile,
      abschnitte: [
        geplanteKosten(plan, plan.jahr),
        ...eigene.map((eintrag) => eigenerVorschuss(plan, eintrag, eigene.length === 1)),
        ...(eigene.length > 1 ? [zusammen(eigene, plan.jahr)] : []),
      ],
    }),
  }
}

/**
 * Was die Gemeinschaft im kommenden Jahr aufzubringen plant und wonach es
 * verteilt wird. Es steht auf dem Blatt jedes Eigentümers: ohne die Gesamtsumme
 * ließe sich der eigene Vorschuss nicht nachrechnen.
 */
function geplanteKosten(plan: Wirtschaftsplan, jahr: number): string {
  const unverteilt = plan.verteiltCent !== plan.kostenCent

  return tabelle({
    titel: `Geplante Kosten ${jahr}`,
    spalten: [{ kopf: 'Kostenart' }, { kopf: 'Umlageschlüssel' }, { kopf: 'Geplant', zahl: true }],
    zeilen: plan.posten.map((posten) => [
      { wert: posten.bezeichnung },
      {
        wert: alsSchluesselwort(posten.schluessel),
        nebenbei: [
          alsGesamtschluesselwert(posten.schluessel, {
            gesamtgewicht: summe(
              posten.anteile.map((anteil) => anteil.gewicht ?? 0),
            ),
            personentage: posten.personenzeiten !== undefined,
            verbrauch: posten.verbrauch,
            ueberliefert: true,
          }),
          posten.verteilbar || posten.betragCent === 0
            ? undefined
            : unverteiltNachSchluessel(posten.schluessel),
        ]
          .filter((text): text is string => text !== undefined)
          .join(' · ') || undefined,
      },
      { wert: alsEuro(posten.betragCent) },
    ]),
    fuss:
      plan.posten.length === 0
        ? []
        : [
            [{ wert: 'Geplante Kosten insgesamt', spannt: 2 }, { wert: alsEuro(plan.kostenCent) }],
            ...(unverteilt
              ? [
                  [
                    { wert: 'davon auf die Einheiten verteilt', spannt: 2 },
                    { wert: alsEuro(plan.verteiltCent) },
                  ],
                ]
              : []),
          ],
    leer: 'Keine Kostenart erfasst.',
  })
}

/**
 * Was auf eine Einheit entfällt, Posten für Posten — und darunter der Vorschuss,
 * um dessentwillen der Brief geöffnet wird.
 */
function eigenerVorschuss(
  plan: Wirtschaftsplan,
  eintrag: Planvorschuss,
  mitMonatsrate: boolean,
): string {
  const stelle = plan.einheiten.findIndex((einheit) => einheit.id === eintrag.einheit.id)

  return tabelle({
    titel: `Ihr Vorschuss — ${eintrag.einheit.bezeichnung}`,
    spalten: [
      { kopf: 'Kostenart' },
      { kopf: 'Ausgangsbetrag', zahl: true },
      { kopf: 'Schlüsselwert' },
      { kopf: 'Ihr Jahresanteil', zahl: true },
    ],
    zeilen: plan.posten.map((posten: Verteilungsposten) => {
      const anteil = posten.anteile[stelle]
      return [
        {
          wert: posten.bezeichnung,
          nebenbei: alsSchluesselwort(posten.schluessel),
        },
        { wert: alsEuro(posten.betragCent) },
        {
          wert: alsSchluesselwert(posten.schluessel, {
            gewicht: anteil?.gewicht,
            gesamtgewicht: summe(posten.anteile.map((wert) => wert.gewicht ?? 0)),
            personentage: posten.personenzeiten !== undefined,
            festeZuordnungCent: anteil?.betragCent,
            verbrauch: anteil?.verbrauch,
            ueberliefert: true,
          }),
        },
        { wert: alsEuro(anteil?.betragCent ?? 0) },
      ]
    }),
    fuss: [
      [{ wert: `Jahresvorschuss ${plan.jahr}`, spannt: 3 }, { wert: alsEuro(eintrag.vorschussCent) }],
      ...(mitMonatsrate
        ? [
            [
              { wert: 'Abgeleitete Monatsrate (Jahresvorschuss ÷ 12, auf Cent gerundet)', spannt: 3 },
              { wert: alsEuro(monatsrateCent(eintrag.vorschussCent)) },
            ],
          ]
        : []),
    ],
    leer: 'Keine Kostenart erfasst.',
    ungeteilt: true,
  })
}

/**
 * Die Zusammenfassung für den, dem mehrere Einheiten gehören: er zahlt einen
 * Betrag und will wissen, welchen.
 */
function zusammen(eigene: readonly Planvorschuss[], jahr: number): string {
  const jahresvorschussCent = summe(eigene.map((eintrag) => eintrag.vorschussCent))

  return tabelle({
    titel: 'Ihre Einheiten zusammen',
    spalten: [{ kopf: 'Einheit' }, { kopf: `Jahresvorschuss ${jahr}`, zahl: true }],
    zeilen: eigene.map((eintrag) => [
      { wert: eintrag.einheit.bezeichnung },
      { wert: alsEuro(eintrag.vorschussCent) },
    ]),
    fuss: [
      [
        { wert: 'Jahresvorschuss zusammen' },
        { wert: alsEuro(jahresvorschussCent) },
      ],
      [
        { wert: 'Abgeleitete Monatsrate (Jahresvorschuss ÷ 12, auf Cent gerundet)' },
        { wert: alsEuro(monatsrateCent(jahresvorschussCent)) },
      ],
    ],
    ungeteilt: true,
  })
}

/** Die Monatsrate ist ein Zwölftel des Jahresvorschusses, gerundet auf volle Cent. */
function monatsrateCent(jahresvorschussCent: number): number {
  return Math.round(jahresvorschussCent / 12)
}
