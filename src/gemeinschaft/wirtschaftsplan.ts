import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Einheit,
  type GeplanteKosten,
  type Planvorschuss,
  type RuecklagenVorjahrSchluessel,
  type Rueckstandszeile,
  type Verteilungsposten,
  type Vorschusszeile,
  type Wirtschaftsplan,
  type WirtschaftsplanEinheitswerteEingabe,
  type WirtschaftsplanPlanwerteEingabe,
} from './begriffe.ts'
import { einheitenDerPeriode } from './einheiten.ts'
import { geltendeFassung, pruefeOffen } from './fassungen.ts'
import { bestimmeVollstaendigkeit } from './vollstaendigkeit.ts'
import { fuerPeriode as personenzahlenFuerPeriode } from './personenzahlen.ts'
import {
  erhaltungsruecklageVerteilen,
  postenJeKostenart,
  ruecklagenVorjahrVerteilen,
} from './verteilungsposten.ts'
import { ruecklagenVorjahrSchluesseltypen } from './wirtschaftsplan-begriffe.ts'
import { uebersicht as vorschussuebersicht } from './vorschuesse.ts'
import { liste as periodenliste, pruefeAngelegt, schreibeInEinemZug } from './wirtschaftsperioden.ts'

/**
 * Die Vorausschau auf eine Wirtschaftsperiode: geplante Kosten, bisherige
 * Monatsraten je Einheit und eine geplante Jahressumme der Rücklage.
 *
 * Die Kostenanteile werden durch dieselbe Verteilung gerechnet, die auch die
 * Jahresabrechnung benutzt: derselbe Umlageschlüssel derselben Periode,
 * dieselben Gewichte, dieselbe Restcent-Zuteilung. Die Jahressumme der Rücklage
 * folgt durch denselben Rücklagenschlüssel auf die Einheiten.
 *
 * Aus dem Plan entsteht keine Sollstellung (ADR-0001). Der Rückstand, den diese
 * Auskunft zeigt, ist nichts Gebuchtes, sondern eine Differenz: geplanter
 * Vorschuss gegen tatsächlich erfassten Zahlungseingang. Verfolgt wird er
 * nicht — ein Mahnwesen gibt es hier nicht.
 */

/**
 * Ersetzt die geplanten Kosten der Periode vollständig.
 *
 * Was hier nicht steht, ist danach nicht geplant — die Angabe ist eine Liste
 * und keine Folge von Einzeländerungen, weil sie im Formular auch als Liste
 * gepflegt wird: neben jeder Kostenart ein Betrag, und die leeren gehören
 * ebenso dazu wie die gefüllten.
 */
export function festlegen(
  datenbank: DatabaseSync,
  jahr: number,
  geplanteKosten: readonly GeplanteKosten[],
): void {
  pruefeAngelegt(datenbank, jahr)
  // Wie beim Umlageschlüssel: was eine abgeschlossene Periode betrifft, ist
  // danach nur noch lesbar.
  pruefeOffen(datenbank, jahr, 'Wirtschaftsplan')

  if (!Array.isArray(geplanteKosten)) {
    throw new Eingabefehler('Wirtschaftsplan: erwartet wird eine Liste je Kostenart.')
  }
  for (const eintrag of geplanteKosten) {
    pruefeForm('Geplante Kosten', [
      ['kostenartId', eintrag?.kostenartId, 'ganzzahlAbNull'],
      ['betragCent', eintrag?.betragCent, 'ganzzahl'],
    ])
  }

  // Die Periode ist hier bereits geprüft; ein Verweis ins Leere kann deshalb
  // nur noch die Kostenart meinen.
  schreibeInEinemZug(
    datenbank,
    'Der Wirtschaftsplan nennt eine Kostenart, die es nicht gibt.',
    () => {
      datenbank.prepare('DELETE FROM geplante_kosten WHERE jahr = ?').run(jahr)
      for (const eintrag of geplanteKosten) {
        datenbank
          .prepare('INSERT INTO geplante_kosten (jahr, kostenart_id, betrag_cent) VALUES (?, ?, ?)')
          .run(jahr, eintrag.kostenartId, eintrag.betragCent)
      }
    },
  )
}

/** Speichert die Rücklagensummen für Planjahr und Vorjahresvergleich. */
export function planwerteFestlegen(
  datenbank: DatabaseSync,
  jahr: number,
  eingabe: WirtschaftsplanPlanwerteEingabe,
): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Wirtschaftsplan')

  if (typeof eingabe !== 'object' || eingabe === null) {
    throw new Eingabefehler('Wirtschaftsplan: erwartet werden Rücklagen-Planwerte.')
  }
  if (eingabe.ruecklagenGesamtCent !== null) {
    pruefeForm('Jahresrücklage im Wirtschaftsplan', [
      ['ruecklagenGesamtCent', eingabe.ruecklagenGesamtCent, 'ganzzahlAbNull'],
    ])
  }
  const vorjahrCent = eingabe.ruecklagenVorjahrGesamtCent ?? null
  if (vorjahrCent !== null) {
    pruefeForm('Rücklage im Vorjahr', [['betragCent', vorjahrCent, 'ganzzahlAbNull']])
  }
  const vorjahrSchluessel = eingabe.ruecklagenVorjahrSchluessel ?? null
  if (
    vorjahrSchluessel !== null &&
    !ruecklagenVorjahrSchluesseltypen.includes(vorjahrSchluessel)
  ) {
    throw new Eingabefehler('Wirtschaftsplan: unbekannter Umlageschlüssel für die Vorjahresrücklage.')
  }

  if (eingabe.einheitswerte !== undefined) {
    if (!Array.isArray(eingabe.einheitswerte)) {
      throw new Eingabefehler('Wirtschaftsplan: Monatswerte müssen eine Liste je Einheit sein.')
    }
    const erwartet = new Set(einheitenDerPeriode(datenbank, jahr).map((einheit) => einheit.id))
    const erhalten = new Set<number>()
    for (const wert of eingabe.einheitswerte) {
      pruefeForm('Wirtschaftsplan-Monatsrate', [
        ['einheitId', wert?.einheitId, 'ganzzahlAbNull'],
        ['bisherigerVorschussMonatlichCent', wert?.bisherigerVorschussMonatlichCent, 'ganzzahlAbNull'],
      ])
      if (!erwartet.has(wert.einheitId) || erhalten.has(wert.einheitId)) {
        throw new Eingabefehler(
          'Wirtschaftsplan: Monatswerte müssen genau einmal je Einheit der Periode vorliegen.',
        )
      }
      erhalten.add(wert.einheitId)
    }
    if (erhalten.size !== erwartet.size) {
      throw new Eingabefehler(
        'Wirtschaftsplan: die bisherige Monatsrate muss genau einmal je Einheit vorliegen.',
      )
    }
  }

  schreibeInEinemZug(datenbank, 'Planwerte konnten nicht gespeichert werden.', () => {
    if (eingabe.einheitswerte !== undefined) {
      datenbank.prepare('DELETE FROM wirtschaftsplan_einheit WHERE jahr = ?').run(jahr)
      const einfuegen = datenbank.prepare(
        `INSERT INTO wirtschaftsplan_einheit (
           jahr, einheit_id, bisheriger_vorschuss_monatlich_cent
         ) VALUES (?, ?, ?)`,
      )
      for (const wert of eingabe.einheitswerte) {
        einfuegen.run(jahr, wert.einheitId, wert.bisherigerVorschussMonatlichCent)
      }
    }

    if (eingabe.ruecklagenGesamtCent === null) {
      datenbank.prepare('DELETE FROM wirtschaftsplan_ruecklage_jahr WHERE jahr = ?').run(jahr)
    } else {
      datenbank
        .prepare(
          `INSERT INTO wirtschaftsplan_ruecklage_jahr (jahr, betrag_cent) VALUES (?, ?)
           ON CONFLICT (jahr) DO UPDATE SET betrag_cent = excluded.betrag_cent`,
        )
        .run(jahr, eingabe.ruecklagenGesamtCent)
    }

    if (vorjahrCent === null && vorjahrSchluessel === null) {
      datenbank.prepare('DELETE FROM wirtschaftsplan_ruecklage_vorjahr WHERE jahr = ?').run(jahr)
    } else {
      datenbank
        .prepare(
          `INSERT INTO wirtschaftsplan_ruecklage_vorjahr (jahr, betrag_cent, umlageschluessel)
           VALUES (?, ?, ?)
           ON CONFLICT (jahr) DO UPDATE SET
             betrag_cent = excluded.betrag_cent,
             umlageschluessel = excluded.umlageschluessel`,
        )
        .run(jahr, vorjahrCent, vorjahrSchluessel)
    }
  })
}

/** Übernimmt Rücklagensumme und Rücklagenschlüssel aus dem letzten vorhandenen Jahr. */
export function vorjahrUebernehmen(datenbank: DatabaseSync, jahr: number): void {
  const vorher = datenbank
    .prepare('SELECT MAX(jahr) AS jahr FROM wirtschaftsperiode WHERE jahr < ?')
    .get(jahr)?.['jahr']
  if (vorher === null || vorher === undefined) return
  const vorjahr = Number(vorher)

  schreibeInEinemZug(datenbank, 'Planwerte konnten nicht aus dem Vorjahr übernommen werden.', () => {
    datenbank
      .prepare(
        `INSERT INTO wirtschaftsplan_ruecklage_jahr (jahr, betrag_cent)
         SELECT ?, betrag_cent FROM wirtschaftsplan_ruecklage_jahr WHERE jahr = ?`,
      )
      .run(jahr, vorjahr)
    datenbank
      .prepare(
        `INSERT INTO erhaltungsruecklage_umlageschluessel (jahr, typ)
         SELECT ?, typ FROM erhaltungsruecklage_umlageschluessel WHERE jahr = ?`,
      )
      .run(jahr, vorjahr)
    datenbank
      .prepare(
        `INSERT INTO erhaltungsruecklage_fester_anteil (jahr, einheit_id, gewicht)
         SELECT ?, einheit_id, gewicht FROM erhaltungsruecklage_fester_anteil WHERE jahr = ?`,
      )
      .run(jahr, vorjahr)
    datenbank
      .prepare(
        `INSERT INTO erhaltungsruecklage_fester_eurobetrag (jahr, einheit_id, betrag_cent)
         SELECT ?, einheit_id, betrag_cent FROM erhaltungsruecklage_fester_eurobetrag WHERE jahr = ?`,
      )
      .run(jahr, vorjahr)
    datenbank
      .prepare(
        `INSERT INTO erhaltungsruecklage_verbrauchsverteilung (jahr, masseinheit, dezimalstellen)
         SELECT ?, masseinheit, dezimalstellen FROM erhaltungsruecklage_verbrauchsverteilung WHERE jahr = ?`,
      )
      .run(jahr, vorjahr)
    datenbank
      .prepare(
        `INSERT INTO erhaltungsruecklage_verbrauchsmenge (jahr, einheit_id, menge)
         SELECT ?, einheit_id, menge FROM erhaltungsruecklage_verbrauchsmenge WHERE jahr = ?`,
      )
      .run(jahr, vorjahr)
    datenbank
      .prepare(
        `INSERT INTO wirtschaftsplan_ruecklage_vorjahr (jahr, betrag_cent, umlageschluessel)
         SELECT ?, plan.betrag_cent,
           CASE WHEN schluessel.typ IN (
             'wohnflaeche', 'einheitenzahl', 'personenzahl', 'miteigentumsanteil'
           ) THEN schluessel.typ ELSE NULL END
         FROM wirtschaftsplan_ruecklage_jahr AS plan
         LEFT JOIN erhaltungsruecklage_umlageschluessel AS schluessel
           ON schluessel.jahr = plan.jahr
         WHERE plan.jahr = ?`,
      )
      .run(jahr, vorjahr)
  })
}

/**
 * Der Wirtschaftsplan einer Periode: geplante Kosten, daraus abgeleitete
 * Vorschüsse je Einheit und die Gegenüberstellung mit den Zahlungseingängen.
 *
 * Er wird bei jedem Aufruf neu gerechnet, auch für eine abgeschlossene Periode:
 * eine Fassung friert die Jahresabrechnung ein, nicht den Plan — der ist die
 * Vorausschau, gegen die abgerechnet wurde, und keine ihrer Zahlen.
 */
export function plan(datenbank: DatabaseSync, jahr?: number): Wirtschaftsplan {
  const jahre = periodenliste(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null
  // Der Eigentümer zum Ende der Periode — derselbe Maßstab wie in der
  // Abrechnung, gegen die der Plan später gehalten wird.
  const einheiten = einheitenDerPeriode(datenbank, gezeigt)

  if (gezeigt === null) {
    return {
      jahr: null,
      jahre,
      einheiten,
      posten: [],
      kostenCent: 0,
      ausgabenCent: 0,
      einnahmenCent: 0,
      verteiltCent: 0,
      ruecklagenGesamtCent: null,
      ruecklagenVorjahrGesamtCent: null,
      ruecklagenVorjahrSchluessel: null,
      ruecklagenVorjahrVerteilungVollstaendig: true,
      ruecklagenposten: null,
      ruecklagenSchluessel: null,
      ruecklagenVerteilungVollstaendig: false,
      jeEinheit: [],
      jeEigentuemer: [],
      vorschussplanungVollstaendig: true,
      vollstaendigkeit: { vollstaendig: true, gruende: [] },
      abgeschlossen: false,
    }
  }
  pruefeAngelegt(datenbank, gezeigt)

  const geplant = geplanteBetraege(datenbank, gezeigt)
  const personenzeiten = personenzahlenFuerPeriode(datenbank, gezeigt, einheiten)
  const posten = postenJeKostenart(
    datenbank,
    gezeigt,
    einheiten,
    (kostenart) => geplant.get(kostenart.id) ?? 0,
    personenzeiten,
  )
  const ruecklagenGesamtCent = geplanterRuecklagenbetrag(datenbank, gezeigt)
  const ruecklagenposten = erhaltungsruecklageVerteilen(
    datenbank,
    gezeigt,
    -(ruecklagenGesamtCent ?? 0),
    einheiten,
    personenzeiten,
  )
  const ruecklagenVerteilungVollstaendig =
    ruecklagenGesamtCent === 0 ||
    (ruecklagenGesamtCent !== null &&
      ruecklagenposten.verteilbar &&
      ruecklagenposten.offenCent === 0)
  const vorjahrRuecklage = ruecklagenVorjahr(datenbank, gezeigt, einheiten)
  const jeEinheit = vorschuesseJeEinheit(
    einheiten,
    posten,
    monatswerte(datenbank, gezeigt),
    ruecklagenposten,
    ruecklagenGesamtCent,
    vorjahrRuecklage.jeEinheit,
  )
  const vorjahrZahlungen = jahre.includes(gezeigt - 1)
    ? new Map(
        vorschussuebersicht(datenbank, gezeigt - 1).jeEigentuemer.map((zeile) => [
          zeile.eigentuemer.id,
          zeile.summeCent,
        ] as const),
      )
    : null

  return {
    jahr: gezeigt,
    jahre,
    einheiten,
    posten,
    kostenCent: summe(posten.map((eintrag) => eintrag.betragCent)),
    ausgabenCent: summe(posten.filter((eintrag) => eintrag.betragCent > 0).map((eintrag) => eintrag.betragCent)),
    einnahmenCent: summe(posten.filter((eintrag) => eintrag.betragCent < 0).map((eintrag) => -eintrag.betragCent)),
    verteiltCent: summe(jeEinheit.map((eintrag) => eintrag.kostenCent)),
    ruecklagenGesamtCent,
    ruecklagenVorjahrGesamtCent: vorjahrRuecklage.gesamtCent,
    ruecklagenVorjahrSchluessel: vorjahrRuecklage.schluessel,
    ruecklagenVorjahrVerteilungVollstaendig: vorjahrRuecklage.vollstaendig,
    ruecklagenposten,
    ruecklagenSchluessel: ruecklagenposten.schluessel,
    ruecklagenVerteilungVollstaendig,
    jeEinheit,
    vorschussplanungVollstaendig:
      ruecklagenGesamtCent !== null &&
      ruecklagenVerteilungVollstaendig &&
      vorjahrRuecklage.vollstaendig,
    jeEigentuemer: rueckstaende(
      jeEinheit,
      vorschussuebersicht(datenbank, gezeigt).jeEigentuemer,
      vorjahrZahlungen,
    ),
    vollstaendigkeit: bestimmeVollstaendigkeit(posten, einheiten),
    abgeschlossen: geltendeFassung(datenbank, gezeigt) !== null,
  }
}

/**
 * Was jede Einheit über alle geplanten Kostenarten hinweg aufzubringen hat.
 *
 * Die Summe ihrer Anteile und keine eigene Rechnung: dass sie die geplanten
 * Kosten auf den Cent trifft, erbt sie damit von der Verteilung, statt es ein
 * zweites Mal zusichern zu müssen.
 */
function vorschuesseJeEinheit(
  einheiten: readonly Einheit[],
  posten: readonly Verteilungsposten[],
  werteJeEinheit: ReadonlyMap<number, WirtschaftsplanEinheitswerteEingabe>,
  ruecklagenposten: Verteilungsposten,
  ruecklagenGesamtCent: number | null,
  ruecklagenVorjahrJeEinheit: ReadonlyMap<number, number | null>,
): readonly Planvorschuss[] {
  return einheiten.map((einheit, stelle) => {
    const werte = werteJeEinheit.get(einheit.id)
    const kostenCent = summe(posten.map((eintrag) => eintrag.anteile[stelle]?.betragCent ?? 0))
    const ruecklagenAnteil = ruecklagenposten.anteile[stelle]
    const ruecklagenJahrCent =
      ruecklagenGesamtCent === null
        ? null
        : ruecklagenGesamtCent === 0
          ? 0
          : ruecklagenAnteil?.betragErfasst
            ? -ruecklagenAnteil.betragCent
            : null
    return {
      einheit,
      kostenCent,
      ruecklagenJahrCent,
      ruecklagenVorjahrCent: ruecklagenVorjahrJeEinheit.get(einheit.id) ?? null,
      bisherigerVorschussMonatlichCent: werte?.bisherigerVorschussMonatlichCent ?? null,
      vorschussCent: kostenCent + (ruecklagenJahrCent ?? 0),
    }
  })
}

function ruecklagenVorjahr(
  datenbank: DatabaseSync,
  jahr: number,
  einheiten: readonly Einheit[],
): {
  gesamtCent: number | null
  schluessel: RuecklagenVorjahrSchluessel | null
  vollstaendig: boolean
  jeEinheit: ReadonlyMap<number, number | null>
} {
  const vorjahr = datenbank
    .prepare('SELECT MAX(jahr) AS jahr FROM wirtschaftsperiode WHERE jahr < ?')
    .get(jahr)?.['jahr']
  if (vorjahr === null || vorjahr === undefined) {
    return {
      gesamtCent: null,
      schluessel: null,
      vollstaendig: true,
      jeEinheit: new Map(einheiten.map((einheit) => [einheit.id, null])),
    }
  }

  const zeile = datenbank
    .prepare(
      `SELECT betrag_cent, umlageschluessel
       FROM wirtschaftsplan_ruecklage_vorjahr WHERE jahr = ?`,
    )
    .get(jahr)
  if (zeile === undefined) {
    return {
      gesamtCent: null,
      schluessel: null,
      vollstaendig: false,
      jeEinheit: new Map(einheiten.map((einheit) => [einheit.id, null])),
    }
  }

  const gesamtCent = zeile['betrag_cent'] === null ? null : Number(zeile['betrag_cent'])
  const schluessel = zeile['umlageschluessel'] as RuecklagenVorjahrSchluessel | null
  if (gesamtCent === 0) {
    return {
      gesamtCent,
      schluessel,
      vollstaendig: true,
      jeEinheit: new Map(einheiten.map((einheit) => [einheit.id, 0])),
    }
  }
  if (gesamtCent === null || schluessel === null) {
    return {
      gesamtCent,
      schluessel,
      vollstaendig: false,
      jeEinheit: new Map(einheiten.map((einheit) => [einheit.id, null])),
    }
  }

  const vorjahresEinheiten = einheitenDerPeriode(datenbank, Number(vorjahr))
  const personenzeiten = personenzahlenFuerPeriode(datenbank, Number(vorjahr), vorjahresEinheiten)
  const verteilung = ruecklagenVorjahrVerteilen(
    gesamtCent,
    schluessel,
    vorjahresEinheiten,
    personenzeiten,
  )
  return {
    gesamtCent,
    schluessel,
    vollstaendig:
      vorjahresEinheiten.length > 0 &&
      vorjahresEinheiten.every((einheit) => verteilung.get(einheit.id) !== null),
    jeEinheit: new Map(einheiten.map((einheit) => [einheit.id, verteilung.get(einheit.id) ?? null])),
  }
}

/**
 * Der Plan gegen die Wirklichkeit, je Eigentümer.
 *
 * Der Vorschuss wird je Einheit geplant, gezahlt wird er vom Eigentümer — wem
 * mehrere gehören, überweist einen Betrag. Aufsummiert wird deshalb auf ihn,
 * und nicht umgekehrt die Zahlung auf seine Einheiten verteilt: die Frage,
 * um derentwillen diese Aufstellung gelesen wird, lautet „wer ist im
 * Rückstand?", und im Rückstand ist eine Person und keine Wohnung.
 *
 * Jeder Eigentümer steht darin, auch der ohne Einheit: was von ihm einging,
 * steht dann ohne Plan da und fällt auf.
 *
 * Gezählt wird nur, was **zur** Gemeinschaft floss: eine Erstattung bleibt
 * außen vor. Diese Aufstellung gibt es allein, um Säumigkeit zu zeigen, und wer
 * im März sein Guthaben zurückbekommt und danach seinen vollen Vorschuss zahlt,
 * hat nichts versäumt. Die Vorschussübersicht und der Zahlungssaldo zählen
 * dagegen beide Richtungen — deshalb weicht diese Zahl von jenen ab, und die
 * Anzeige sagt es dazu.
 */
function rueckstaende(
  jeEinheit: readonly Planvorschuss[],
  jeEigentuemer: readonly Vorschusszeile[],
  vorjahrZahlungen: ReadonlyMap<number, number> | null,
): readonly Rueckstandszeile[] {
  return jeEigentuemer.map((zeile) => {
    const eigeneEinheiten = jeEinheit.filter(
      (eintrag) => eintrag.einheit.eigentuemer.id === zeile.eigentuemer.id,
    )
    const geplantCent = summe(eigeneEinheiten.map((eintrag) => eintrag.vorschussCent))
    const gezahltCent = summe(
      zeile.vorschuesse
        .map((vorschuss) => vorschuss.betragCent)
        .filter((betragCent) => betragCent > 0),
    )

    return {
      eigentuemer: zeile.eigentuemer,
      hatEinheit: eigeneEinheiten.length > 0,
      geplantCent,
      gezahltCent,
      // Gezahlt minus geplant: negativ heißt Rückstand — dasselbe Vorzeichen
      // wie beim Zahlungssaldo, damit beide Zahlen gleich zu lesen sind.
      differenzCent: gezahltCent - geplantCent,
      vorjahrGezahltCent: vorjahrZahlungen?.get(zeile.eigentuemer.id) ??
        (vorjahrZahlungen === null ? null : 0),
    }
  })
}

/** Die bisherige Monatsrate je Einheit, oder keine für eine neue Periode. */
function monatswerte(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number, WirtschaftsplanEinheitswerteEingabe> {
  const legacy = new Map(
    datenbank
      .prepare(
        `SELECT einheit_id, bisheriger_vorschuss_monatlich_cent
         FROM wirtschaftsplan_einheit WHERE jahr = ?`,
      )
      .all(jahr)
      .map((zeile) => [
        Number(zeile['einheit_id']),
        {
          einheitId: Number(zeile['einheit_id']),
          bisherigerVorschussMonatlichCent: Number(zeile['bisheriger_vorschuss_monatlich_cent']),
        },
      ]),
  )
  return legacy
}

function geplanterRuecklagenbetrag(datenbank: DatabaseSync, jahr: number): number | null {
  const zeile = datenbank
    .prepare('SELECT betrag_cent FROM wirtschaftsplan_ruecklage_jahr WHERE jahr = ?')
    .get(jahr)
  return zeile === undefined ? null : Number(zeile['betrag_cent'])
}

/** Was je Kostenart für diese Periode geplant ist. */
function geplanteBetraege(datenbank: DatabaseSync, jahr: number): ReadonlyMap<number, number> {
  return new Map(
    datenbank
      .prepare('SELECT kostenart_id, betrag_cent FROM geplante_kosten WHERE jahr = ?')
      .all(jahr)
      .map((zeile) => [Number(zeile['kostenart_id']), Number(zeile['betrag_cent'])]),
  )
}

function summe(betraege: readonly number[]): number {
  return betraege.reduce((bisher, betrag) => bisher + betrag, 0)
}
