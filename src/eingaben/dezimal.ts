/** Die gemeinsame Obergrenze für direkt erfasste, skalierte Dezimalmengen. */
export const maximaleDezimalstellen = 6

const maximaleEingabelaenge = 32

export type LesefehlerDezimalmenge = 'ungueltig' | 'zu-genau' | 'zu-gross'

export type LeseergebnisDezimalmenge =
  | { readonly menge: number; readonly fehler: null }
  | { readonly menge: null; readonly fehler: LesefehlerDezimalmenge }

/**
 * Liest eine nicht negative Dezimalzahl als ganzzahlige Menge in der
 * angeforderten Genauigkeit. Der Fehler unterscheidet unlesbare, zu präzise
 * und zu große Eingaben für Anzeige und Anwendung.
 */
export function leseDezimalmenge(wert: string, dezimalstellen: number): LeseergebnisDezimalmenge {
  if (
    !Number.isInteger(dezimalstellen) ||
    dezimalstellen < 0 ||
    dezimalstellen > maximaleDezimalstellen
  ) {
    return { menge: null, fehler: 'zu-genau' }
  }
  if (wert.length > maximaleEingabelaenge) return { menge: null, fehler: 'zu-gross' }

  const treffer = /^(\d+)(?:[,.](\d+))?$/.exec(wert.trim())
  if (treffer === null) return { menge: null, fehler: 'ungueltig' }
  if ((treffer[2]?.length ?? 0) > dezimalstellen) return { menge: null, fehler: 'zu-genau' }

  const skala = 10n ** BigInt(dezimalstellen)
  const nachkomma = (treffer[2] ?? '').padEnd(dezimalstellen, '0')
  const skaliert = BigInt(treffer[1] ?? '0') * skala + BigInt(nachkomma || '0')
  if (skaliert > BigInt(Number.MAX_SAFE_INTEGER)) return { menge: null, fehler: 'zu-gross' }
  return { menge: Number(skaliert), fehler: null }
}

/** Ob die Summe skalierter Mengen in einer sicheren Ganzzahl bleibt. */
export function istSichereDezimalsumme(mengen: readonly (number | null)[]): boolean {
  const summe = mengen.reduce((bisher, menge) => bisher + BigInt(menge ?? 0), 0n)
  return summe <= BigInt(Number.MAX_SAFE_INTEGER)
}
