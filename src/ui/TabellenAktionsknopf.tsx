type Symbol = 'bearbeiten' | 'loeschen'

const bootstrapSymbol: Record<Symbol, string> = {
  bearbeiten: 'bi-pencil',
  loeschen: 'bi-trash3',
}

export function TabellenAktionsknopf(eigenschaften: {
  symbol: Symbol
  beschriftung: string
  ausfuehren: () => void
}) {
  return (
    <button
      type="button"
      className="leise tabellen-aktionsknopf"
      aria-label={eigenschaften.beschriftung}
      title={eigenschaften.beschriftung}
      onClick={eigenschaften.ausfuehren}
    >
      <i className={`bi ${bootstrapSymbol[eigenschaften.symbol]}`} aria-hidden="true" />
    </button>
  )
}
