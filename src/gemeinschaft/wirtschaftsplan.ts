import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  type Einheit,
  type GeplanteKosten,
  type Planvorschuss,
  type Rueckstandszeile,
  type Verteilungsposten,
  type Vorschusszeile,
  type Wirtschaftsplan,
} from './begriffe.ts'
import { einheitenDerPeriode } from './einheiten.ts'
import { geltendeFassung, pruefeOffen } from './fassungen.ts'
import { bestimmeVollstaendigkeit } from './vollstaendigkeit.ts'
import { fuerPeriode as personenzahlenFuerPeriode } from './personenzahlen.ts'
import { postenJeKostenart } from './verteilungsposten.ts'
import { uebersicht as vorschussuebersicht } from './vorschuesse.ts'
import { liste as periodenliste, pruefeAngelegt, schreibeInEinemZug } from './wirtschaftsperioden.ts'

/**
 * Die Vorausschau auf eine Wirtschaftsperiode: was sie kosten soll und was
 * daraus je Eigentümer an Vorschuss folgt.
 *
 * Erfasst wird allein der geplante Betrag je Kostenart. Alles andere wird
 * gerechnet — und zwar durch dieselbe Verteilung, die auch die Jahresabrechnung
 * benutzt: derselbe Umlageschlüssel derselben Periode, dieselben Gewichte,
 * dieselbe Restcent-Zuteilung. Nur so bleiben Planung und Abrechnung
 * vergleichbar; ein mitgeschriebener Vorschuss je Einheit liefe mit der ersten
 * Schlüsseländerung von der Abrechnung fort.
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
      // Nicht negativ: der Plan sagt, was aufzubringen ist, und kennt damit nur
      // eine Richtung.
      ['betragCent', eintrag?.betragCent, 'ganzzahlAbNull'],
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
      verteiltCent: 0,
      jeEinheit: [],
      jeEigentuemer: [],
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
  const jeEinheit = vorschuesseJeEinheit(einheiten, posten)

  return {
    jahr: gezeigt,
    jahre,
    einheiten,
    posten,
    kostenCent: summe(posten.map((eintrag) => eintrag.betragCent)),
    verteiltCent: summe(jeEinheit.map((eintrag) => eintrag.vorschussCent)),
    jeEinheit,
    jeEigentuemer: rueckstaende(
      jeEinheit,
      vorschussuebersicht(datenbank, gezeigt).jeEigentuemer,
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
): readonly Planvorschuss[] {
  return einheiten.map((einheit, stelle) => ({
    einheit,
    vorschussCent: summe(posten.map((eintrag) => eintrag.anteile[stelle]?.betragCent ?? 0)),
  }))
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
 * hat nichts versäumt. Die Vorschussübersicht und die Abrechnungsspitze zählen
 * dagegen beide Richtungen — deshalb weicht diese Zahl von jenen ab, und die
 * Anzeige sagt es dazu.
 */
function rueckstaende(
  jeEinheit: readonly Planvorschuss[],
  jeEigentuemer: readonly Vorschusszeile[],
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
      // wie bei der Abrechnungsspitze, damit beide Zahlen gleich zu lesen sind.
      differenzCent: gezahltCent - geplantCent,
    }
  })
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
