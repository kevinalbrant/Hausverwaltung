/**
 * Die Begriffe des Kontexts Vermietung als Typen — die Sprache, in der Seam B
 * spricht. Sie stehen hier und nicht in `anwendung.ts`, damit die Module des
 * Kontexts sie benutzen können, ohne von der Schnittstelle abzuhängen, die sie
 * selbst bilden.
 *
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type { Einheit } from '../gemeinschaft/begriffe.ts'

export type { Einheit } from '../gemeinschaft/begriffe.ts'

/**
 * Die Anschrift eines Mieters.
 *
 * Eigener Typ und nicht der der Gemeinschaft, obwohl er dieselben drei Felder
 * hat: die Anschrift eines Mieters geht die Gemeinschaft nichts an (ADR-0002),
 * und ein geteilter Typ wäre die eine Naht, an der sie doch hinüberflösse.
 *
 * Es ist die Anschrift, unter der der Mieter erreichbar ist — während des
 * Mietverhältnisses die Einheit selbst, danach die neue. Die Abrechnung kommt
 * fast immer nach dem Auszug.
 */
export type Anschrift = {
  readonly strasse: string
  readonly plz: string
  readonly ort: string
}

/**
 * Die Person, die eine Einheit aufgrund eines Mietverhältnisses bewohnt.
 *
 * Sie steht im Mietverhältnis und nicht daneben: ein Mieter ohne Mietverhältnis
 * ist in diesem System niemand, und derselbe Name im nächsten Vertrag ist ein
 * zweites Mietverhältnis und keine Fortsetzung des ersten.
 */
export type Mieter = {
  readonly name: string
  readonly anschrift: Anschrift
}

/**
 * Die zeitlich begrenzte Überlassung einer Einheit an einen Mieter, wie sie
 * erfasst wird.
 *
 * Die Vorauszahlungen und die Kaltmiete sind **monatliche** Beträge — das ist
 * die Angabe, die im Mietvertrag steht. Was in einer Wirtschaftsperiode
 * zusammenkommt, folgt daraus und wird nicht daneben geführt: zwei Fassungen
 * derselben Zahl könnten voneinander abweichen.
 */
export type MietverhaeltnisEingabe = {
  /** Die vermietete Einheit. Sie gehört der Gemeinschaft; hier steht nur ihre Kennung. */
  readonly einheitId: number
  readonly mieter: Mieter
  /** Der erste Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly beginn: string
  /**
   * Der letzte Tag als `JJJJ-MM-TT`, einschließlich — oder `null`, solange das
   * Mietverhältnis läuft. `null` heißt „noch offen" und nicht „unbekannt": ein
   * erfundenes Ende in ferner Zukunft sähe aus wie eine Angabe.
   */
  readonly ende: string | null
  /**
   * Wie viele Personen die Einheit bewohnen.
   *
   * Nicht dieselbe Zahl wie die Personenzahl der Gemeinschaft: die zählt je
   * Einheit und Wirtschaftsperiode für deren Umlageschlüssel, diese gehört zum
   * Mietverhältnis und wechselt mit ihm. Bei einem Mieterwechsel im laufenden
   * Jahr hat eine Einheit hier zwei Zahlen und dort eine.
   */
  readonly personenzahl: number
  /** Die monatliche Vorauszahlung auf die Betriebskosten, ganzzahlig in Cent. */
  readonly betriebskostenvorauszahlungMonatlichCent: number
  /**
   * Die monatliche Vorauszahlung auf die Heizkosten, ganzzahlig in Cent.
   * Getrennt von der auf die Betriebskosten geführt, weil die Abrechnung beide
   * Bereiche getrennt ausweist.
   */
  readonly heizkostenvorauszahlungMonatlichCent: number
  /**
   * Die monatliche Kaltmiete, ganzzahlig in Cent — ein reines Stammdatum. Sie
   * geht in keine Abrechnung ein; Mietzahlungen und Forderungen sind nicht
   * Gegenstand dieses Kontexts.
   */
  readonly kaltmieteMonatlichCent: number
}

export type Mietverhaeltnis = MietverhaeltnisEingabe & {
  readonly id: number
}

/**
 * Der Teil einer Wirtschaftsperiode, in dem ein bestimmtes Mietverhältnis
 * bestand — die Grundlage der tagesanteiligen Aufteilung bei Mieterwechsel.
 */
export type Nutzungszeitraum = {
  /** Der erste Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly von: string
  /** Der letzte Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly bis: string
  /**
   * Die Zahl der Tage, beide Grenzen mitgezählt. Sie wird ausgewiesen und nicht
   * dem Leser überlassen: sie ist das Gewicht der späteren Aufteilung, und wer
   * sie selbst aus zwei Tagen errechnet, rechnet den Schalttag irgendwann
   * falsch.
   */
  readonly tage: number
}

/** Ein Mietverhältnis, so wie es in einer bestimmten Periode zu sehen ist. */
export type Periodenmietverhaeltnis = Mietverhaeltnis & {
  readonly nutzungszeitraum: Nutzungszeitraum
}

/** Was in einer Periode auf einer Einheit an Mietverhältnissen bestand. */
export type Einheitsvermietung = {
  /**
   * Die Einheit samt ihrem Eigentümer — dem Vermieter, dessen Abrechnung
   * gegenüber seinem Mieter aus diesen Angaben entsteht.
   */
  readonly einheit: Einheit
  /**
   * Die Mietverhältnisse, die in der Periode bestanden, nach Beginn geordnet.
   * Leer, wenn die Einheit nicht vermietet war — nicht jede Einheit hat einen
   * Mieter, und die selbstbewohnte gehört trotzdem in die Aufstellung.
   */
  readonly mietverhaeltnisse: readonly Periodenmietverhaeltnis[]
}

/**
 * Zwei Mietverhältnisse derselben Einheit, die sich zeitlich überschneiden.
 *
 * Das kann es nicht geben, und trotzdem weist die Anwendung es nicht ab: sie
 * zeigt es an. Wer zwei Verträge erfasst und sich beim Datum vertut, soll den
 * Fehler sehen und ihn berichtigen können — und nicht die zweite Eingabe
 * verlieren, weil die erste falsch war.
 */
export type Ueberschneidung = {
  readonly einheitId: number
  /** Die beiden Beteiligten, das früher beginnende zuerst. */
  readonly mietverhaeltnisIds: readonly [number, number]
  /** Der erste Tag, an dem beide bestanden. */
  readonly von: string
  /** Der letzte gemeinsame Tag, oder `null`, wenn beide noch offen sind. */
  readonly bis: string | null
}

/**
 * Die Mietverhältnisse einer Wirtschaftsperiode, je Einheit.
 *
 * Ohne Jahresangabe die jüngste Periode; ohne jede Periode eine leere Auskunft,
 * die die Oberfläche anzeigen kann, statt eine Fehlermeldung zu brauchen.
 */
export type Mietverhaeltnisuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Jede Einheit eine Zeile, in stabiler Reihenfolge — auch die unvermietete. */
  readonly jeEinheit: readonly Einheitsvermietung[]
  /**
   * Alle Überschneidungen des Bestands, nicht nur die der gezeigten Periode.
   *
   * Eine Überschneidung ist eine Aussage über die Daten und nicht über das
   * Jahr, das gerade offen ist: ein Erfassungsfehler in einer Periode, die
   * niemand ansieht, ist genau der, der sonst nie auffällt.
   */
  readonly ueberschneidungen: readonly Ueberschneidung[]
}
