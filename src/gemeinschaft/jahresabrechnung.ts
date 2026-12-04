import type { DatabaseSync } from 'node:sqlite'

import { verteile } from '../rechnen/verteilung.ts'
import { erhaltungsruecklageCent, liste as bankkontenliste } from './bankkonten.ts'
import { liste as jahreskontostaendeListe } from './jahreskontostaende.ts'
import {
  Eingabefehler,
  type Abrechnungsposten,
  type Abrechnungszahlen,
  type Einheit,
  type Einzelabrechnung,
  type Jahresabrechnung,
  type Nachweisbewegung,
  type Vermoegensuebersicht,
  type Verteilungsposten,
  type Verteilungsuebersicht,
  type Vorschusszeile,
} from './begriffe.ts'
import {
  geltendeFassung,
  historie,
  pruefeOffen,
  speichern,
  zahlen as gespeicherteZahlen,
} from './fassungen.ts'
import { nachweiseDerPeriode, nachweisschluessel } from './nachweise.ts'
import { uebersicht as verteilungsuebersicht } from './verteilungsuebersicht.ts'
import { vollstaendigkeitsmeldung } from './vollstaendigkeit.ts'
import { uebersicht as vorschussuebersicht } from './vorschuesse.ts'
import { grenzen, liste as periodenliste, pruefeAngelegt } from './wirtschaftsperioden.ts'

/**
 * Die Jahresabrechnung einer Wirtschaftsperiode: Gesamtaufstellung,
 * Einzelabrechnung je Einheit und Vermögensübersicht.
 *
 * Solange die Periode offen ist, wird bei jedem Aufruf neu gerechnet — es gibt
 * dann noch keinen Stand, sondern nur, was bisher erfasst ist. Ist sie
 * abgeschlossen, wird nicht mehr gerechnet, sondern die geltende Fassung
 * gelesen: darin liegt ihre Zusicherung (ADR-0005). `fassung` fragt gezielt nach
 * einer älteren; eine unbekannte ist ein `Eingabefehler`.
 *
 * Ohne Jahresangabe die jüngste Periode; ohne jede Periode eine leere
 * Abrechnung, die die Oberfläche anzeigen kann, statt eine Fehlermeldung zu
 * brauchen. Ein unbekanntes Jahr ist ein `Eingabefehler`.
 */
export function abrechnung(
  datenbank: DatabaseSync,
  jahr?: number,
  fassung?: number,
): Jahresabrechnung {
  const jahre = periodenliste(datenbank)
  const gezeigt = jahr ?? jahre[0] ?? null

  if (gezeigt === null) {
    return {
      ...leereZahlen,
      jahre,
      fassung: null,
      abgeschlossen: false,
      fassungen: [],
      vollstaendigkeit: { vollstaendig: true, gruende: [] },
    }
  }
  pruefeAngelegt(datenbank, gezeigt)

  const geltend = geltendeFassung(datenbank, gezeigt)
  const gelesen = fassung ?? geltend
  const verteilung = gelesen === null ? verteilungsuebersicht(datenbank, gezeigt) : null

  return {
    ...(gelesen === null
      ? berechne(datenbank, gezeigt, verteilung ?? undefined)
      : liesFassung(datenbank, gezeigt, gelesen)),
    jahre,
    fassung: gelesen,
    abgeschlossen: geltend !== null,
    fassungen: historie(datenbank, gezeigt),
    // Historical published versions remain valid; new live results use the
    // same status as the distribution page and the Wirtschaftsplan.
    vollstaendigkeit: verteilung?.vollstaendigkeit ?? { vollstaendig: true, gruende: [] },
  }
}

/**
 * Schließt die Periode ab und gibt die Nummer der erzeugten Fassung zurück.
 *
 * Der Abschluss rechnet ein letztes Mal und schreibt das Ergebnis fort. Von da
 * an liest jeder Aufruf diese Zahlen, und die Erfassung der Periode ist
 * gesperrt — beides zusammen ist es, was eine Fassung zu einem Stand macht.
 */
export function abschliessen(datenbank: DatabaseSync, jahr: number): number {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Abschluss')

  const verteilung = verteilungsuebersicht(datenbank, jahr)
  if (!verteilung.vollstaendigkeit.vollstaendig) {
    throw new Eingabefehler(
      `Abschluss der Wirtschaftsperiode ${jahr} nicht möglich: ${vollstaendigkeitsmeldung(verteilung.vollstaendigkeit)}`,
    )
  }

  return speichern(datenbank, jahr, berechne(datenbank, jahr, verteilung))
}

/** Die Zahlen der Fassung — oder die Auskunft, dass es sie nicht gibt. */
function liesFassung(datenbank: DatabaseSync, jahr: number, nummer: number): Abrechnungszahlen {
  const gespeichert = gespeicherteZahlen(datenbank, jahr, nummer)
  if (gespeichert === null) {
    throw new Eingabefehler(`Die Wirtschaftsperiode ${jahr} hat keine Fassung ${nummer}.`)
  }

  return gespeichert
}

/** Solange keine Periode angelegt ist, gibt es nichts abzurechnen. */
const leereZahlen: Abrechnungszahlen = {
  jahr: null,
  gesamtaufstellung: [],
  kostenCent: 0,
  verteiltCent: 0,
  einzelabrechnungen: [],
  vorschuesseCent: 0,
  nichtZugeordneteVorschuesseCent: 0,
  vermoegen: null,
  jahreskontostaende: [],
}

/**
 * Rechnet die Abrechnung aus dem, was erfasst ist.
 *
 * Sie rechnet nichts selbst aus, was anderswo schon gerechnet wird — die
 * Verteilung kommt aus `verteilungsuebersicht`, die Zahlungen aus
 * `vorschuesse`, die Kontostände aus `bankkonten`. Das ist die Zusicherung, um
 * derentwillen dieses Modul so dünn ist: was die Abrechnung zeigt, ist
 * dasselbe, was die einzelnen Bereiche der Oberfläche zeigen, und nicht eine
 * zweite Rechnung, die von ihnen abweichen könnte.
 *
 * Neu ist hier allein die Gegenüberstellung: die Zusammenfassung der Anteile je
 * Einheit, die Aufteilung des Vorschusses eines Eigentümers auf dessen
 * Einheiten und der aus tatsächlichen Zahlungen folgende Zahlungssaldo.
 */
function berechne(
  datenbank: DatabaseSync,
  jahr: number,
  bestehendeVerteilung?: Verteilungsuebersicht,
): Abrechnungszahlen {
  const verteilung = bestehendeVerteilung ?? verteilungsuebersicht(datenbank, jahr)
  if (verteilung.jahr === null) return leereZahlen

  const vorschuesse = vorschussuebersicht(datenbank, verteilung.jahr)
  const kosten = kostenJeEinheit(verteilung)
  const gezahlt = vorschuesseJeEinheit(verteilung.einheiten, kosten, vorschuesse.jeEigentuemer)
  const nachweise = nachweiseDerPeriode(datenbank, verteilung.jahr)

  const einzelabrechnungen = verteilung.einheiten.map((einheit, stelle) =>
    zuEinzelabrechnung(einheit, stelle, verteilung, gezahlt.jeEinheit.get(einheit.id) ?? 0),
  )

  return {
    jahr: verteilung.jahr,
    gesamtaufstellung: verteilung.posten.map((posten) =>
      zuAbrechnungsposten(posten, nachweise.get(nachweisschluessel(posten)) ?? []),
    ),
    kostenCent: verteilung.summeCent,
    verteiltCent: summe(einzelabrechnungen.map((eintrag) => eintrag.kostenCent)),
    einzelabrechnungen,
    vorschuesseCent: vorschuesse.summeCent,
    nichtZugeordneteVorschuesseCent: gezahlt.nichtZugeordnetCent,
    vermoegen: vermoegen(datenbank, verteilung.jahr),
    jahreskontostaende: jahreskontostaendeListe(datenbank, verteilung.jahr),
  }
}

/**
 * Der Posten ohne die Anteile, die die Einzelabrechnungen tragen — und dafür
 * mit dem Nachweis, aus dem sein Betrag folgt.
 *
 * Gewichte stehen am Posten, weil sie das Verhältnis der Einheiten erklären.
 * Bei Verbrauch werden stattdessen die Menge je Einheit und der Gesamtverbrauch
 * am Posten und am Einzelanteil eingefroren.
 */
function zuAbrechnungsposten(
  posten: Verteilungsposten,
  bewegungen: readonly Nachweisbewegung[],
): Abrechnungsposten {
  return {
    kostenart: posten.kostenart,
    bezeichnung: posten.bezeichnung,
    schluessel: posten.schluessel,
    betragCent: posten.betragCent,
    verteilbar: posten.verteilbar,
    ...(posten.schluessel === 'verbrauch' ? { verbrauch: posten.verbrauch ?? null } : {}),
    nachweis: {
      ...(posten.herkunft === 'jahresbetrag' && posten.nettoZugefuehrtCent !== undefined
        ? { herkunft: 'jahresbetrag' as const, nettoZugefuehrtCent: posten.nettoZugefuehrtCent }
        : {}),
      bewegungen: posten.herkunft === 'jahresbetrag' ? [] : bewegungen,
      gewichte:
        posten.schluessel === 'festeEurobetraege' || posten.schluessel === 'verbrauch'
          ? []
          : posten.anteile.map((anteil) => ({
              einheitId: anteil.einheitId,
              gewicht: anteil.gewicht ?? 0,
            })),
      ...(posten.schluessel === 'personenzahl'
        ? { personenzeiten: posten.personenzeiten ?? [] }
        : {}),
    },
  }
}

function zuEinzelabrechnung(
  einheit: Einheit,
  stelle: number,
  verteilung: Verteilungsuebersicht,
  vorschuesseCent: number,
): Einzelabrechnung {
  const anteile = verteilung.posten.map((posten) => {
    const verteilungsanteil = posten.anteile[stelle]
    return {
      kostenart: posten.kostenart,
      bezeichnung: posten.bezeichnung,
      betragCent: verteilungsanteil?.betragCent ?? 0,
      betragErfasst: verteilungsanteil?.betragErfasst ?? false,
      ...(posten.schluessel === 'verbrauch'
        ? { verbrauch: verteilungsanteil?.verbrauch ?? null }
        : {}),
    }
  })
  const kostenCent = summe(anteile.map((anteil) => anteil.betragCent))

  return {
    einheit,
    anteile,
    kostenCent,
    vorschuesseCent,
    // Kosten sind negativ, Vorschüsse positiv: ihre Summe ist der
    // Zahlungssaldo aus der tatsächlich erfassten Zahlung.
    zahlungssaldoCent: vorschuesseCent + kostenCent,
  }
}

/** Was der Einheit über alle Kostenarten hinweg zugefallen ist. */
function kostenJeEinheit(verteilung: Verteilungsuebersicht): ReadonlyMap<number, number> {
  return new Map(
    verteilung.einheiten.map((einheit, stelle) => [
      einheit.id,
      summe(verteilung.posten.map((posten) => posten.anteile[stelle]?.betragCent ?? 0)),
    ]),
  )
}

/**
 * Teilt die Zahlungen jedes Eigentümers auf dessen Einheiten auf.
 *
 * Ein Vorschuss hängt am Eigentümer: wem zwei Wohnungen gehören, überweist
 * einen Betrag. Der Zahlungssaldo ist aber der einer Einheit — also muss
 * die eine Zahlung geteilt werden, und zwar so, dass keine Einheit als
 * säumig dasteht, für die längst gezahlt wurde.
 *
 * Maßstab sind die Kosten, die auf die Einheiten entfallen sind: wonach die
 * Zahlung verlangt wurde, danach wird sie auch angerechnet. Solange noch nichts
 * gebucht ist — im Januar der Regelfall —, gibt es dieses Verhältnis nicht;
 * dann gilt der Miteigentumsanteil, nach dem der Wirtschaftsplan die Vorschüsse
 * ohnehin bemessen hat.
 *
 * Bleibt auch der ohne Gewicht — weil dem Zahlenden keine Einheit gehört —,
 * wird nichts geraten: der Betrag steht als nicht zugeordnet da.
 */
function vorschuesseJeEinheit(
  einheiten: readonly Einheit[],
  kosten: ReadonlyMap<number, number>,
  jeEigentuemer: readonly Vorschusszeile[],
): { jeEinheit: ReadonlyMap<number, number>; nichtZugeordnetCent: number } {
  const jeEinheit = new Map<number, number>()
  let nichtZugeordnetCent = 0

  for (const zeile of jeEigentuemer) {
    const eigene = einheiten.filter((einheit) => einheit.eigentuemer.id === zeile.eigentuemer.id)
    // Gewichte sind nie negativ; Kosten sind es. Verteilt wird nach ihrem
    // Betrag ohne Vorzeichen — solange alle Einheiten des Eigentümers auf
    // derselben Seite stehen, und das tun sie, sobald überhaupt Kosten
    // angefallen sind. Eine Einheit, der die Periode unter dem Strich etwas
    // gutschreibt, ginge hier mit dem Gewicht ihres Guthabens ein statt mit
    // null; das ist die Ungenauigkeit, die dieser Maßstab kostet.
    const nachKosten = eigene.map((einheit) => Math.abs(kosten.get(einheit.id) ?? 0))
    const verteilt =
      verteile(zeile.summeCent, nachKosten) ??
      verteile(
        zeile.summeCent,
        eigene.map((einheit) => einheit.miteigentumsanteil),
      )

    if (verteilt === null) {
      nichtZugeordnetCent += zeile.summeCent
      continue
    }
    eigene.forEach((einheit, stelle) => jeEinheit.set(einheit.id, verteilt[stelle] ?? 0))
  }

  return { jeEinheit, nichtZugeordnetCent }
}

/**
 * Was auf den Konten liegt, gerechnet auf den letzten Tag der Periode. Alle
 * Konten, auch das der Erhaltungsrücklage: es ist zweckgebunden, aber Vermögen
 * der Gemeinschaft und gehört in deren Gesamtdarstellung.
 *
 * Deren Stand steht zusätzlich gesondert da. Beides ist wahr und beides wird
 * gefragt: wie viel die Gemeinschaft hat, und wie viel davon für die Erhaltung
 * gebunden ist.
 */
function vermoegen(datenbank: DatabaseSync, jahr: number): Vermoegensuebersicht {
  const stichtag = grenzen(jahr)[1]
  const bankkonten = bankkontenliste(datenbank, stichtag)

  return {
    stichtag,
    bankkonten,
    erhaltungsruecklageCent: erhaltungsruecklageCent(bankkonten),
    summeCent:
      bankkonten.some((konto) => konto.anfangsbestandCent === null || konto.anfangsjahr === null)
        ? null
        : summe(bankkonten.map((konto) => konto.standCent!)),
  }
}

function summe(betraege: readonly number[]): number {
  return betraege.reduce((bisher, betrag) => bisher + betrag, 0)
}
