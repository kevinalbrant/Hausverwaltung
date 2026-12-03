import {
  alsAbrechnungsspitze,
  alsEuro,
  alsTag,
  alsZeitanteil,
  alsVerbrauchsmasstab,
  schluesselwort,
} from '../darstellung/format.ts'
import { Eingabefehler } from '../eingaben/pruefung.ts'
import type { Dokumentangaben } from '../gemeinschaft/begriffe.ts'
import type {
  Abrechnungsposition,
  Betriebskostenabrechnung,
  Vorauszahlungsangabe,
} from '../vermietung/begriffe.ts'
import {
  blatt,
  dateiname,
  erfassteDokumentangaben,
  tabelle,
  type Dokument,
} from './blatt.ts'

/**
 * Das Dokument, das ein Mieter in der Hand hält: was die umlagefähigen Kosten
 * seiner Wohnung waren, welcher Teil davon auf seine Zeit entfällt, was er
 * vorausgezahlt hat und was daraus folgt.
 *
 * Absender ist der **vermietende Eigentümer** und nicht die Gemeinschaft: der
 * Mieter steht zu ihr in keinem Verhältnis (ADR-0002), und ein Brief von ihr
 * behauptete eines. Die verwaltende Person erzeugt das Blatt trotzdem — der
 * Eigentümer reicht es unverändert weiter —, und deshalb stehen Kopfzeile,
 * Fußzeile und Anschreiben aus den Stammdaten darauf wie auf jedem anderen
 * Dokument dieses Programms.
 *
 * Gerechnet wird hier nichts. Was auf dem Blatt steht, ist die
 * Betriebskostenabrechnung, die auch am Bildschirm steht.
 */
export function betriebskostenabrechnung(
  abrechnung: Betriebskostenabrechnung,
  angaben: Dokumentangaben | null,
  drucktag: string,
  ausgabestand?: number,
): Dokument {
  pruefeVollstaendigeAbrechnung(abrechnung)
  const erfasst = erfassteDokumentangaben(angaben)
  const heizkostenCent = abrechnung.heizkostenCent

  const { einheit, mietverhaeltnis } = abrechnung
  const { mieter, nutzungszeitraum } = mietverhaeltnis
  const zeitraum = `${alsTag(nutzungszeitraum.von)} bis ${alsTag(nutzungszeitraum.bis)}`
  const titel = `Betriebskostenabrechnung ${abrechnung.jahr}`

  return {
    titel,
    dateiname: dateiname([titel, einheit.bezeichnung, mieter.name]),
    html: blatt({
      titel,
      untertitel: `${einheit.bezeichnung} — Nutzungszeitraum ${zeitraum}`,
      // Wie bei der Jahresabrechnung die Fassung, aus der die Zahlen stammen
      // (ADR-0005): wird die Periode noch einmal geöffnet und neu
      // abgeschlossen, unterscheiden sich zwei Abrechnungen desselben Mieters
      // nur durch diesen Vermerk.
      vermerk:
        ausgabestand === undefined
          ? `Fassung ${abrechnung.fassung}`
          : `Fassung ${abrechnung.fassung} · Ausgabestand ${ausgabestand}`,
      drucktag,
      absender: {
        name: einheit.eigentuemer.name,
        anschrift: einheit.eigentuemer.anschrift,
        kopfzeile: erfasst.kopfzeile,
      },
      empfaenger: { name: mieter.name, anschrift: mieter.anschrift },
      anschreiben: erfasst.anschreibenBetriebskostenabrechnung,
      fusszeile: erfasst.fusszeile,
      abschnitte: [
        umlagefaehigeKosten(abrechnung),
        heizkosten(heizkostenCent, zeitraum),
        abschluss(abrechnung, heizkostenCent),
      ],
    }),
  }
}

/** Prüft vor dem Einfrieren eines Ausgabestands dieselben Dokumentgrenzen wie beim Druck. */
export function pruefeDokumentbereit(
  abrechnung: Betriebskostenabrechnung,
  angaben: Dokumentangaben | null,
): void {
  pruefeVollstaendigeAbrechnung(abrechnung)
  erfassteDokumentangaben(angaben)
}

/**
 * Die Heizkosten des Nutzungszeitraums — oder die Auskunft, dass sie fehlen.
 *
 * Ein fehlender Betrag ist kein Betrag von null: am Bildschirm darf die
 * Abrechnung unvollständig dastehen, denn dort ist zu sehen, dass sie es ist —
 * die Übersicht zählt daneben, wie viele noch warten. Ein Blatt,
 * das aus dem Haus geht, darf es nicht — sein Saldo wäre eine Zahl, die der
 * Mieter für die Abrechnung hält. Wer nicht heizt, erfasst null Euro; das ist
 * eine Angabe.
 */
type VollstaendigeAbrechnung = Omit<
  Betriebskostenabrechnung,
  'positionen' | 'betriebskostenCent' | 'heizkostenCent' | 'kostenCent' | 'saldoCent'
> & {
  readonly positionen: readonly (Omit<Abrechnungsposition, 'betragCent'> & { readonly betragCent: number })[]
  readonly betriebskostenCent: number
  readonly heizkostenCent: number
  readonly kostenCent: number
  readonly saldoCent: number
}

function pruefeVollstaendigeAbrechnung(
  abrechnung: Betriebskostenabrechnung,
): asserts abrechnung is VollstaendigeAbrechnung {
  const offeneVerbrauchsposition = abrechnung.positionen.find((position) => position.betragCent === null)
  if (offeneVerbrauchsposition !== undefined) {
    throw new Eingabefehler(
      'Für die Verbrauchskostenart „' + offeneVerbrauchsposition.bezeichnung + '“ sind die ' +
        meldungVerbrauchsstatus(offeneVerbrauchsposition.verbrauchsstatus) + '. ' +
        'Ohne vollständige Nutzungsmengen entsteht kein endgültiges Dokument.',
    )
  }
  if (abrechnung.heizkostenCent === null) {
    throw new Eingabefehler(
      `Für den Nutzungszeitraum von ${abrechnung.mietverhaeltnis.mieter.name} ist noch kein ` +
        `Heizkostenbetrag erfasst. Ohne ihn wäre der Saldo der Abrechnung eine Zahl, die den ` +
        'halben Aufwand verschweigt — bitte den Betrag im Bereich Heizkosten übertragen. Wo ' +
        'keine Heizkosten anfallen, ist null Euro die Angabe.',
    )
  }
}

function meldungVerbrauchsstatus(status: Abrechnungsposition['verbrauchsstatus']): string {
  if (status === 'summe-weicht-ab') {
    return 'die Nutzungsmengen stimmen nicht mit dem Jahresverbrauch der Einheit überein'
  }
  if (status === 'nutzung-widerspruechlich') {
    return 'Mengen fehlen, sind verwaist oder einer anderen Nutzung zugeordnet'
  }
  if (status === 'summe-zu-gross') {
    return 'die Summe der Nutzungsmengen ist zu groß, um sie zuverlässig zu verteilen'
  }
  if (status === 'ohne-verteilbare-menge') {
    return 'keine positive Menge vorhanden, auf die sich der Einheitsbetrag verteilen lässt'
  }
  return 'noch Mengen für mindestens eine Nutzung offen'
}

/**
 * Die umlagefähigen Kosten, Position für Position.
 *
 * Drei Angaben je Zeile, weil erst sie zusammen die Zeile nachvollziehbar
 * machen: was auf die Wohnung entfiel, nach welchem Maßstab es dorthin und von
 * dort zu diesem Mieter kam, und was daraus folgt.
 *
 * Der Maßstab hat deshalb zwei Teile. Der Umlageschlüssel der Gemeinschaft
 * unterscheidet sich je Position — die Versicherung nach Miteigentumsanteil,
 * das Wasser nach Personenzahl — und sagt, wie aus dem Aufwand des Hauses der
 * Betrag dieser Wohnung wurde. Die Tage sagen, welcher Teil davon in die Zeit
 * dieses Mieters fällt; sie sind für alle Positionen dieselben und stehen
 * trotzdem in jeder Zeile, weil die Rechnung, die die Zeile behauptet, ohne sie
 * nicht aufgeht.
 */
function umlagefaehigeKosten(abrechnung: VollstaendigeAbrechnung): string {
  const massstab = alsZeitanteil(
    abrechnung.mietverhaeltnis.nutzungszeitraum.tage,
    abrechnung.periodentage,
  )

  const kosten = tabelle({
    titel: `Umlagefähige Betriebskosten ${abrechnung.jahr}`,
    spalten: [
      { kopf: 'Position' },
      { kopf: 'Ihre Wohnung', zahl: true },
      { kopf: 'Maßstab' },
      { kopf: 'Ihr Anteil', zahl: true },
    ],
    zeilen: abrechnung.positionen.map((position) => [
      { wert: position.bezeichnung },
      { wert: alsEuro(position.einheitsbetragCent) },
      {
        wert: schluesselwort[position.schluessel],
        nebenbei: position.verbrauch === undefined
          ? massstab
          : [
              position.einheitsbetragCent === 0
                ? 'Kein Einheitsbetrag auf Nutzungen zu verteilen.'
                : alsVerbrauchsmasstab(position.verbrauch),
              position.verbrauchsNutzung === undefined
                ? undefined
                : 'Direktverbrauch dieser Nutzung: ' +
                  position.verbrauchsNutzung.menge +
                  ' ' +
                  position.verbrauchsNutzung.masseinheit +
                  '; Summe der Nutzungsmengen: ' +
                  (position.verbrauchsNutzung.summeNutzungsmengen ?? 'nicht vollständig erfasst') +
                  ' ' +
                  position.verbrauchsNutzung.masseinheit +
                  '; Jahresverbrauch der Einheit: ' +
                  position.verbrauchsNutzung.jahresmenge +
                  ' ' +
                  position.verbrauchsNutzung.masseinheit,
            ]
              .filter((text): text is string => text !== undefined)
              .join(' · '),
      },
      { wert: alsEuro(position.betragCent) },
    ]),
    fuss:
      abrechnung.positionen.length === 0
        ? []
        : [
            [
              { wert: 'Umlagefähige Betriebskosten zusammen', spannt: 3 },
              { wert: alsEuro(abrechnung.betriebskostenCent) },
            ],
          ],
    leer: 'Keine umlagefähige Kostenart in dieser Wirtschaftsperiode.',
  })

  return abrechnung.positionen.some((position) => position.verbrauch !== undefined)
    ? `${kosten}<p class="nebenbei">Direktverbrauchsmengen sind von der Gemeinschaft erfasste Mengen, keine Zählerstände oder vollständige externe Heizkostenberechnung.</p>`
    : kosten
}

/**
 * Die Heizkosten, getrennt von allem übrigen.
 *
 * Sie stehen in einem eigenen Abschnitt und nicht als weitere Position: sie
 * folgen nicht aus einem Einheitsbetrag und nicht aus den Tagen, sondern aus
 * dem, was der Ablesedienst für diesen Nutzungszeitraum ausgewiesen hat. In der
 * Aufstellung darüber trügen sie einen Maßstab, den niemand angewandt hat.
 */
function heizkosten(betragCent: number, zeitraum: string): string {
  return tabelle({
    titel: 'Heizkosten',
    spalten: [{ kopf: 'Position' }, { kopf: 'Ihr Anteil', zahl: true }],
    zeilen: [
      [
        {
          wert: 'Heiz- und Warmwasserkosten',
          nebenbei: `Nach der Abrechnung des Ablesedienstes für den Zeitraum ${zeitraum}.`,
        },
        { wert: alsEuro(betragCent) },
      ],
    ],
    ungeteilt: true,
  })
}

/**
 * Der Abschluss des Blattes: beide Kostenblöcke, beide Vorauszahlungen und die
 * eine Zahl, um derentwillen der Brief geöffnet wird.
 *
 * Die Vorauszahlungen stehen getrennt nach Betriebs- und Heizkosten, wie sie im
 * Mietvertrag vereinbart sind — ein Mieter soll die Zeile in seinem Vertrag
 * wiederfinden und nicht eine Summe nachrechnen müssen.
 *
 * Ein Fehlbetrag steht **nicht** als eigene Zeile darunter: eine im
 * Abrechnungsschreiben versteckte Forderung ginge unter und machte die
 * Abrechnung angreifbar. Er wirkt auf den Saldo; der Vermieter mahnt getrennt.
 */
function abschluss(abrechnung: VollstaendigeAbrechnung, heizkostenCent: number): string {
  return tabelle({
    titel: 'Vorauszahlungen und Saldo',
    spalten: [{ kopf: 'Posten' }, { kopf: 'Betrag', zahl: true }],
    zeilen: [
      [{ wert: 'Umlagefähige Betriebskosten' }, { wert: alsEuro(abrechnung.betriebskostenCent) }],
      [{ wert: 'Heizkosten' }, { wert: alsEuro(heizkostenCent) }],
      vorauszahlungszeile('Betriebskosten', abrechnung.betriebskostenvorauszahlung),
      vorauszahlungszeile('Heizkosten', abrechnung.heizkostenvorauszahlung),
    ],
    fuss: [[{ wert: 'Saldo' }, { wert: alsAbrechnungsspitze(abrechnung.saldoCent) }]],
    ungeteilt: true,
  })
}

/**
 * Die Zeile einer Vorauszahlung — und der Satz, der sagt, welche Zahl sie
 * ausweist.
 *
 * Die vereinbarte trägt die Rechnung mit, aus der sie folgt: „12 × 145,00 €".
 * Die geleistete nennt sich als solche. Der Unterschied gehört auf das Blatt,
 * weil beide Zahlen dieselbe Stelle einnehmen und nur eine von ihnen eine
 * Tatsachenbehauptung über Zahlungen ist.
 */
function vorauszahlungszeile(
  was: string,
  angabe: Vorauszahlungsangabe,
): readonly { wert: string; nebenbei?: string }[] {
  if (angabe.herkunft === 'geleistet') {
    return [
      {
        wert: `Ihre geleisteten Vorauszahlungen auf die ${was}`,
        nebenbei: 'Nach den bei der Verwaltung erfassten Zahlungseingängen.',
      },
      { wert: alsEuro(angabe.betragCent) },
    ]
  }

  return [
    {
      wert: `Vereinbarte Vorauszahlungen auf die ${was}`,
      nebenbei:
        angabe.monate === null
          ? `${alsEuro(angabe.monatlichCent)} monatlich, zeitanteilig für Ihren Nutzungszeitraum.`
          : `${angabe.monate} × ${alsEuro(angabe.monatlichCent)}`,
    },
    { wert: alsEuro(angabe.betragCent) },
  ]
}
