import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from './begriffe.ts'
import type {
  Jahreskontostand,
  JahreskontostandHerkunft,
  JahreskontostandSpeicherung,
} from './jahreskontostaende-begriffe.ts'
import { pruefeOffen } from './fassungen.ts'
import { pruefeAngelegt } from './wirtschaftsperioden.ts'

const herkuenfte: readonly JahreskontostandHerkunft[] = ['kontoauszug', 'vorjahresendstand']

/** Die Jahresbestände aller Bankkonten, einschließlich noch nicht erfasster. */
export function liste(datenbank: DatabaseSync, jahr: number): readonly Jahreskontostand[] {
  pruefeAngelegt(datenbank, jahr)

  const bewegungen = datenbank.prepare(
    `SELECT
       COALESCE((SELECT SUM(betrag_cent) FROM buchung
                 WHERE bankkonto_id = ? AND
                   CASE WHEN datum IS NULL THEN zuordnungsjahr = ? ELSE substr(datum, 1, 4) = ? END), 0)
       + COALESCE((SELECT SUM(betrag_cent) FROM umbuchung
                   WHERE nach_bankkonto_id = ? AND substr(datum, 1, 4) = ?), 0)
       - COALESCE((SELECT SUM(betrag_cent) FROM umbuchung
                   WHERE von_bankkonto_id = ? AND substr(datum, 1, 4) = ?), 0)
       + COALESCE((SELECT SUM(betrag_cent) FROM vorschuss
                   WHERE bankkonto_id = ? AND zuordnungsjahr = ?), 0) AS betrag_cent`,
  )

  return datenbank
    .prepare(
      'SELECT bankkonto.id, bankkonto.bezeichnung, bankkonto.zweck, ' +
        'eigener.anfangsbestand_cent, eigener.anfangsbestand_herkunft, ' +
        'eigener.endbestand_cent, vorjahr.endbestand_cent AS vorjahr_endbestand_cent ' +
        'FROM bankkonto ' +
        'LEFT JOIN jahreskontostand AS eigener ON eigener.bankkonto_id = bankkonto.id AND eigener.jahr = ? ' +
        'LEFT JOIN jahreskontostand AS vorjahr ON vorjahr.bankkonto_id = bankkonto.id AND vorjahr.jahr = ? ' +
        'ORDER BY bankkonto.id',
    )
    .all(jahr, jahr - 1)
    .map((zeile) => {
      const anfang = nullableCent(zeile['anfangsbestand_cent'])
      const endbestand = nullableCent(zeile['endbestand_cent'])
      const vorgeschlagen = nullableCent(zeile['vorjahr_endbestand_cent'])
      const bewegungenCent = Number(
        bewegungen.get(
          Number(zeile['id']),
          jahr,
          String(jahr),
          Number(zeile['id']),
          String(jahr),
          Number(zeile['id']),
          String(jahr),
          Number(zeile['id']),
          jahr,
        )?.['betrag_cent'] ?? 0,
      )

      return {
        jahr,
        bankkonto: {
          id: Number(zeile['id']),
          bezeichnung: String(zeile['bezeichnung']),
          zweck: zeile['zweck'] as Jahreskontostand['bankkonto']['zweck'],
        },
        anfangsbestandCent: anfang,
        anfangsbestandHerkunft:
          zeile['anfangsbestand_herkunft'] === null || zeile['anfangsbestand_herkunft'] === undefined
            ? null
            : (String(zeile['anfangsbestand_herkunft']) as JahreskontostandHerkunft),
        endbestandCent: endbestand,
        endbestandHerkunft: endbestand === null ? null : 'kontoauszug',
        bewegungenCent,
        berechneterEndbestandCent: anfang === null ? null : anfang + bewegungenCent,
        vorgeschlagenerAnfangsbestandCent: vorgeschlagen,
        abweichungZumVorjahrCent:
          anfang === null || vorgeschlagen === null ? null : anfang - vorgeschlagen,
      }
    })
}

/** Speichert alle gezeigten Jahresbestände als einen atomaren Eingabevorgang. */
export function speichern(
  datenbank: DatabaseSync,
  jahr: number,
  eingaben: readonly JahreskontostandSpeicherung[],
): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Jahresbestände')

  if (!Array.isArray(eingaben)) {
    throw new Eingabefehler('Jahresbestände: bitte eine Liste der Bankkonten angeben.')
  }

  const ids = new Set<number>()
  const geprueft = eingaben.map((eingabe) => {
    const bankkontoId = eingabe?.bankkontoId
    const anfang = eingabe?.anfangsbestandCent
    const herkunft = eingabe?.anfangsbestandHerkunft
    const ende = eingabe?.endbestandCent
    const felder: Array<readonly [string, unknown, 'ganzzahl' | 'ganzzahlAbNull']> = [
      ['bankkontoId', bankkontoId, 'ganzzahlAbNull'],
    ]
    if (anfang !== null) felder.push(['anfangsbestandCent', anfang, 'ganzzahl'])
    if (ende !== null) felder.push(['endbestandCent', ende, 'ganzzahl'])
    pruefeForm('Jahreskontostand', felder)

    if (ids.has(bankkontoId)) {
      throw new Eingabefehler('Jahresbestände: dasselbe Bankkonto wurde mehrfach angegeben.')
    }
    ids.add(bankkontoId)

    if (anfang === null && herkunft !== null) {
      throw new Eingabefehler('Jahreskontostand: ohne Anfangsbestand gibt es keine Herkunft.')
    }
    if (anfang !== null && (herkunft === null || !herkuenfte.includes(herkunft))) {
      throw new Eingabefehler('Jahreskontostand: bitte die Herkunft des Anfangsbestands angeben.')
    }

    const bankkonto = datenbank.prepare('SELECT id FROM bankkonto WHERE id = ?').get(bankkontoId)
    if (bankkonto === undefined) {
      throw new Eingabefehler('Unbekanntes Bankkonto: ' + bankkontoId)
    }

    if (herkunft === 'vorjahresendstand') {
      const vorjahr = datenbank
        .prepare(
          'SELECT endbestand_cent FROM jahreskontostand WHERE jahr = ? AND bankkonto_id = ?',
        )
        .get(jahr - 1, bankkontoId)?.['endbestand_cent']
      if (vorjahr === null || vorjahr === undefined) {
        throw new Eingabefehler(
          'Jahreskontostand: für ' +
            jahr +
            ' gibt es keinen erfassten Vorjahresendstand, den Sie übernehmen können.',
        )
      }
      if (anfang !== Number(vorjahr)) {
        throw new Eingabefehler(
          'Jahreskontostand: ein übernommener Anfangsbestand muss dem Vorjahresendstand entsprechen. ' +
            'Für eine abweichende Zahl wählen Sie „Kontoauszug".',
        )
      }
    }

    return { bankkontoId, anfang, herkunft, ende }
  })

  datenbank.exec('BEGIN')
  try {
    const loesche = datenbank.prepare(
      'DELETE FROM jahreskontostand WHERE jahr = ? AND bankkonto_id = ?',
    )
    const speichern = datenbank.prepare(
      'INSERT INTO jahreskontostand ' +
        '(jahr, bankkonto_id, anfangsbestand_cent, anfangsbestand_herkunft, endbestand_cent) ' +
        'VALUES (?, ?, ?, ?, ?) ' +
        'ON CONFLICT (jahr, bankkonto_id) DO UPDATE SET ' +
        'anfangsbestand_cent = excluded.anfangsbestand_cent, ' +
        'anfangsbestand_herkunft = excluded.anfangsbestand_herkunft, ' +
        'endbestand_cent = excluded.endbestand_cent',
    )

    for (const eingabe of geprueft) {
      if (eingabe.anfang === null && eingabe.ende === null) {
        loesche.run(jahr, eingabe.bankkontoId)
      } else {
        speichern.run(
          jahr,
          eingabe.bankkontoId,
          eingabe.anfang,
          eingabe.herkunft,
          eingabe.ende,
        )
      }
    }
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    throw fehler
  }
}

function nullableCent(wert: unknown): number | null {
  return wert === null || wert === undefined ? null : Number(wert)
}
