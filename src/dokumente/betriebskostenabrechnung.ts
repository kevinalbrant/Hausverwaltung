import {
  alsAbrechnungsspitze,
  alsEuro,
  alsTag,
  alsZeitanteil,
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
import { alsSchluesselwert } from './rechenweg.ts'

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
        ...(abrechnung.alteHeizkostenAusgewiesen
          ? [alteHeizkosten(heizkostenCent, zeitraum)]
          : []),
        abschluss(abrechnung),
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
  readonly heizkostenCent: number | null
  readonly kostenCent: number
  readonly saldoCent: number
}

function pruefeVollstaendigeAbrechnung(
  abrechnung: Betriebskostenabrechnung,
): asserts abrechnung is VollstaendigeAbrechnung {
  const klaerungsbedarf = abrechnung.klaerungsbedarf ?? []
  if (klaerungsbedarf.length > 0) {
    throw new Eingabefehler(`Betriebskostenabrechnung: ${klaerungsbedarf.join(' ')}`)
  }
  const offeneVerbrauchsposition = abrechnung.positionen.find((position) => position.betragCent === null)
  if (offeneVerbrauchsposition !== undefined) {
    if (offeneVerbrauchsposition.externeBetragsstatus !== undefined) {
      throw new Eingabefehler(
        `Für „${offeneVerbrauchsposition.bezeichnung}“ ist die externe Aufteilung noch nicht ` +
          `${meldungExterneBetragsstatus(offeneVerbrauchsposition.externeBetragsstatus)}. ` +
          'Prüfen Sie Quelle, Nutzungszuordnung und Summe im Bereich Betriebskosten.',
      )
    }
    throw new Eingabefehler(
      'Für die Verbrauchskostenart „' + offeneVerbrauchsposition.bezeichnung + '“ sind die ' +
        meldungVerbrauchsstatus(offeneVerbrauchsposition.verbrauchsstatus) + '. ' +
        'Ohne vollständige Nutzungsmengen entsteht kein endgültiges Dokument.',
    )
  }
  if (abrechnung.alteHeizkostenAusgewiesen && abrechnung.heizkostenCent === null) {
    throw new Eingabefehler(
      `Für den Nutzungszeitraum von ${abrechnung.mietverhaeltnis.mieter.name} ist noch kein ` +
        `alter Heizkostenbetrag erfasst. Korrigieren oder übernehmen Sie ihn im gemeinsamen ` +
        'Eingabeweg unter Betriebskosten. Wo keine Kosten anfallen, ist null Euro eine Angabe.',
    )
  }
}

function meldungExterneBetragsstatus(
  status: Abrechnungsposition['externeBetragsstatus'],
): string {
  if (status === 'quelle-fehlt') return 'die Quelle fehlt'
  if (status === 'summe-weicht-ab') return 'die Nutzungssumme nicht dem Einheitsbetrag entspricht'
  if (status === 'nutzung-widerspruechlich') return 'die Nutzungszuordnung nicht mehr passt'
  if (status === 'summe-zu-gross') return 'die Summe zu groß ist'
  return 'mindestens ein Betrag fehlt'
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
 * Hausgrundlage, Einheitsbetrag, beide angewandten Maßstäbe und Mieteranteil
 * stehen zusammen. Der Schlüsselwert der Gemeinschaft kommt aus dem Nachweis
 * derselben Fassung; die Vermietung rechnet für den Druck nichts erneut.
 */
function umlagefaehigeKosten(abrechnung: VollstaendigeAbrechnung): string {
  const zeitanteil = alsZeitanteil(
    abrechnung.mietverhaeltnis.nutzungszeitraum.tage,
    abrechnung.periodentage,
  )

  const kosten = tabelle({
    titel: `Umlagefähige Betriebskosten ${abrechnung.jahr}`,
    spalten: [
      { kopf: 'Position' },
      { kopf: 'Ausgangsbetrag', zahl: true },
      { kopf: 'Einheitsbetrag', zahl: true },
      { kopf: 'Maßstab' },
      { kopf: 'Ihr Anteil', zahl: true },
    ],
    zeilen: abrechnung.positionen.map((position) => {
      const grundlage = position.verteilungsgrundlage
      const gemeinschaftsmasstab = alsSchluesselwert(position.schluessel, {
        gewicht: grundlage?.gewicht,
        gesamtgewicht: grundlage?.gesamtgewicht,
        personentage: grundlage?.personentage,
        festeZuordnungCent:
          position.schluessel === 'festeEurobetraege' ? position.einheitsbetragCent : undefined,
        verbrauch:
          position.verbrauch === undefined
            ? undefined
            : {
                menge: position.verbrauch.menge,
                gesamtmenge: position.verbrauch.gesamtmenge,
                masseinheit: position.verbrauch.masseinheit,
              },
        ueberliefert: grundlage?.nachweisUeberliefert === true,
      })
      const nutzungsmasstab = massstabDerNutzung(position, zeitanteil)

      return [
        { wert: position.bezeichnung },
        {
          wert:
            grundlage === undefined
              ? 'nicht gespeichert'
              : alsEuro(grundlage.ausgangsbetragCent),
          nebenbei:
            grundlage === undefined
              ? 'Hausgrundlage in diesem früheren Ausgabestand nicht gespeichert.'
              : 'Ausgangsbetrag des Hauspostens',
        },
        { wert: alsEuro(position.einheitsbetragCent) },
        {
          wert: schluesselwort[position.schluessel],
          nebenbei: [
            `Haus → Einheit: ${gemeinschaftsmasstab}`,
            `Einheit → Nutzung: ${nutzungsmasstab}`,
          ].join(' · '),
        },
        { wert: alsEuro(position.betragCent) },
      ]
    }),
    fuss:
      abrechnung.positionen.length === 0
        ? []
        : [
            [
              { wert: 'Umlagefähige Betriebskosten zusammen', spannt: 4 },
              { wert: alsEuro(abrechnung.betriebskostenCent) },
            ],
          ],
    leer: 'Keine umlagefähige Kostenart in dieser Wirtschaftsperiode.',
  })

  return abrechnung.positionen.some((position) => position.verbrauch !== undefined)
    ? `${kosten}<p class="nebenbei">Direktverbrauchsmengen sind von der Gemeinschaft erfasste Mengen, keine Zählerstände oder vollständige externe Heizkostenberechnung.</p>`
    : kosten
}

/** Der zweite angewandte Maßstab: Tage, direkte Nutzungsmengen oder externe Beträge. */
function massstabDerNutzung(position: Abrechnungsposition, zeitanteil: string): string {
  if (position.externeBetragsquelle !== undefined) {
    return (
      `Externe Eurobeträge je Nutzung; Quelle: ${position.externeBetragsquelle}; ` +
      `externer Nutzungsbetrag: ${alsEuro(position.externerBetragCent ?? 0)}.`
    )
  }

  if (position.verbrauch !== undefined) {
    if (position.verbrauchsNutzung === undefined) {
      return position.einheitsbetragCent === 0
        ? 'Kein Einheitsbetrag auf Nutzungen zu verteilen.'
        : 'Direktverbrauch dieser Nutzung in diesem Ausgabestand nicht überliefert.'
    }

    return (
      'Direktverbrauch dieser Nutzung: ' +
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
      position.verbrauchsNutzung.masseinheit
    )
  }

  return zeitanteil
}

/**
 * Die Heizkosten, getrennt von allem übrigen.
 *
 * Sie stehen in einem eigenen Abschnitt und nicht als weitere Position: sie
 * folgen nicht aus einem Einheitsbetrag und nicht aus den Tagen, sondern aus
 * dem, was der Ablesedienst für diesen Nutzungszeitraum ausgewiesen hat. In der
 * Aufstellung darüber trügen sie einen Maßstab, den niemand angewandt hat.
 */
function alteHeizkosten(betragCent: number | null, zeitraum: string): string {
  return tabelle({
    titel: 'Übernommene alte Heizkosten',
    spalten: [{ kopf: 'Position' }, { kopf: 'Ihr Anteil', zahl: true }],
    zeilen: [
      [
        {
          wert: 'Heiz- und Warmwasserkosten',
          nebenbei: `Nach der Abrechnung des Ablesedienstes für den Zeitraum ${zeitraum}.`,
        },
        { wert: betragCent === null ? 'nicht vollständig erfasst' : alsEuro(betragCent) },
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
function abschluss(abrechnung: VollstaendigeAbrechnung): string {
  const kostenzeilen = [
    [{ wert: 'Umlagefähige Betriebskosten' }, { wert: alsEuro(abrechnung.betriebskostenCent) }],
    ...(abrechnung.alteHeizkostenAusgewiesen
      ? [[{ wert: 'Übernommene alte Heizkosten' }, { wert: alsEuro(abrechnung.heizkostenCent ?? 0) }]]
      : []),
  ]
  return tabelle({
    titel: 'Vorauszahlungen und Saldo',
    spalten: [{ kopf: 'Posten' }, { kopf: 'Betrag', zahl: true }],
    zeilen: [
      ...kostenzeilen,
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
