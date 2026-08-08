/**
 * Die Begriffe des Kontexts Gemeinschaft als Typen — die Sprache, in der Seam A
 * spricht. Sie stehen hier und nicht in `anwendung.ts`, damit die Module des
 * Kontexts sie benutzen können, ohne von der Schnittstelle abzuhängen, die sie
 * selbst bilden.
 *
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

/**
 * Eine Eingabe erfüllt nicht die Form, die die Anwendung erwartet. Die Prüfung
 * gehört hierher und nicht in die HTTP-Schicht, die nichts entscheidet.
 */
export class Eingabefehler extends Error {}

export type Anschrift = {
  readonly strasse: string
  readonly plz: string
  readonly ort: string
}

export type Bankverbindung = {
  readonly kreditinstitut: string
  readonly iban: string
  readonly bic: string
}

export type GemeinschaftStammdaten = {
  readonly name: string
  readonly anschrift: Anschrift
  readonly bankverbindung: Bankverbindung
  /**
   * Der Wert, zu dem sich die Miteigentumsanteile aller Einheiten ergänzen
   * sollen — üblicherweise 1000. Er ist ein Vergleichsmaßstab, keine Regel: die
   * Anwendung weist eine Abweichung aus, verhindert sie aber nicht.
   */
  readonly miteigentumsanteileGesamt: number
}

export type EigentuemerEingabe = {
  readonly name: string
  readonly anschrift: Anschrift
}

export type Eigentuemer = EigentuemerEingabe & {
  readonly id: number
}

export type EinheitEingabe = {
  readonly bezeichnung: string
  /** Ganzzahliger Anteil am gemeinschaftlichen Eigentum, gemessen am Gesamtwert. */
  readonly miteigentumsanteil: number
  /**
   * Die Wohnfläche in Quadratdezimetern, also in Hundertsteln eines
   * Quadratmeters: 72,45 m² sind 7245. Ganzzahlig aus demselben Grund, aus dem
   * Geldbeträge in Cent geführt werden — sie ist Gewicht einer Verteilung, und
   * Gleitkommazahlen ließen deren Summe nicht aufgehen.
   */
  readonly wohnflaecheQuadratdezimeter: number
  readonly eigentuemerId: number
}

export type Einheit = Omit<EinheitEingabe, 'eigentuemerId'> & {
  readonly id: number
  readonly eigentuemer: Eigentuemer
}

export type Einheitenuebersicht = {
  /** In stabiler Reihenfolge — der, in der die Einheiten angelegt wurden. */
  readonly einheiten: readonly Einheit[]
  /**
   * Alle Eigentümer, auch solche ohne Einheit. Sie gehören in dieselbe Auskunft
   * wie die Einheiten: wer die Zuordnung ändern will, braucht die Auswahl, und
   * zwei getrennte Abrufe könnten zwei Stände sehen.
   */
  readonly eigentuemer: readonly Eigentuemer[]
  readonly miteigentumsanteileSumme: number
  /** Der hinterlegte Gesamtwert, oder `null`, solange keine Stammdaten erfasst sind. */
  readonly miteigentumsanteileGesamt: number | null
  /** Sichtbarer Hinweis auf einen Tippfehler — nie ein Grund, eine Eingabe abzuweisen. */
  readonly miteigentumsanteileWeichenAb: boolean
}

export type KostenartEingabe = {
  readonly bezeichnung: string
  /**
   * Ob ein vermietender Eigentümer diese Kosten an seinen Mieter weitergeben
   * darf.
   *
   * Fehlt die Angabe, heißt das beim Anlegen „nimm die Vorbelegung des
   * Betriebskostenkatalogs" und beim Ändern „lass den gespeicherten Wert
   * stehen". Nie heißt es `false`: die einmal getroffene Entscheidung der
   * verwaltenden Person nimmt ihr niemand ungefragt ab.
   */
  readonly umlagefaehig?: boolean
}

export type Kostenart = {
  readonly id: number
  readonly bezeichnung: string
  readonly umlagefaehig: boolean
}

/**
 * Eine Kostenart, wie der Betriebskostenkatalog sie vorschlägt — mit der
 * Fundstelle, aus der ihre Umlagefähigkeit folgt, damit die Vorbelegung
 * nachschlagbar ist und nicht geglaubt werden muss.
 */
export type Katalogeintrag = {
  readonly bezeichnung: string
  readonly umlagefaehig: boolean
  readonly fundstelle: string
}

export type Kostenartenuebersicht = {
  /** In stabiler Reihenfolge — der, in der die Kostenarten angelegt wurden. */
  readonly kostenarten: readonly Kostenart[]
  /**
   * Der Betriebskostenkatalog gehört in dieselbe Auskunft wie die Kostenarten:
   * wer eine anlegen will, braucht die Auswahl, und ein zweiter Abruf wäre nur
   * ein zweiter Weg, dasselbe zu erfahren.
   */
  readonly betriebskostenkatalog: readonly Katalogeintrag[]
}

/**
 * Wofür ein Bankkonto geführt wird. Ein Aufzählungswert und kein freier Text,
 * weil daran die Vorbelegung der Umlagerelevanz hängt.
 */
export type Bankkontozweck = 'bewirtschaftung' | 'erhaltungsruecklage'

export type BankkontoEingabe = {
  readonly bezeichnung: string
  readonly zweck: Bankkontozweck
}

export type Bankkonto = BankkontoEingabe & {
  readonly id: number
  /**
   * Der Stand in Cent — die Summe aller Buchungen dieses Kontos. Er wird
   * gerechnet und nicht geführt: ein fortgeschriebener Stand könnte von den
   * Buchungen abweichen, aus denen er entsteht.
   */
  readonly standCent: number
}

export type BuchungEingabe = {
  /** Der Tag des Zu- oder Abflusses als `JJJJ-MM-TT`. */
  readonly datum: string
  /** Ganzzahlig in Cent, Zufluss positiv und Abfluss negativ. */
  readonly betragCent: number
  readonly bankkontoId: number
  readonly kostenartId: number
  /** Wofür — in den Worten der verwaltenden Person. */
  readonly text: string
  /**
   * Ob die Buchung in die Verteilung auf die Einheiten eingeht.
   *
   * Fehlt die Angabe, heißt das beim Erfassen „nimm die Vorbelegung des
   * Kontozwecks" und beim Ändern „lass den gespeicherten Wert stehen". Nie
   * heißt es `false`: eine aus der Rücklage bezahlte Dachsanierung, die
   * ausnahmsweise doch umzulegen ist, bleibt es auch nach einer Korrektur.
   */
  readonly umlagerelevant?: boolean
}

export type Buchung = {
  readonly id: number
  readonly datum: string
  readonly betragCent: number
  readonly bankkonto: Bankkonto
  readonly kostenart: Kostenart
  readonly text: string
  readonly umlagerelevant: boolean
}

/**
 * Wonach die Buchungen eingegrenzt werden. Jede Angabe ist auslassbar; was
 * fehlt, grenzt nicht ein.
 */
export type Buchungsfilter = {
  /** Frühester Tag, einschließlich. */
  readonly von?: string
  /** Spätester Tag, einschließlich. */
  readonly bis?: string
  readonly kostenartId?: number
  readonly bankkontoId?: number
}

export type Buchungsuebersicht = {
  /** Die Buchungen des Filters, nach Datum und darin nach Erfassung geordnet. */
  readonly buchungen: readonly Buchung[]
  /**
   * Alle Bankkonten mit ihrem Stand — vom Filter unberührt, denn der Stand
   * gehört dem Konto und nicht der Anzeige. Sie gehören in dieselbe Auskunft
   * wie die Buchungen: wer filtern oder erfassen will, braucht die Auswahl.
   */
  readonly bankkonten: readonly Bankkonto[]
  /** Alle Kostenarten, aus demselben Grund. */
  readonly kostenarten: readonly Kostenart[]
  /**
   * Summe der aufgeführten Buchungen in Cent. Was der Filter zeigt, zählt er
   * auch — sonst müsste die Anzeige nachrechnen, um zu sagen, was auf eine
   * Kostenart entfallen ist.
   */
  readonly summeCent: number
}

/**
 * Wonach die Kosten einer Kostenart auf die Einheiten verteilt werden.
 *
 * Die ersten vier Schlüssel rechnen aus einer Eigenschaft der Einheit; `festeAnteile`
 * ist der Ausweg für Fälle, für die es keine berechenbare Regel gibt.
 */
export type Schluesseltyp =
  | 'miteigentumsanteil'
  | 'wohnflaeche'
  | 'einheitenzahl'
  | 'personenzahl'
  | 'festeAnteile'

/** Der Schlüssel, der gilt, solange die verwaltende Person nichts anderes sagt. */
export const schluesselVorbelegung: Schluesseltyp = 'miteigentumsanteil'

export const schluesseltypen: readonly Schluesseltyp[] = [
  'miteigentumsanteil',
  'wohnflaeche',
  'einheitenzahl',
  'personenzahl',
  'festeAnteile',
]

/** Das Gewicht, mit dem eine Einheit an einer Verteilung teilnimmt. */
export type Einheitsgewicht = {
  readonly einheitId: number
  readonly gewicht: number
}

export type UmlageschluesselEingabe = {
  readonly typ: Schluesseltyp
  /**
   * Nur bei `festeAnteile`: das Gewicht je Einheit. Was hier steht, ersetzt die
   * bisherigen Anteile vollständig — eine nicht genannte Einheit hat das
   * Gewicht null. Bei jedem anderen Schlüssel wird die Angabe nicht gebraucht;
   * sie bleibt aber erhalten, damit ein Hin- und Herwechseln des Typs die
   * mühsam eingetragenen Anteile nicht verwirft.
   */
  readonly festeAnteile?: readonly Einheitsgewicht[]
}

/** Wie viele Personen eine Einheit in einer Wirtschaftsperiode bewohnen. */
export type Personenzahl = {
  readonly einheitId: number
  readonly anzahl: number
}

/** Was auf eine Einheit entfällt, und das Gewicht, aus dem es folgt. */
export type Verteilungsanteil = {
  readonly einheitId: number
  readonly gewicht: number
  readonly betragCent: number
}

/**
 * Eine Kostenart in der Aufstellung einer Periode: was auf sie gebucht wurde
 * und wonach es verteilt wird — ohne die Aufschlüsselung auf die Einheiten.
 *
 * Die Gesamtaufstellung der Jahresabrechnung besteht aus diesen Posten; wer
 * zusätzlich wissen will, was auf jede Einheit entfällt, liest einen
 * `Verteilungsposten`.
 */
export type Gesamtposten = {
  readonly kostenart: Kostenart
  readonly schluessel: Schluesseltyp
  /**
   * Was verteilt wird: die Summe der umlagerelevanten Buchungen des Jahres auf
   * diese Kostenart. Vorzeichenbehaftet wie die Buchungen selbst — Kosten sind
   * negativ.
   */
  readonly betragCent: number
  /**
   * Ob der Schlüssel überhaupt ein Gewicht hergibt. Ist die Summe der Gewichte
   * null — etwa weil zu einer Verteilung nach Personenzahl noch keine Person
   * erfasst ist —, bleibt der Betrag unverteilt und steht sichtbar da, statt
   * stillschweigend in einer Aufstellung zu fehlen.
   */
  readonly verteilbar: boolean
}

export type Verteilungsposten = Gesamtposten & {
  /** Je Einheit ein Anteil, in der Reihenfolge der Einheiten. */
  readonly anteile: readonly Verteilungsanteil[]
}

export type Verteilungsuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Die Einheiten in stabiler Reihenfolge: sie ordnen jeden Posten. */
  readonly einheiten: readonly Einheit[]
  /** Die erfassten Personenzahlen der Periode; eine fehlende Einheit steht auf null. */
  readonly personenzahlen: readonly Personenzahl[]
  /** Jede Kostenart als ein Posten — auch die, auf die nichts gebucht ist. */
  readonly posten: readonly Verteilungsposten[]
  readonly summeCent: number
}

export type VorschussEingabe = {
  /**
   * Der Tag des Zahlungseingangs als `JJJJ-MM-TT`. Er allein entscheidet, in
   * welche Wirtschaftsperiode der Vorschuss zählt — die Jahresabrechnung ist
   * eine Ist-Rechnung nach Zufluss und Abfluss. Er muss deshalb in eine
   * angelegte Periode fallen.
   */
  readonly datum: string
  /**
   * Ganzzahlig in Cent und nicht negativ: anders als eine Buchung kennt ein
   * Vorschuss nur eine Richtung — er fließt der Gemeinschaft zu.
   */
  readonly betragCent: number
  /**
   * Gezahlt wird vom Eigentümer und nicht von der Einheit: wem mehrere
   * Einheiten gehören, überweist einen Betrag.
   */
  readonly eigentuemerId: number
}

export type Vorschuss = VorschussEingabe & {
  readonly id: number
}

/** Was ein Eigentümer in der gezeigten Periode gezahlt hat. */
export type Vorschusszeile = {
  readonly eigentuemer: Eigentuemer
  /** Die einzelnen Zahlungen, nach Datum und darin nach Erfassung geordnet. */
  readonly vorschuesse: readonly Vorschuss[]
  readonly summeCent: number
}

export type Vorschussuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /**
   * Jeder Eigentümer eine Zeile — auch der, von dem nichts eingegangen ist. Wer
   * nichts gezahlt hat, ist die Nachricht und darf nicht aus der Aufstellung
   * verschwinden, nur weil zu ihm keine Zahlung erfasst ist.
   */
  readonly jeEigentuemer: readonly Vorschusszeile[]
  /** Was in der Periode insgesamt eingegangen ist. */
  readonly summeCent: number
}

/** Was an einer Kostenart auf eine Einheit entfällt. */
export type Einzelanteil = {
  readonly kostenart: Kostenart
  readonly betragCent: number
}

/**
 * Was eine Einheit die Periode gekostet hat, was für sie gezahlt wurde und was
 * daraus folgt.
 */
export type Einzelabrechnung = {
  readonly einheit: Einheit
  /** Je Kostenart ein Anteil, in der Reihenfolge der Gesamtaufstellung. */
  readonly anteile: readonly Einzelanteil[]
  /** Die Summe der Anteile — vorzeichenbehaftet, Kosten sind negativ. */
  readonly kostenCent: number
  /**
   * Was der Eigentümer dieser Einheit für sie gezahlt hat.
   *
   * Ein Vorschuss hängt am Eigentümer und nicht an der Einheit — wem mehrere
   * gehören, überweist einen Betrag. Er wird deshalb auf seine Einheiten
   * aufgeteilt, im Verhältnis der Kosten, die auf sie entfallen sind.
   */
  readonly vorschuesseCent: number
  /**
   * Vorschüsse und Kosten zusammengenommen, aus Sicht der Einheit: negativ
   * heißt Nachzahlung, positiv Guthaben.
   */
  readonly abrechnungsspitzeCent: number
}

/** Was die Gemeinschaft am Ende der Periode auf ihren Konten hat. */
export type Vermoegensuebersicht = {
  /**
   * Der Tag, auf den die Stände gerechnet sind — der letzte Tag der Periode.
   * Eine Abrechnung für 2026 zeigt, was am 31.12.2026 da war, und nicht, was
   * heute da ist.
   */
  readonly stichtag: string
  readonly bankkonten: readonly Bankkonto[]
  readonly summeCent: number
}

export type Jahresabrechnung = {
  /** Die abgerechnete Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Je Kostenart ein Posten — auch die, auf die nichts gebucht ist. */
  readonly gesamtaufstellung: readonly Gesamtposten[]
  /** Was in der Periode angefallen ist: die Summe der Gesamtaufstellung. */
  readonly kostenCent: number
  /**
   * Was davon auf die Einheiten verteilt wurde. Weicht es von `kostenCent` ab,
   * blieb mindestens ein Posten unverteilt — und genau diese Abweichung ist die
   * Nachricht, nicht ein Rechenfehler.
   */
  readonly verteiltCent: number
  /** Je Einheit eine Abrechnung, in der Reihenfolge der Einheiten. */
  readonly einzelabrechnungen: readonly Einzelabrechnung[]
  /** Was in der Periode insgesamt an Vorschüssen eingegangen ist. */
  readonly vorschuesseCent: number
  /**
   * Vorschüsse, denen keine Einheit gegenübersteht — gezahlt von jemandem, dem
   * keine gehört. Sie stehen hier, statt aus der Abrechnung zu verschwinden:
   * eingegangenes Geld, das niemandem zuzuordnen ist, ist ein Fehler in den
   * Stammdaten und soll auffallen.
   */
  readonly nichtZugeordneteVorschuesseCent: number
  /** `null`, solange keine Periode angelegt ist — dann gibt es keinen Stichtag. */
  readonly vermoegen: Vermoegensuebersicht | null
}

/**
 * Was eine Buchung auf einem Konto dieses Zwecks im Regelfall ist: was die
 * Gemeinschaft bewirtschaftet, wird verteilt; was aus der Erhaltungsrücklage
 * fließt, ist bereits aufgebracht und ginge sonst ein zweites Mal auf die
 * Eigentümer.
 *
 * Die Regel steht hier und nicht im Modul der Bankkonten, weil auch das
 * Formular sie braucht, um das Häkchen vorzubelegen — und eine zweite Fassung
 * in der Oberfläche wäre genau die Abweichung, die niemandem auffiele.
 */
export function vorbelegungUmlagerelevanz(zweck: Bankkontozweck): boolean {
  return zweck === 'bewirtschaftung'
}

type Feldart = 'text' | 'ganzzahl' | 'ganzzahlAbNull' | 'datum' | 'jaNein'

/**
 * Prüft nur die Form, nicht den Inhalt: welche Angaben fachlich zwingend sind,
 * entscheidet die verwaltende Person beim Ausfüllen — ein leeres Textfeld ist
 * erlaubt, ein fehlendes Feld ist ein Fehler des Aufrufers.
 */
export function pruefeForm(
  was: string,
  felder: ReadonlyArray<readonly [string, unknown, Feldart]>,
): void {
  const maengel = felder
    .filter(([, wert, art]) => !istForm(wert, art))
    .map(([feld]) => feld)

  if (maengel.length > 0) {
    throw new Eingabefehler(`${was}: unbrauchbare Angaben in ${maengel.join(', ')}`)
  }
}

/**
 * Prüft eine Angabe, die auch fehlen darf: Fehlen ist eine Aussage — „nimm die
 * Vorbelegung" oder „lass den gespeicherten Wert stehen" —, aber alles andere
 * als ja oder nein ist es nicht. Ohne diese Prüfung würde ein `"nein"` aus
 * einer fremden Quelle stillschweigend zu einem Ja.
 */
export function pruefeJaNeinFallsAngegeben(
  was: string,
  feld: string,
  wert: boolean | undefined,
): void {
  if (wert === undefined) return
  pruefeForm(was, [[feld, wert, 'jaNein']])
}

function istForm(wert: unknown, art: Feldart): boolean {
  if (art === 'text') return typeof wert === 'string'
  if (art === 'jaNein') return typeof wert === 'boolean'
  if (art === 'datum') return istDatum(wert)
  if (art === 'ganzzahl') return typeof wert === 'number' && Number.isInteger(wert)
  return typeof wert === 'number' && Number.isInteger(wert) && wert >= 0
}

/**
 * Ein Tag in der Form `JJJJ-MM-TT`, der es auch gibt. Der Umweg über den
 * zurückgerechneten Text weist den 30. Februar ab, den `Date` sonst
 * stillschweigend zum 2. März machte.
 */
function istDatum(wert: unknown): boolean {
  if (typeof wert !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(wert)) return false
  const tag = new Date(`${wert}T00:00:00Z`)
  return !Number.isNaN(tag.getTime()) && tag.toISOString().startsWith(wert)
}
