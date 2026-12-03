import { alsEuro, alsGewicht, alsVerbrauchsmasstab } from '../darstellung/format.ts'
import type { Schluesseltyp } from '../gemeinschaft/begriffe.ts'

type Verbrauch = {
  readonly menge?: string | null
  readonly gesamtmenge: string | null
  readonly masseinheit: string
}

/** Der gemeinsame Nenner der überlieferten Einheitsgewichte. */
export function gewichtssumme(gewichte: readonly { readonly gewicht?: number | null }[]): number {
  return gewichte.reduce((summe, eintrag) => summe + (eintrag.gewicht ?? 0), 0)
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
      return 'Verbrauchswerte dieser Fassung nicht überliefert.'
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
    return 'Schlüsselwerte dieser Fassung nicht überliefert.'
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
      ? 'Verbrauchswerte dieser Fassung nicht überliefert.'
      : alsVerbrauchsmasstab(angaben.verbrauch)
  }
  if (!angaben.ueberliefert || angaben.gesamtgewicht === undefined || angaben.gesamtgewicht === null) {
    return 'Gesamtschlüsselwert dieser Fassung nicht überliefert.'
  }

  return `Gesamtschlüsselwert: ${alsNumerischerGewichtswert(
    schluessel,
    angaben.gesamtgewicht,
    angaben.personentage === true,
  )}${einheitDesGewichts(schluessel, angaben.personentage === true)}`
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
