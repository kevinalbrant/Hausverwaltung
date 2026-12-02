export const monatsnamen = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const

export function monatsname(monat: number | null | undefined): string {
  return monat === null || monat === undefined ? '—' : (monatsnamen[monat - 1] ?? '—')
}
