/**
 * Die Begriffe rund um Kostenarten und den Betriebskostenkatalog, aus dem ihre
 * Vorbelegung stammt. Teil der Aufteilung von `begriffe.ts` nach Themen;
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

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
