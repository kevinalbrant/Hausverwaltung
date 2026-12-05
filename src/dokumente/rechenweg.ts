import { alsEuro, alsGewicht, alsVerbrauchsmasstab } from '../darstellung/format.ts'
import type { Schluesseltyp } from '../gemeinschaft/begriffe.ts'

type Verbrauch = {
  readonly menge?: string | null
  readonly gesamtmenge: string | null
  readonly masseinheit: string
}

/** Der Zahlenwert, der für genau diesen Schlüssel tatsächlich in die Verteilung einging. */
export function alsSchluesselwert(
  schluessel: Schluesseltyp | null,
  angaben: {
    readonly gewicht?: number | null
    readonly gesamtgewicht?: number | null
    readonly personentage?: boolean
    readonly festeZuordnungCent?: number | null
    readonly verbrauch?: Verbrauch | null
    readonly ueberliefert: boolean
  },
): string {
  if (schluessel === null) return 'Kein Umlageschlüssel gewählt.'

  if (schluessel === 'festeEurobetraege') {
    return angaben.festeZuordnungCent === undefined || angaben.festeZuordnungCent === null
      ? 'Fester Eurobetrag nicht überliefert.'
      : `Feste Zuordnung: ${alsEuro(angaben.festeZuordnungCent)}`
  }

  if (schluessel === 'verbrauch') {
    if (angaben.verbrauch === undefined || angaben.verbrauch === null) {
      return 'Verbrauchswerte nicht überliefert.'
    }
    return alsVerbrauchsmasstab(angaben.verbrauch)
  }

  if (
    !angaben.ueberliefert ||
    angaben.gewicht === undefined ||
    angaben.gewicht === null ||
    angaben.gesamtgewicht === undefined ||
    angaben.gesamtgewicht === null
  ) {
    return 'Schlüsselwerte nicht überliefert.'
  }

  const einheit = einheitDesGewichts(schluessel, angaben.personentage === true)
  return `${alsNumerischerGewichtswert(schluessel, angaben.gewicht, angaben.personentage === true)} von ${alsNumerischerGewichtswert(
    schluessel,
    angaben.gesamtgewicht,
    angaben.personentage === true,
  )}${einheit}`
}

/** Die Gesamtgrundlage steht auch in der kompakten Kostenübersicht beim Schlüssel. */
export function alsGesamtschluesselwert(
  schluessel: Schluesseltyp | null,
  angaben: {
    readonly gesamtgewicht?: number | null
    readonly personentage?: boolean
    readonly verbrauch?: Verbrauch | null
    readonly ueberliefert: boolean
  },
): string {
  if (schluessel === null) return 'Kein Umlageschlüssel gewählt.'
  if (schluessel === 'festeEurobetraege') {
    return 'Feste Zuordnung je Einheit; kein relatives Gewicht.'
  }
  if (schluessel === 'verbrauch') {
    return angaben.verbrauch === undefined || angaben.verbrauch === null
      ? 'Verbrauchswerte nicht überliefert.'
      : alsVerbrauchsmasstab(angaben.verbrauch)
  }
  if (!angaben.ueberliefert || angaben.gesamtgewicht === undefined || angaben.gesamtgewicht === null) {
    return 'Gesamtschlüsselwert nicht überliefert.'
  }

  return `Gesamtschlüsselwert: ${alsNumerischerGewichtswert(
    schluessel,
    angaben.gesamtgewicht,
    angaben.personentage === true,
  )}${einheitDesGewichts(schluessel, angaben.personentage === true)}`
}

/** Der Gesamtwert ohne beschreibendes Etikett für eine eigene Tabellenspalte. */
export function alsSchluesselwertGesamt(
  schluessel: Schluesseltyp | null,
  angaben: Parameters<typeof alsGesamtschluesselwert>[1],
): string {
  const wert = alsGesamtschluesselwert(schluessel, angaben)
  if (
    wert === 'Kein Umlageschlüssel gewählt.' ||
    wert === 'Feste Zuordnung je Einheit; kein relatives Gewicht.' ||
    wert.endsWith('nicht überliefert.')
  ) {
    return '—'
  }
  return wert.replace(/^(?:Gesamtverbrauch|Gesamtschlüsselwert):\s*/, '')
}

/** Der eigene Wert ohne den Gesamtwert, wenn beide eine Spalte bekommen. */
export function alsEigenerSchluesselwert(
  schluessel: Schluesseltyp | null,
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

const ganzzahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

/** Wohnfläche braucht m² auf beiden Seiten; andere Gewichte teilen eine Einheit am Ende. */
function alsNumerischerGewichtswert(
  schluessel: Schluesseltyp,
  gewicht: number,
  personentage: boolean,
): string {
  return schluessel === 'wohnflaeche'
    ? alsGewicht(schluessel, gewicht, personentage)
    : ganzzahl.format(gewicht)
}

/** Eine Maßeinheit passend zum tatsächlich verwendeten Gewichtstyp. */
function einheitDesGewichts(schluessel: Schluesseltyp, personentage: boolean): string {
  switch (schluessel) {
    case 'miteigentumsanteil':
      return ' MEA'
    case 'wohnflaeche':
      return '' // alsGewicht gibt bereits m² aus.
    case 'einheitenzahl':
      return ' Einheiten'
    case 'personenzahl':
      return personentage ? ' Personentage' : ' Personen'
    case 'festeAnteile':
      return ' Gewichtspunkte'
    case 'verbrauch':
    case 'festeEurobetraege':
      return ''
  }
}
