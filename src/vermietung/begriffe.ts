/**
 * Die Begriffe des Kontexts Vermietung als Typen — die Sprache, in der Seam B
 * spricht. Sie stehen hier und nicht in `anwendung.ts`, damit die Module des
 * Kontexts sie benutzen können, ohne von der Schnittstelle abzuhängen, die sie
 * selbst bilden.
 *
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

import type {
  Einheit,
  Gemeinschaftsverteilungsgrundlage,
  Schluesseltyp,
  Verbrauchsangabe,
} from '../gemeinschaft/leseschnittstelle.ts'

export type {
  Einheit,
  Gemeinschaftsverteilungsgrundlage,
  Schluesseltyp,
  Verbrauchsangabe,
} from '../gemeinschaft/leseschnittstelle.ts'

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
 * Die Vorauszahlungen sind **monatliche** Beträge — das ist die Angabe, die im
 * Mietvertrag steht. Personenzahl und Kaltmiete bleiben als optionale
 * Bestandsangaben erhalten, werden von der vereinfachten Oberfläche aber nicht
 * mehr erfasst.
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
   * Eine ältere Mietvertragsangabe, optional als Vorschlag für die Gemeinschaft.
   * Ausgelassen bleibt der Bestandswert beim Ändern erhalten; neue Mietverhältnisse
   * bleiben ohne einen Vorschlag.
   */
  readonly personenzahl?: number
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
   * Gegenstand dieses Kontexts. Ältere Aufrufer dürfen sie weiter mitsenden;
   * ausgelassen bleibt der vorhandene Wert beim Ändern bestehen.
   */
  readonly kaltmieteMonatlichCent?: number
}

export type Mietverhaeltnis = Omit<
  MietverhaeltnisEingabe,
  'kaltmieteMonatlichCent' | 'personenzahl'
> & {
  readonly id: number
  /** Eine gespeicherte Personenzahl, oder `null`, wenn keine erfasst ist. */
  readonly personenzahl: number | null
  /** Der gespeicherte Altwert, auch wenn ihn die vereinfachte Eingabe nicht mehr enthält. */
  readonly kaltmieteMonatlichCent: number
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
 * Woran ein Heizkostenbetrag hängt — die eine Nutzung, für die der Ablesedienst
 * ihn ausgewiesen hat.
 *
 * Entweder ein Mietverhältnis oder die Einheit selbst, nie beides: solange
 * jemand mietet, ist er der Nutzer; für die Tage ohne Mieter ist es der
 * Eigentümer, und der ist in diesem Kontext niemand außer seiner Einheit.
 */
/** Die Nutzung einer Einheit, der ein Betrag oder Verbrauch zufallen kann. */
export type Nutzungsziel =
  | { readonly art: 'mietverhaeltnis'; readonly mietverhaeltnisId: number }
  | { readonly art: 'einheit'; readonly einheitId: number }

/** Der bisherige Name bleibt für öffentliche Heizkostenaufrufer erhalten. */
export type Heizkostenziel = Nutzungsziel

/** Ein aus einer externen Abrechnung übernommener Betrag für genau eine Nutzung. */
export type ExternerBetragJeNutzungEingabe = {
  readonly ziel: Nutzungsziel
  /** Betrag wie auf der externen Abrechnung: Kosten positiv, Gutschriften negativ. */
  readonly betragCent: number | null
}

/** Die fertige externe Aufteilung einer allgemeinen Kostenposition auf eine Einheit. */
export type ExterneBetragsaufteilungEingabe = {
  readonly jahr: number
  readonly kostenartId: number
  readonly einheitId: number
  readonly quelle: string
  readonly betraege: readonly ExternerBetragJeNutzungEingabe[]
}

export type ExterneHeizkostenUebernahmeEingabe = {
  readonly jahr: number
  readonly kostenartId: number
  readonly einheitId: number
  readonly quelle: string
}

export type ExterneBetragsstatus =
  | 'nicht-erfasst'
  | 'vollstaendig'
  | 'quelle-fehlt'
  | 'betraege-fehlen'
  | 'summe-weicht-ab'
  | 'nutzung-widerspruechlich'
  | 'summe-zu-gross'

/** Eine bekannte Nutzung mit dem unverändert übernommenen externen Betrag. */
export type ExternerBetragJeNutzung = Abrechnungsnutzung & {
  readonly betragCent: number | null
}

/** Eine Kostenposition, für die externe Eurobeträge je Nutzung übernommen werden können. */
export type ExterneBetragsposition = {
  readonly jahr: number
  readonly einheit: Einheit
  readonly kostenartId: number
  readonly bezeichnung: string
  readonly schluessel: Schluesseltyp
  /** Der eingefrorene Betrag der Gemeinschaft, mit deren Vorzeichen. */
  readonly einheitsbetragCent: number
  readonly quelle: string | null
  readonly status: ExterneBetragsstatus
  readonly summeCent: number | null
  readonly nutzungen: readonly ExternerBetragJeNutzung[]
  readonly widerspruechlicheBetraege: readonly {
    readonly ziel: Nutzungsziel
    readonly betragCent: number | null
    readonly zugeordnetZuEinheitId: number
  }[]
  readonly alteHeizkostenUebernommen: boolean
}

export type VerwaisteExterneBetragsposition = {
  readonly jahr: number
  readonly kostenartId: number
  readonly einheitId: number
  readonly quelle: string
  readonly betraege: readonly ExternerBetragJeNutzungEingabe[]
}

/** Externe Eurobeträge je allgemeiner Kostenposition und Einheit. */
export type ExterneBetragsuebersicht = {
  readonly jahr: number | null
  readonly jahre: readonly number[]
  readonly fassung: number | null
  readonly positionen: readonly ExterneBetragsposition[]
  readonly verwaiste: readonly VerwaisteExterneBetragsposition[]
}

/**
 * Ein Heizkostenbetrag, wie er erfasst wird: für eine Wirtschaftsperiode und
 * eine Nutzung darin.
 *
 * Das Jahr gehört dazu und folgt nicht aus dem Ziel: ein Mietverhältnis läuft
 * über den Jahreswechsel, die Heizkostenabrechnung tut es nie.
 */
export type HeizkostenbetragEingabe = {
  readonly jahr: number
  readonly ziel: Heizkostenziel
  /**
   * Der Betrag, ganzzahlig in Cent. Er wird übernommen und nicht nachgerechnet
   * — woher er stammt, ist dem System gleichgültig.
   *
   * Mit Vorzeichen: ein negativer Betrag ist eine **Gutschrift** des
   * Ablesedienstes und eine vollwertige Angabe — er zählt nicht zu den offenen
   * Heizkosten und sperrt die Ausgabe des Dokuments nicht.
   */
  readonly betragCent: number
}

/**
 * Ein Zeitraum einer Periode, für den ein Heizkostenbetrag erfasst werden kann
 * — und der Betrag, falls er schon erfasst ist.
 *
 * Die Aufstellung nennt die Zeiträume und nicht die Beträge: die verwaltende
 * Person überträgt ein Dokument des Ablesedienstes, und was sie dabei sucht,
 * ist die Zeile, in die der nächste Betrag gehört.
 */
export type Heizkostenzeitraum = {
  readonly ziel: Heizkostenziel
  /** Der Mieter des Zeitraums — `null` für die Tage ohne Mietverhältnis. */
  readonly mieter: Mieter | null
  /** Der erste Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly von: string
  /** Der letzte Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly bis: string
  /**
   * Die Tage, die dieser Nutzung zufallen.
   *
   * Für ein Mietverhältnis die Tage seines Nutzungszeitraums. Für die Einheit
   * die Tage ohne Mieter — liegen sie in mehreren Lücken, ist das ihre Summe
   * und damit weniger als der Abstand von `von` bis `bis`: der Eigentümer ist
   * über das Jahr ein Nutzer, und der Ablesedienst weist ihm einen Betrag aus
   * und nicht einen je Lücke.
   */
  readonly tage: number
  /**
   * Ob der Zeitraum unterbrochen ist: die Tage ohne Mietverhältnis liegen in
   * mehr als einer Lücke, `von` bis `bis` überspannt also auch Tage, die ihm
   * nicht gehören. Trotzdem bleibt es eine Nutzung mit einem Betrag. Die
   * Vermietung hat die Lücken gezählt und sagt es; wer sie anzeigt, rechnet es
   * nicht aus Spanne und Tageszahl zurück.
   */
  readonly unterbrochen: boolean
  /** Der erfasste Betrag in Cent, oder `null`, solange keiner erfasst ist. */
  readonly betragCent: number | null
}

/** Ein Nutzungszeitraum der Vermietung, ohne an Heizkosten gebunden zu sein. */
export type Abrechnungsnutzung = Omit<Heizkostenzeitraum, 'betragCent'>

/** Die Heizkostenbeträge einer Einheit in einer Periode. */
export type Einheitsheizkosten = {
  readonly einheit: Einheit
  /** Die Zeiträume der Periode, nach ihrem ersten Tag geordnet. */
  readonly zeitraeume: readonly Heizkostenzeitraum[]
  /** Was für diese Einheit erfasst ist. Noch nicht Erfasstes zählt als nichts. */
  readonly summeCent: number
}

/**
 * Ein Nutzungszeitraum mit der Personenzahl, die für ihn gilt — die Grundlage,
 * auf der die verwaltende Person entscheidet, wenn die Vermietung nichts
 * vorschlagen kann.
 */
export type Personenzeitraum = {
  /** Der erste Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly von: string
  /** Der letzte Tag als `JJJJ-MM-TT`, einschließlich. */
  readonly bis: string
  readonly tage: number
  /** `null`, wenn für dieses ältere Mietverhältnis keine Personenzahl erfasst ist. */
  readonly personenzahl: number | null
}

/**
 * Was die Mietverhältnisse einer Einheit für eine Wirtschaftsperiode an
 * Personenzahl nahelegen.
 *
 * `anzahl` ist nur bei genau einem Mietverhältnis mit erfasster Zahl gesetzt.
 * Bei mehreren oder bei einer fehlenden Zahl steht dort `null`; die Zeiträume
 * nennen ihre Zahlen oder die fehlende Angabe. Welche Zahl fürs Jahr gilt, ist
 * eine Entscheidung der verwaltenden Person und keine Rechnung (ADR-0012). Bei
 * keinem Mietverhältnis ist die Antwort leer und kein Fehler — die
 * selbstgenutzte Einheit wird weiterhin von Hand erfasst.
 *
 * Er trägt keine Zahlen der Gemeinschaft und schreibt nichts dorthin.
 */
export type Personenzahlvorschlag = {
  readonly einheitId: number
  readonly anzahl: number | null
  /** Die Zeiträume der Periode mit ihren Personenzahlen, nach ihrem ersten Tag. */
  readonly zeitraeume: readonly Personenzeitraum[]
}

/**
 * Ein erfasster Betrag, dessen Zeitraum es in der Periode nicht mehr gibt.
 *
 * Er entsteht, wenn ein Mietverhältnis nachträglich aus dem Jahr wandert oder
 * ein neues die letzte Lücke einer Einheit schließt. Wie eine Überschneidung
 * wird er angezeigt und nicht stillschweigend verworfen: es ist Geld, das
 * jemand erfasst hat, und es aus der Aufstellung verschwinden zu lassen wäre
 * genau der Fehler, den niemand mehr fände.
 */
export type VerwaisterHeizkostenbetrag = {
  readonly ziel: Heizkostenziel
  readonly betragCent: number
}

/**
 * Die Heizkostenbeträge einer Wirtschaftsperiode, je Einheit.
 *
 * Wie die Mietverhältnisaufstellung: ohne Jahresangabe die jüngste Periode,
 * ohne jede Periode eine leere Auskunft.
 */
export type Heizkostenuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst. */
  readonly jahre: readonly number[]
  /** Jede Einheit eine Zeile, in stabiler Reihenfolge — auch die unvermietete. */
  readonly jeEinheit: readonly Einheitsheizkosten[]
  /**
   * Was in der Periode insgesamt erfasst ist — die Zahl, die sich mit der
   * Gesamtsumme des Ablesedienstes vergleichen lässt. Das ist der eine Griff,
   * mit dem ein Übertragungsfehler auffällt.
   */
  readonly summeCent: number
  /**
   * Wie viele Zeiträume noch keinen Betrag tragen.
   *
   * Sie steht neben der Summe, weil die Summe sie sonst verschwiege: ein
   * fehlender Betrag und ein Betrag von null ergeben dieselbe Summe, und wer
   * sie mit dem Dokument des Ablesedienstes vergleicht, soll den Unterschied
   * sehen.
   */
  readonly offeneZeitraeume: number
  /**
   * Beträge, deren Zeitraum es in dieser Periode nicht mehr gibt. Sie gehen in
   * keine Summe ein — sie sind das, was zu berichtigen ist.
   */
  readonly verwaisteBetraege: readonly VerwaisterHeizkostenbetrag[]
}

/** Eine direkt verbrauchte Menge für eine Nutzung, wie sie erfasst wird. */
export type VerbrauchsmengeJeNutzungEingabe = {
  readonly ziel: Nutzungsziel
  /** Leer oder `null` lässt die Menge offen; `0` ist eine erfasste Menge. */
  readonly menge: string | null
}

/** Alle Nutzungsverbräuche einer Kostenart auf einer Einheit. */
export type VerbrauchsmengenEingabe = {
  readonly jahr: number
  readonly kostenartId: number
  readonly einheitId: number
  readonly mengen: readonly VerbrauchsmengeJeNutzungEingabe[]
}

export type Verbrauchsaufteilungsstatus =
  | 'vollstaendig'
  | 'mengen-fehlen'
  | 'summe-weicht-ab'
  | 'nutzung-widerspruechlich'
  | 'summe-zu-gross'
  | 'ohne-verteilbare-menge'

/** Eine bekannte Nutzung samt Verbrauchsmenge und ihrem Kostenanteil. */
export type VerbrauchsmengeJeNutzung = Abrechnungsnutzung & {
  readonly menge: string | null
  readonly herkunft: 'erfasst' | 'jahresmenge' | 'fehlt' | 'nicht-erforderlich'
  /** `null`, solange die Verbrauchsaufteilung dieser Kostenart unvollständig ist. */
  readonly betragCent: number | null
}

/** Eine gespeicherte Menge, deren Ziel oder Einheitszuordnung nicht mehr passt. */
export type WiderspruechlicheVerbrauchsmenge = {
  readonly ziel: Nutzungsziel
  readonly menge: string | null
  readonly zugeordnetZuEinheitId: number
}

/** Der Maßstab und die Prüfung für eine Verbrauchskostenart auf einer Einheit. */
export type VerbrauchspositionAufteilung = {
  readonly kostenartId: number
  readonly bezeichnung: string
  readonly einheitsbetragCent: number
  readonly masseinheit: string
  readonly dezimalstellen: number
  /** Die im Abschluss eingefrorene Jahresmenge dieser Einheit. */
  readonly einheitsmenge: string | null
  readonly gesamtmenge: string | null
  /** Die Summe aller erfassten Nutzungsmengen, falls sie sicher darstellbar ist. */
  readonly summeNutzungsmengen: string | null
  readonly status: Verbrauchsaufteilungsstatus
  readonly nutzungen: readonly VerbrauchsmengeJeNutzung[]
  /** Mengen, deren gespeichertes Ziel nicht zu den aktuellen Nutzungen passt. */
  readonly widerspruechlicheMengen: readonly WiderspruechlicheVerbrauchsmenge[]
}

/** Die Verbrauchspositionen einer Einheit in einer Wirtschaftsperiode. */
export type Einheitsverbrauchsaufteilung = {
  readonly einheit: Einheit
  readonly nutzungen: readonly Abrechnungsnutzung[]
  readonly positionen: readonly VerbrauchspositionAufteilung[]
}

/** Was die Vermietung aus einer abgeschlossenen Gemeinschaftsfassung weiterverteilt. */
export type Verbrauchsaufteilungsuebersicht = {
  /** Das gewählte Jahr, auch wenn seine Gemeinschaftsfassung noch offen ist. */
  readonly jahr: number | null
  /** Nur die Jahre, für die ein unveränderlicher Einheitsbetrag vorliegt. */
  readonly jahre: readonly number[]
  readonly fassung: number | null
  readonly abgeschlossen: boolean
  readonly jeEinheit: readonly Einheitsverbrauchsaufteilung[]
}

/**
 * Worauf ein Mieter vorauszahlt. Getrennt geführt, weil ein Mieter das eine
 * gezahlt haben kann und das andere nicht — und weil die Abrechnung beides
 * getrennt ausweist.
 */
export type Vorauszahlungsart = 'betriebskosten' | 'heizkosten'

/**
 * Die in einer Wirtschaftsperiode tatsächlich geleistete Vorauszahlung eines
 * Mietverhältnisses, als Jahressumme je Art.
 *
 * Eine Angabe von außen wie der **Heizkostenbetrag**: das System nimmt sie
 * entgegen und rechnet sie nicht nach. Kein erfasster Wert ist etwas anderes
 * als null — das eine heißt „es gilt die vereinbarte", das andere „es kam
 * nichts an".
 *
 * Kein Zahlungsjournal: erfasst wird eine Jahressumme und keine einzelne
 * Zahlung, und aus einem Fehlbetrag folgt hier keine Forderung.
 */
export type GeleisteteVorauszahlungEingabe = {
  readonly jahr: number
  readonly mietverhaeltnisId: number
  readonly art: Vorauszahlungsart
  /** Ganzzahlig in Cent und nicht negativ. Null ist eine Angabe. */
  readonly betragCent: number
}

/**
 * Ein erfasster Wert, so wie er im Bestand steht: das Ziel und der Betrag.
 *
 * Das Ziel ist ein Paar und keine einzelne Kennung — dieselbe Miete kann für
 * die Betriebskosten einen Wert tragen und für die Heizkosten keinen.
 */
export type ErfassteVorauszahlung = {
  readonly mietverhaeltnisId: number
  readonly art: Vorauszahlungsart
  readonly betragCent: number
}

/**
 * Ein erfasster Wert, dessen Mietverhältnis es in der Periode nicht mehr gibt.
 *
 * Er entsteht, wenn ein Mietverhältnis nachträglich aus dem Jahr wandert. Wie
 * der verwaiste Heizkostenbetrag wird er angezeigt und nicht stillschweigend
 * verworfen: er geht in keine Abrechnung ein, und genau das ist an ihm
 * gefährlich.
 *
 * Derselbe Aufbau wie ein lebender Wert und trotzdem ein eigener Name: er sagt,
 * in welchem Zustand der Wert angetroffen wurde, und dieser Zustand ist die
 * ganze Nachricht.
 */
export type VerwaisteVorauszahlung = ErfassteVorauszahlung

/**
 * Die Vorauszahlung, die eine Abrechnung ausweist — und woher ihre Zahl kommt.
 *
 * Das Blatt muss sagen, welche der beiden Gestalten es zeigt: die
 * **vereinbarte** folgt aus dem Monatsbetrag und dem Zeitraum und sagt, was
 * geschuldet war; die **geleistete** ist erfasst und sagt, was ankam. Ohne
 * diese Unterscheidung behauptete die Abrechnung eine Tatsache, die sie nicht
 * kennt.
 */
export type Vorauszahlungsangabe =
  | {
      readonly herkunft: 'vereinbart'
      readonly betragCent: number
      /** Der Monatsbetrag aus dem Mietvertrag, aus dem der Betrag folgt. */
      readonly monatlichCent: number
      /**
       * Die Zahl der Monate — aber nur, wenn der Nutzungszeitraum aus ganzen
       * Monaten besteht. Sonst `null`: dann ist der Betrag tagesanteilig
       * gerechnet, und „11,4 × 145,00 €" wäre eine Rechnung, die niemand so
       * angestellt hat.
       */
      readonly monate: number | null
    }
  | { readonly herkunft: 'geleistet'; readonly betragCent: number }

/**
 * Eine Zeile der Betriebskostenabrechnung: eine umlagefähige Kostenart, was von
 * ihr auf die Einheit entfiel und was davon dem Mieter zufällt.
 *
 * Beide Beträge stehen nebeneinander, weil erst das die Zeile nachvollziehbar
 * macht: der Mieteranteil folgt aus dem Einheitsbetrag und nicht aus dem, was
 * die Gemeinschaft insgesamt aufgewandt hat (ADR-0002). Wer nachrechnen will,
 * findet den Einheitsbetrag in der Einzelabrechnung derselben Fassung wieder.
 */
export type Abrechnungsposition = {
  /** Wie die Kostenart heißt — die Kennung bleibt in der Gemeinschaft. */
  readonly bezeichnung: string
  /**
   * Wonach die Gemeinschaft diese Kostenart auf die Einheiten verteilt hat —
   * der eine Teil des Maßstabs, der sich je Position unterscheidet.
   *
   * Die Vermietung verteilt danach nichts; sie benennt ihn. Zusammen mit den
   * Tagen des Nutzungszeitraums sagt er, wie aus dem Aufwand der Gemeinschaft
   * der Anteil dieses Mieters wurde: erst nach dem Schlüssel auf die Wohnung,
   * dann nach der Zeit auf ihn.
   */
  readonly schluessel: Schluesseltyp
  /**
   * Hausgrundlage und Schlüsselwerte der abgeschlossenen Gemeinschaftsfassung.
   * In älteren Ausgabeständen fehlen sie, weil die Werte damals nicht mit
   * gespeichert wurden.
   */
  readonly verteilungsgrundlage?: Gemeinschaftsverteilungsgrundlage
  /**
   * Was in der Periode auf die Einheit entfiel, vorzeichenbehaftet wie in der
   * Jahresabrechnung: Kosten sind negativ.
   */
  readonly einheitsbetragCent: number
  /** Was davon auf den Nutzungszeitraum dieses Mietverhältnisses entfällt. */
  readonly betragCent: number | null
  /** Die im Abschluss eingefrorene Einheitsmenge samt Gesamtverbrauch. */
  readonly verbrauch?: Verbrauchsangabe
  /** Die Menge dieser konkreten Nutzung, soweit sie vollständig zugeordnet ist. */
  readonly verbrauchsNutzung?: {
    readonly menge: string
    readonly masseinheit: string
    readonly jahresmenge: string
    readonly summeNutzungsmengen: string | null
    readonly gesamtmenge: string | null
  }
  /** Warum diese Verbrauchsposition noch keinen verlässlichen Mieteranteil hat. */
  readonly verbrauchsstatus?: Verbrauchsaufteilungsstatus
  /** Quelle und Originalbetrag, wenn fertige Eurobeträge der externen Abrechnung gelten. */
  readonly externeBetragsquelle?: string
  readonly externerBetragCent?: number
  /** Warum eine noch nicht passende externe Aufteilung keinen Anteil ergibt. */
  readonly externeBetragsstatus?: ExterneBetragsstatus
}

/**
 * Was ein Mieter für eine Wirtschaftsperiode schuldet oder zurückbekommt.
 *
 * Sie entsteht erst nach dem Abschluss der Periode und trägt deshalb deren
 * Fassungsnummer: was ein Mieter in der Hand hält, beruht auf einem
 * festgeschriebenen Stand und nicht auf vorläufigen Zahlen.
 */
export type Betriebskostenabrechnung = {
  /** Die abgerechnete Periode. */
  readonly jahr: number
  /** Die Fassung der Jahresabrechnung, aus der die Einheitsbeträge stammen. */
  readonly fassung: number
  /** Die Einheit samt ihrem Eigentümer — dem Vermieter, dessen Abrechnung dies ist. */
  readonly einheit: Einheit
  /**
   * Das Mietverhältnis samt seinem Nutzungszeitraum: der Teil der Periode, für
   * den abgerechnet wird, und der Mieter, an den die Abrechnung geht.
   */
  readonly mietverhaeltnis: Periodenmietverhaeltnis
  /**
   * Die Tage der Periode insgesamt — der Nenner des Zeitmaßstabs nicht
   * verbrauchsabhängiger Positionen.
   *
   * Sie stehen dabei, weil erst sie eine tagesanteilige Zeile nachvollziehbar
   * machen: „181 von 365 Tagen" ist die Auskunft, die ein Mieter braucht, und
   * die Tage seines Nutzungszeitraums allein sagen sie nicht. Es sind die Tage
   * **aller** Nutzungen der Einheit, einschließlich der Tage ohne
   * Mietverhältnis, die dem Eigentümer zufallen. Verbrauchspositionen führen
   * stattdessen die Menge dieser Nutzung und die Jahresgrundlage der Einheit.
   */
  readonly periodentage: number
  /**
   * Je umlagefähiger Kostenart eine Zeile — auch die mit dem Betrag null.
   * Unvollständige Verbrauchsmengen lassen ihren Betrag offen und halten das
   * Dokument zurück. Nicht umlagefähige Kostenarten fehlen ganz: sie gehen
   * den Mieter nichts an, und eine Zeile mit null Euro läse sich, als hätte
   * man sie ihm vorgehalten.
   */
  readonly positionen: readonly Abrechnungsposition[]
  /** Klärungsbedarf aus alten, noch nicht eindeutig einer Kostenposition zugeordneten Angaben. */
  readonly klaerungsbedarf: readonly string[]
  /** Die Summe der Positionen, ohne die Heizkosten. */
  readonly betriebskostenCent: number
  /** Ein alter separater Heizkostenbetrag, sofern er noch keinem allgemeinen Kostenweg zugeordnet wurde. */
  readonly heizkostenCent: number | null
  /** Ob hier noch ein alter, eigenständiger Heizkostenbetrag ausgewiesen wird. */
  readonly alteHeizkostenAusgewiesen: boolean
  /** Betriebs- und Heizkosten zusammen; ein fehlender Heizkostenbetrag zählt als nichts. */
  readonly kostenCent: number
  /**
   * Was der Mieter im Nutzungszeitraum auf die Betriebskosten vorausgezahlt hat
   * — die erfasste Zahl, wenn eine erfasst ist, sonst die aus dem Monatsbetrag
   * abgeleitete. Die Angabe sagt, welche von beiden es ist.
   */
  readonly betriebskostenvorauszahlung: Vorauszahlungsangabe
  /** Dasselbe für die Heizkosten — getrennt geführt, weil die Abrechnung beides trennt. */
  readonly heizkostenvorauszahlung: Vorauszahlungsangabe
  /** Beide Vorauszahlungen zusammen. */
  readonly vorauszahlungenCent: number
  /**
   * Vorauszahlungen und Kosten zusammengenommen, aus Sicht des Mieters: negativ
   * heißt Nachzahlung, positiv Guthaben — dasselbe Vorzeichen wie beim
   * Zahlungssaldo der Jahresabrechnung.
   */
  readonly saldoCent: number
}

/** Die unveränderlichen Zahlen eines ausgegebenen Mieterabrechnungsstands. */
export type BetriebskostenAusgabestand = {
  readonly jahr: number
  readonly mietverhaeltnisId: number
  readonly nummer: number
  readonly fassung: number
  readonly erstelltAm: string
  readonly mieterName: string
  readonly einheitBezeichnung: string
  readonly zeitraumVon: string
  readonly zeitraumBis: string
}

/**
 * Die Betriebskostenabrechnungen einer Wirtschaftsperiode, je Mietverhältnis.
 *
 * Anders als jede andere Aufstellung dieses Kontexts kennt sie nur
 * **abgeschlossene** Perioden: eine offene hat keine Zahlen, aus denen sich
 * abrechnen ließe. Ohne Jahresangabe deshalb die jüngste abgeschlossene, und
 * `jahre` zählt auch nur diese auf — eine offene zur Auswahl zu stellen hieße,
 * eine Auswahl anzubieten, die als Fehler endet.
 */
export type Betriebskostenuebersicht = {
  /** Die gezeigte Periode, oder `null`, solange keine abgeschlossen ist. */
  readonly jahr: number | null
  /** Alle abgeschlossenen Perioden, jüngste zuerst. */
  readonly jahre: readonly number[]
  /** Die Fassung, aus der die Zahlen stammen, oder `null` ohne gezeigte Periode. */
  readonly fassung: number | null
  /**
   * Je Mietverhältnis der Periode eine Abrechnung, nach Einheit und darin nach
   * Beginn geordnet. Leer, solange keine Einheit vermietet war.
   */
  readonly abrechnungen: readonly Betriebskostenabrechnung[]
  /** Unvollständige alte, separat erfasste Heizkostenangaben. */
  readonly offeneHeizkosten: number
  /** Abrechnungen, in denen mindestens eine Verbrauchsmenge noch ungeklärt ist. */
  readonly offeneVerbrauchsabrechnungen: number
  /** Abrechnungen mit unvollständiger externer Zuordnung oder ungeklärten Altangaben. */
  readonly offeneExterneBetragsabrechnungen: number
  /** Bereits erzeugte, reproduzierbare PDF-Ausgabestände je Mietverhältnis. */
  readonly ausgabestaende: readonly BetriebskostenAusgabestand[]
  /** Überschneidende Nutzungszeiträume in der gezeigten Periode sperren endgültige Dokumente. */
  readonly ueberschneidungen: readonly Ueberschneidung[]
  /**
   * Erfasste Werte, deren Mietverhältnis es in der Periode nicht mehr gibt.
   *
   * Sie stehen hier wie die verwaisten Heizkostenbeträge in ihrer Aufstellung:
   * sie gehen in keine Abrechnung ein, und aus der Anzeige zu verschwinden wäre
   * genau der Fehler, den niemand mehr fände.
   */
  readonly verwaisteVorauszahlungen: readonly VerwaisteVorauszahlung[]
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
