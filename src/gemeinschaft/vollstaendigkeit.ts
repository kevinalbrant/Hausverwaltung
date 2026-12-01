import { alsEuro } from '../darstellung/format.ts'
import type { Einheit, Verteilungsposten, Vollstaendigkeit, Vollstaendigkeitsgrund } from './begriffe.ts'

/** Die gemeinsame fachliche Antwort auf die Frage, ob alle Posten aufgehen. */
export function bestimmeVollstaendigkeit(
  posten: readonly Verteilungsposten[],
  einheiten: readonly Einheit[],
): Vollstaendigkeit {
  const bezeichnungJeEinheit = new Map(
    einheiten.map((einheit) => [einheit.id, einheit.bezeichnung]),
  )
  const gruende: Vollstaendigkeitsgrund[] = []

  for (const eintrag of posten) {
    if (eintrag.schluessel === null) {
      gruende.push({ code: 'schluessel-fehlt', bezeichnung: eintrag.bezeichnung })
      continue
    }

    if (eintrag.schluessel === 'festeEurobetraege') {
      const fehlendeEinheiten = eintrag.anteile
        .filter((anteil) => !anteil.betragErfasst)
        .map((anteil) => bezeichnungJeEinheit.get(anteil.einheitId) ?? String(anteil.einheitId))
      if (fehlendeEinheiten.length > 0) {
        gruende.push({
          code: 'feste-eurobetraege-fehlen',
          bezeichnung: eintrag.bezeichnung,
          fehlendeEinheiten,
        })
      }

      const vorzeichenFalsch =
        eintrag.betragCent !== 0 &&
        eintrag.anteile.some(
          (anteil) =>
            anteil.betragErfasst &&
            anteil.betragCent !== 0 &&
            Math.sign(anteil.betragCent) !== Math.sign(eintrag.betragCent),
        )
      if (vorzeichenFalsch) {
        gruende.push({
          code: 'vorzeichen-falsch',
          bezeichnung: eintrag.bezeichnung,
          betragCent: eintrag.betragCent,
          zugeordnetCent: eintrag.zugeordnetCent,
          offenCent: eintrag.offenCent,
        })
      }

      if (eintrag.offenCent !== 0) {
        gruende.push({
          code: 'verteilungsdifferenz',
          bezeichnung: eintrag.bezeichnung,
          betragCent: eintrag.betragCent,
          zugeordnetCent: eintrag.zugeordnetCent,
          offenCent: eintrag.offenCent,
        })
      }
      continue
    }

    if (!eintrag.verteilbar && eintrag.betragCent !== 0) {
      gruende.push({
        code: 'keine-verteilungsgrundlage',
        bezeichnung: eintrag.bezeichnung,
        betragCent: eintrag.betragCent,
        zugeordnetCent: eintrag.zugeordnetCent,
        offenCent: eintrag.offenCent,
      })
    }
  }

  return { vollstaendig: gruende.length === 0, gruende }
}

/** Formuliert dieselben Gründe für Fehler, die Anzeige und den Dokumentexport. */
export function vollstaendigkeitsmeldung(status: Vollstaendigkeit): string {
  return status.gruende.map(grundmeldung).join(' ')
}

function grundmeldung(grund: Vollstaendigkeitsgrund): string {
  switch (grund.code) {
    case 'schluessel-fehlt':
      return `${grund.bezeichnung}: Umlageschlüssel muss ausgewählt werden.`
    case 'feste-eurobetraege-fehlen':
      return `${grund.bezeichnung}: Fester Eurobetrag fehlt für ${grund.fehlendeEinheiten?.join(', ') ?? 'mindestens eine Einheit'}.`
    case 'vorzeichen-falsch':
      return `${grund.bezeichnung}: Vorzeichen unpassend — Gesamtbetrag ${alsEuro(grund.betragCent ?? 0)}, zugeordnet ${alsEuro(grund.zugeordnetCent ?? 0)}.`
    case 'verteilungsdifferenz': {
      const offenCent = grund.offenCent ?? 0
      const richtung =
        Math.sign(offenCent) === Math.sign(grund.betragCent ?? 0)
          ? 'noch offen'
          : 'überverteilt'
      return `${grund.bezeichnung}: ${alsEuro(grund.zugeordnetCent ?? 0)} zugeordnet, ${alsEuro(Math.abs(offenCent))} ${richtung} (Gesamt ${alsEuro(grund.betragCent ?? 0)}).`
    }
    case 'keine-verteilungsgrundlage':
      return `${grund.bezeichnung}: Kein positiver Verteilungsmaßstab — ${alsEuro(Math.abs(grund.offenCent ?? 0))} bleiben offen.`
  }
}
