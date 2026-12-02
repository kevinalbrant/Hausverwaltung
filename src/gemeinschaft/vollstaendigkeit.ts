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

    if (eintrag.schluessel === 'verbrauch') {
      // Bei null Euro muss es keine künstlichen Verbrauchsmengen geben. Bei
      // echten Kosten dagegen sind fehlende Angaben kein stilles null.
      if (eintrag.betragCent === 0) continue
      if (eintrag.verbrauch === null || eintrag.verbrauch === undefined) {
        gruende.push({ code: 'verbrauchsverteilung-fehlt', bezeichnung: eintrag.bezeichnung })
        continue
      }

      const fehlendeEinheiten = eintrag.anteile
        .filter(
          (anteil) =>
            anteil.verbrauch === null ||
            anteil.verbrauch === undefined ||
            anteil.verbrauch.menge === null,
        )
        .map((anteil) => bezeichnungJeEinheit.get(anteil.einheitId) ?? String(anteil.einheitId))
      if (fehlendeEinheiten.length > 0) {
        gruende.push({
          code: 'verbrauchsmengen-fehlen',
          bezeichnung: eintrag.bezeichnung,
          fehlendeEinheiten,
        })
        continue
      }

      const gesamtmengeSkaliert = eintrag.anteile.reduce(
        (summe, anteil) => summe + BigInt((anteil.verbrauch?.menge ?? '0').replace(',', '')),
        0n,
      )
      if (gesamtmengeSkaliert === 0n) {
        gruende.push({
          code: 'keine-verbrauchsgrundlage',
          bezeichnung: eintrag.bezeichnung,
          betragCent: eintrag.betragCent,
          zugeordnetCent: eintrag.zugeordnetCent,
          offenCent: eintrag.offenCent,
        })
      }
      continue
    }

    if (eintrag.schluessel === 'personenzahl') {
      if (eintrag.betragCent === 0) continue
      const fehlende = (eintrag.personenzeiten ?? []).filter(
        (personenzahl) => personenzahl.personentage === null,
      )
      if (fehlende.length > 0) {
        gruende.push({
          code: 'personenzeiten-fehlen',
          bezeichnung: eintrag.bezeichnung,
          fehlendeEinheiten: fehlende.map(
            (personenzahl) =>
              bezeichnungJeEinheit.get(personenzahl.einheitId) ?? String(personenzahl.einheitId),
          ),
          fehlendeTage: fehlende.reduce((tage, personenzahl) => tage + personenzahl.fehlendeTage, 0),
        })
      } else if (!eintrag.verteilbar && eintrag.betragCent !== 0) {
        gruende.push({
          code: 'keine-verteilungsgrundlage',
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
    case 'verbrauchsverteilung-fehlt':
      return `${grund.bezeichnung}: Maßeinheit und Verbrauchsmengen müssen erfasst werden.`
    case 'verbrauchsmengen-fehlen':
      return `${grund.bezeichnung}: Verbrauch fehlt für ${grund.fehlendeEinheiten?.join(', ') ?? 'mindestens eine Einheit'}.`
    case 'keine-verbrauchsgrundlage':
      return `${grund.bezeichnung}: Gesamtverbrauch ist null — ${alsEuro(Math.abs(grund.offenCent ?? 0))} bleiben offen.`
    case 'personenzeiten-fehlen':
      return `${grund.bezeichnung}: Personenzahl fehlt für ${grund.fehlendeEinheiten?.join(', ') ?? 'mindestens eine Einheit'} während ${grund.fehlendeTage ?? 0} Tagen der Wirtschaftsperiode.`
  }
}
