/**
 * Die Begriffe des Kontexts Gemeinschaft als Typen — die Sprache, in der Seam A
 * spricht. Sie stehen hier und nicht in `anwendung.ts`, damit die Module des
 * Kontexts sie benutzen können, ohne von der Schnittstelle abzuhängen, die sie
 * selbst bilden.
 *
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

/**
 * Die Formprüfung gehört keinem Kontext und steht deshalb daneben
 * (`src/eingaben/pruefung.ts`). Sie wird hier weitergereicht, damit die Module
 * dieses Kontexts wie bisher eine Anlaufstelle für ihre Sprache haben.
 */
export {
  Eingabefehler,
  istGueltigeIbanGrundform,
  pruefeForm,
  pruefeJaNeinFallsAngegeben,
} from '../eingaben/pruefung.ts'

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

/**
 * Was auf einem erzeugten Dokument steht, ohne aus der Abrechnung zu folgen:
 * die Zeile über dem Blatt, die Zeile darunter und der Text des Anschreibens.
 *
 * Stammdaten und nicht Teil einer Fassung (ADR-0005). Sie werden beim Druck
 * aktuell gelesen — ein Nachdruck kann deshalb anders aussehen als das
 * Original in den Händen der Eigentümer, während die Zahlen dieselben bleiben.
 *
 * Alle drei sind freier Text und dürfen leer sein: was auf dem eigenen Briefbogen
 * stehen soll, entscheidet die verwaltende Person und nicht das Programm.
 */
export type Dokumentangaben = {
  /** Über dem Dokument, neben der Gemeinschaft — etwa wer es verwaltet. */
  readonly kopfzeile: string
  /** Unter dem Dokument, auf jeder Seite — etwa eine Rückfrageadresse. */
  readonly fusszeile: string
  /**
   * Der Text des Anschreibens, mit dem die Einzelabrechnung beim Eigentümer
   * ankommt. Je Dokumentart ein eigener Text: die Betriebskostenabrechnung
   * spricht einen Mieter an und sagt etwas anderes.
   */
  readonly anschreibenJahresabrechnung: string
  /**
   * Der Text des Anschreibens zum Wirtschaftsplan. Er kündigt an, was im
   * kommenden Jahr zu zahlen ist, und sagt damit etwas anderes als die
   * Abrechnung über ein vergangenes.
   */
  readonly anschreibenWirtschaftsplan: string
  /**
   * Der Text des Anschreibens zur Betriebskostenabrechnung. Er ist der einzige,
   * der einen **Mieter** anspricht: das Dokument geht nicht an einen
   * Eigentümer, und was diesem über das Vermögen seiner Gemeinschaft zu sagen
   * ist, geht jenen nichts an.
   */
  readonly anschreibenBetriebskostenabrechnung: string
}

export type GemeinschaftStammdaten = {
  readonly name: string
  readonly anschrift: Anschrift
  readonly bankverbindung: Bankverbindung
  readonly dokument: Dokumentangaben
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
  /**
   * Der erste Eigentümer der Einheit — der, dem sie gehörte, bevor irgendein
   * Wechsel erfasst wurde.
   *
   * Beim Ändern korrigiert diese Angabe deshalb den Anfang der Eigentümerfolge
   * und ist kein Verkauf: dafür gibt es den Eigentümerwechsel mit Stichtag. Eine
   * hier eingetragene Änderung wirkte sonst rückwärts bis in die erste
   * Abrechnung der Einheit.
   */
  readonly eigentuemerId: number
}

export type Einheit = Omit<EinheitEingabe, 'eigentuemerId'> & {
  readonly id: number
  /**
   * Wem die Einheit gehört — zu dem Zeitpunkt, für den die Auskunft gilt. Wer
   * eine Abrechnung liest, liest damit den Eigentümer, an den sie geht, und
   * nicht den von heute.
   */
  readonly eigentuemer: Eigentuemer
}

/** Ein Eigentümerwechsel, wie er erfasst wird: ab diesem Tag gehört sie ihm. */
export type EigentuemerwechselEingabe = {
  readonly einheitId: number
  readonly eigentuemerId: number
  /**
   * Der Stichtag als `JJJJ-MM-TT`, einschließlich: ab diesem Tag ist der neue
   * Eigentümer Adressat von Wirtschaftsplan und Jahresabrechnung.
   */
  readonly ab: string
}

/**
 * Ein Abschnitt der Eigentümerfolge einer Einheit.
 *
 * Sie wird datiert geführt und nicht als Feld an der Einheit: eine
 * abgeschlossene Abrechnung bleibt an den gerichtet, dem die Einheit damals
 * gehörte, auch wenn sie Jahre später nachgedruckt wird.
 */
export type Eigentumszuordnung = {
  readonly einheitId: number
  /**
   * Der Stichtag, ab dem sie gilt — oder `null` für die erste Zuordnung einer
   * Einheit. Wann sie ihrem ersten Eigentümer zugefallen ist, weiß die
   * Verwaltung nicht; ein erfundener Tag behauptete es. Sie gilt deshalb
   * rückwärts unbegrenzt, und jede Abfrage findet einen Eigentümer.
   */
  readonly ab: string | null
  readonly eigentuemer: Eigentuemer
}

export type Einheitenuebersicht = {
  /**
   * Der Tag, für den die Eigentümer gelten — die Zuordnung ist datiert, und
   * ohne ihn wäre nicht gesagt, welchen Stand die Liste zeigt.
   */
  readonly stichtag: string
  /** In stabiler Reihenfolge — der, in der die Einheiten angelegt wurden. */
  readonly einheiten: readonly Einheit[]
  /**
   * Die vollständige Eigentümerfolge aller Einheiten, je Einheit nach Stichtag
   * geordnet und die erste Zuordnung zuerst. Sie steht neben den Einheiten und
   * nicht in ihnen: eine Einheit trägt den Eigentümer eines Zeitpunkts, und
   * dieser eine ist es, der in jede Abrechnung eingeht.
   */
  readonly zuordnungen: readonly Eigentumszuordnung[]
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
 * Eine Verschiebung zwischen zwei eigenen Bankkonten — ein Vorgang und nicht
 * zwei Buchungen. Ab- und Zufluss sind dieselbe Bewegung; getrennt erfasst
 * könnten sie getrennt falsch werden, und das Vermögen der Gemeinschaft sähe
 * größer oder kleiner aus, als es ist.
 *
 * Sie trägt weder Kostenart noch Umlage-Merkmal: bei einer Umbuchung entsteht
 * kein Aufwand, das Geld liegt danach nur woanders. Damit kann sie gar nicht
 * erst in die Verteilung auf die Einheiten geraten — die Zusicherung steht im
 * Modell und hängt nicht an einer Bedingung in einer Abfrage.
 *
 * Was die Zuführung zur Erhaltungsrücklage davon unberührt trotzdem zu einem
 * Posten der Abrechnung macht, steht bei `zufuehrungErhaltungsruecklage`.
 */
export type UmbuchungEingabe = {
  /** Der Tag der Verschiebung als `JJJJ-MM-TT`. */
  readonly datum: string
  /**
   * Ganzzahlig in Cent und größer als null. Die Richtung sagen die beiden
   * Konten; ein Vorzeichen wäre eine zweite Art, dasselbe zu sagen, und zwei
   * Arten widersprechen sich irgendwann.
   */
  readonly betragCent: number
  readonly vonBankkontoId: number
  readonly nachBankkontoId: number
  /** Wofür — in den Worten der verwaltenden Person. */
  readonly text: string
}

export type Umbuchung = {
  readonly id: number
  readonly datum: string
  readonly betragCent: number
  readonly von: Bankkonto
  readonly nach: Bankkonto
  readonly text: string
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
   * Die Umbuchungen des Filters, nach Datum und darin nach Erfassung geordnet.
   * Sie stehen neben den Buchungen und nicht unter ihnen: wer die Konten
   * durchsieht, will jede Bewegung sehen, aber eine Umbuchung ist keine
   * Buchung — sie hat keine Kostenart und geht in keine Verteilung ein.
   */
  readonly umbuchungen: readonly Umbuchung[]
  /**
   * Summe der aufgeführten Buchungen in Cent. Was der Filter zeigt, zählt er
   * auch — sonst müsste die Anzeige nachrechnen, um zu sagen, was auf eine
   * Kostenart entfallen ist.
   *
   * Ohne die Umbuchungen: sie verschieben Geld, statt es zu bringen oder zu
   * kosten, und mitgezählt machten sie diese Summe zu einer Zahl, die nichts
   * mehr bedeutet.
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
 * Was in einer Aufstellung eine Zeile trägt.
 *
 * Fast immer ist das eine Kostenart. Die Zuführung zur Erhaltungsrücklage ist
 * die Ausnahme: sie ist keine Ausgabe der Gemeinschaft, sondern eine
 * Verschiebung ihres eigenen Geldes — und trotzdem ein Posten, den die
 * Eigentümer tragen. Sie hat deshalb keine Kostenart, sondern nur einen Namen.
 */
export type Posten = {
  /** Die Kostenart, oder `null` bei der Zuführung zur Erhaltungsrücklage. */
  readonly kostenart: Kostenart | null
  /** Wie der Posten in der Aufstellung heißt. */
  readonly bezeichnung: string
}

/**
 * Wie die Zuführung zur Erhaltungsrücklage in jeder Aufstellung heißt.
 *
 * Sie ist der eine Posten ohne Kostenart. Die Umbuchung, aus der sie entsteht,
 * geht wie jede andere nicht in die Verteilung ein — verteilt wird nicht die
 * Bewegung, sondern was sie den Eigentümern abverlangt: die Rücklage aufzufüllen
 * ist das Geld, das sie in diesem Jahr für künftige Erhaltung aufbringen. Ohne
 * diesen Posten stünde die Zuführung nirgends, und die Entnahme später
 * erschiene als Kosten, die niemand je bezahlt hat.
 *
 * Verteilt wird sie nach Miteigentumsanteil und nicht nach einem wählbaren
 * Schlüssel: sie hängt an keiner Kostenart, und der Umlageschlüssel wird je
 * Kostenart und Periode festgelegt.
 */
export const zufuehrungErhaltungsruecklage = 'Zuführung zur Erhaltungsrücklage'

/**
 * Ein Posten in der Aufstellung einer Periode: was auf ihn entfällt und wonach
 * es verteilt wird — ohne die Aufschlüsselung auf die Einheiten.
 *
 * Die Gesamtaufstellung der Jahresabrechnung besteht aus diesen Posten; wer
 * zusätzlich wissen will, was auf jede Einheit entfällt, liest einen
 * `Verteilungsposten`.
 */
export type Gesamtposten = Posten & {
  readonly schluessel: Schluesseltyp
  /**
   * Was verteilt wird: bei einer Kostenart die Summe der umlagerelevanten
   * Buchungen des Jahres auf sie, bei der Zuführung zur Erhaltungsrücklage das,
   * was die Periode netto in die Rücklage gebracht hat. Vorzeichenbehaftet wie
   * die Buchungen selbst — Kosten sind negativ.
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
  /**
   * Jede Kostenart als ein Posten — auch die, auf die nichts gebucht ist —,
   * und danach die Zuführung zur Erhaltungsrücklage, sobald ein Rücklagenkonto
   * geführt wird.
   */
  readonly posten: readonly Verteilungsposten[]
  readonly summeCent: number
  /** Was davon auf die Einheiten verteilt wurde; weicht es von `summeCent` ab, bleibt ein Posten unverteilt. */
  readonly verteiltCent: number
  /**
   * Ob die Periode abgeschlossen ist. Ihre Gewichte — Umlageschlüssel,
   * Personenzahlen, feste Anteile — sind dann mit der Fassung eingefroren.
   */
  readonly abgeschlossen: boolean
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
   * Ganzzahlig in Cent, mit Vorzeichen: positiv fließt der Gemeinschaft zu.
   * Ein negativer Betrag ist eine **Erstattung** — die Rückzahlung eines
   * Guthabens an den Eigentümer, derselbe Vorgang in der Gegenrichtung.
   */
  readonly betragCent: number
  /**
   * Gezahlt wird vom Eigentümer und nicht von der Einheit: wem mehrere
   * Einheiten gehören, überweist einen Betrag.
   */
  readonly eigentuemerId: number
  /**
   * Das Bankkonto, auf dem die Zahlung einging — Pflichtangabe. Der Vorschuss
   * ist eine Geldbewegung und zählt auf dessen Stand (ADR-0011); ohne Konto
   * wäre er wieder eine Behauptung neben dem Vermögen statt in ihm.
   *
   * Eine Kostenart und ein Umlage-Merkmal trägt er trotzdem nicht: er ist kein
   * Aufwand und kann deshalb nie in die Kostenverteilung geraten.
   */
  readonly bankkontoId: number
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
  /**
   * Die Bankkonten, auf denen ein Vorschuss eingehen kann — mitsamt ihrem
   * heutigen Stand, weil die Auskunft sie ohnehin liest. Sie stehen hier, damit
   * die Oberfläche die Pflichtangabe zur Auswahl stellen kann, ohne eine zweite
   * Auskunft dafür zu holen.
   */
  readonly bankkonten: readonly Bankkonto[]
  /** Was in der Periode insgesamt eingegangen ist. */
  readonly summeCent: number
}

/**
 * Was für eine Kostenart in einer Wirtschaftsperiode geplant ist.
 *
 * Ohne Vorzeichen, anders als der Betrag einer Buchung: der Plan sagt nicht,
 * wohin Geld fließt, sondern was die Eigentümer aufzubringen haben. Der
 * Vorschuss, der daraus folgt, trägt damit dieselbe Richtung wie der erfasste
 * Zahlungseingang — und beide nebeneinanderzulegen ist der Zweck des Plans.
 */
export type GeplanteKosten = {
  readonly kostenartId: number
  /** Ganzzahlig in Cent und nicht negativ. */
  readonly betragCent: number
}

/** Was eine Einheit nach dem Wirtschaftsplan in der Periode aufzubringen hat. */
export type Planvorschuss = {
  readonly einheit: Einheit
  /** Die Summe ihrer Anteile an allen geplanten Kosten. */
  readonly vorschussCent: number
}

/**
 * Der Plan gegen die Wirklichkeit, je Eigentümer.
 *
 * Es entsteht dabei keine Sollstellung als Buchung (ADR-0001): der Rückstand
 * ist nichts Erfasstes, sondern die Differenz zwischen dem geplanten Vorschuss
 * und dem, was tatsächlich eingegangen ist.
 */
export type Rueckstandszeile = {
  readonly eigentuemer: Eigentuemer
  /**
   * Ob ihm zum Ende der gezeigten Periode überhaupt eine Einheit gehört —
   * unabhängig davon, was sein geplanter Vorschuss beträgt. Ein geplanter
   * Vorschuss von 0 Cent kann auch heißen, dass der Wirtschaftsplan der
   * Periode noch nicht befüllt wurde.
   */
  readonly hatEinheit: boolean
  /** Was seine Einheiten nach dem Plan zusammen aufzubringen haben. */
  readonly geplantCent: number
  /**
   * Was er in der Periode tatsächlich gezahlt hat — nur die Zuflüsse. Eine
   * **Erstattung** bleibt außen vor: wer sein Guthaben zurückbekommt und danach
   * voll zahlt, hat nichts versäumt. Die Vorschussübersicht und die
   * Abrechnungsspitze zählen dagegen beide Richtungen.
   */
  readonly gezahltCent: number
  /**
   * Gezahlt minus geplant: negativ ist ein Rückstand, positiv eine
   * Vorauszahlung. Nicht umgekehrt, damit die Zahl dasselbe Vorzeichen trägt
   * wie die Abrechnungsspitze — dort heißt negativ ebenfalls „schuldet noch".
   */
  readonly differenzCent: number
}

/**
 * Die Vorausschau auf eine Wirtschaftsperiode: die geplanten Kosten, die daraus
 * folgenden Vorschüsse je Einheit und was davon bisher eingegangen ist.
 *
 * Alles in einer Auskunft, weil die Fragen, um derentwillen sie gelesen wird —
 * „was ist zu planen?" und „wer ist im Rückstand?" —, dieselben Zahlen
 * benutzen: der Rückstand ist ohne den geplanten Vorschuss keine Aussage, und
 * der geplante Vorschuss folgt aus den geplanten Kosten.
 *
 * Ohne Jahresangabe die jüngste Periode; ohne jede Periode eine leere Auskunft,
 * die die Oberfläche anzeigen kann, statt eine Fehlermeldung zu brauchen.
 */
export type Wirtschaftsplan = {
  /** Die geplante Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /** Die Einheiten in stabiler Reihenfolge: sie ordnen jeden Posten. */
  readonly einheiten: readonly Einheit[]
  /**
   * Jede Kostenart als ein Posten — auch die, für die nichts geplant ist —,
   * mit dem Umlageschlüssel derselben Periode und den Anteilen je Einheit.
   *
   * Die Zuführung zur Erhaltungsrücklage steht nicht darunter: sie folgt aus
   * den Umbuchungen eines abgelaufenen Jahres und ist nichts, was sich je
   * Kostenart planen ließe.
   */
  readonly posten: readonly Verteilungsposten[]
  /** Die Summe der geplanten Kosten. */
  readonly kostenCent: number
  /**
   * Was davon auf die Einheiten verteilt werden konnte. Weicht es von
   * `kostenCent` ab, blieb mindestens ein Posten ohne Gewicht — und genau diese
   * Abweichung ist die Nachricht.
   */
  readonly verteiltCent: number
  /** Je Einheit ein Vorschuss, in der Reihenfolge der Einheiten. */
  readonly jeEinheit: readonly Planvorschuss[]
  /**
   * Je Eigentümer der Plan gegen den Zahlungseingang — auch für den ohne
   * Einheit: eingegangenes Geld, dem kein Plan gegenübersteht, ist ein Fehler
   * in den Stammdaten und soll auffallen.
   */
  readonly jeEigentuemer: readonly Rueckstandszeile[]
  /**
   * Ob die Periode abgeschlossen ist. Dann ist der Plan nur noch lesbar — wie
   * alles andere, was diese Periode betrifft.
   */
  readonly abgeschlossen: boolean
}

/** Was an einem Posten der Gesamtaufstellung auf eine Einheit entfällt. */
export type Einzelanteil = Posten & {
  readonly betragCent: number
}

/**
 * Eine Geldbewegung, die zum Betrag eines Postens beigetragen hat — bei einer
 * Kostenart eine **Buchung**, bei der Zuführung zur Erhaltungsrücklage eine
 * **Umbuchung**. Der gemeinsame Oberbegriff steht im Namen, weil die beiden
 * eben nicht dasselbe sind: eine Umbuchung ist keine Buchung.
 *
 * Flach und nicht als `Buchung`: eine Buchung trägt ihr Bankkonto mitsamt
 * dessen heutigem Stand, und ein in eine Fassung eingefrorener Kontostand wäre
 * eine Zahl, die alt wird, ohne dass es ihr jemand ansieht. Aufgeschrieben wird
 * deshalb, was die Frage beantwortet, um derentwillen der Nachweis gelesen
 * wird: wann, wofür, von welchem Konto und wie viel.
 */
export type Nachweisbewegung = {
  readonly datum: string
  /**
   * Ganzzahlig in Cent und mit dem Vorzeichen, mit dem die Zeile in den Posten
   * eingeht — Kosten sind negativ. Bei der Zuführung ist das nicht das
   * Vorzeichen der Umbuchung, die keines hat: was in die Rücklage geht, ist für
   * die Eigentümer ein Aufwand, was zurückgeholt wird, mindert ihn.
   */
  readonly betragCent: number
  /** Wofür — in den Worten der verwaltenden Person. */
  readonly text: string
  /**
   * Das Bankkonto in Worten und nicht als Kennung: der Nachweis wird gelesen
   * und nicht weiterverfolgt. Bei der Zuführung ist es das Rücklagenkonto — von
   * welchem Konto das Geld kam, sagt der Text, und die Richtung das Vorzeichen.
   */
  readonly bankkonto: string
}

/**
 * Woraus ein Betrag der Gesamtaufstellung entstanden ist und wonach er verteilt
 * wurde.
 *
 * Er wird mit der Fassung eingefroren und nicht bei jeder Rückfrage neu
 * gesammelt (ADR-0009): eine wieder geöffnete und erneut abgeschlossene Periode
 * hat andere Buchungen, und eine ältere Fassung, die mit ihnen erklärt würde,
 * erklärte nicht ihre eigenen Zahlen.
 */
export type Postennachweis = {
  /**
   * Die Bewegungen, die den Betrag ergeben, nach Datum geordnet. Ihre Summe ist
   * der Betrag des Postens — nicht als Verabredung, sondern weil beide aus
   * derselben Auswahl stammen (`nachweise.ts`).
   *
   * Nur, was in den Betrag eingegangen ist: eine nicht umlagerelevante Buchung
   * hat zu ihm nichts beigetragen und stünde hier als Zahl, die nicht aufgeht.
   * Sichtbar wird sie in der Vermögensübersicht.
   */
  readonly bewegungen: readonly Nachweisbewegung[]
  /**
   * Je Einheit ihr Gewicht im Umlageschlüssel dieses Postens, in der
   * Reihenfolge der Einheiten. Der Schlüssel sagt, wonach verteilt wurde; erst
   * die Gewichte sagen, warum auf diese Einheit dieser Anteil entfiel.
   */
  readonly gewichte: readonly Einheitsgewicht[]
}

/**
 * Ein Posten der Gesamtaufstellung samt dem Weg zu dem, woraus er entstanden
 * ist.
 *
 * `nachweis` ist `null` bei einer Fassung, die abgeschlossen wurde, bevor die
 * Nachweise mitgeschrieben wurden. Sie bleibt lesbar, und ihre Zahlen sind
 * unberührt — nur der Weg zu ihren Buchungen fehlt. Ihn aus dem heutigen
 * Bestand nachzureichen hieße, eine alte Fassung mit fremden Zahlen zu
 * erklären.
 */
export type Abrechnungsposten = Gesamtposten & {
  readonly nachweis: Postennachweis | null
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
  /**
   * Der Stand der Erhaltungsrücklage: die Summe der Konten, die diesem Zweck
   * dienen. Gesondert ausgewiesen, weil er zweckgebunden ist — und trotzdem
   * Teil von `summeCent`, weil er Vermögen der Gemeinschaft ist. Beides
   * zugleich zu sagen ist der Zweck dieses Feldes; als eigene Summe daneben
   * läse sich die Rücklage als etwas, das der Gemeinschaft nicht gehört.
   *
   * `null`, solange keine Rücklage geführt wird — dann gibt es sie nicht, und
   * eine Null stünde für einen leeren Topf, den es gar nicht gibt.
   */
  readonly erhaltungsruecklageCent: number | null
  /** Das Vermögen der Gemeinschaft insgesamt — die Erhaltungsrücklage eingeschlossen. */
  readonly summeCent: number
}

/**
 * Was eine Fassung überholt hat: das begründete Öffnen der Periode.
 *
 * Der Kommentar ist Pflicht. Er ist der einzige Grund, aus dem diese Angabe
 * überhaupt geführt wird — dass eine Periode einmal offen war, sagt für sich
 * genommen niemandem, warum.
 */
export type Oeffnung = {
  /** Wann geöffnet wurde, als Zeitpunkt nach ISO 8601. */
  readonly am: string
  readonly kommentar: string
}

/** Eine Fassung in der Historie ihrer Periode. */
export type Fassungseintrag = {
  readonly nummer: number
  /** Wann abgeschlossen wurde, als Zeitpunkt nach ISO 8601. */
  readonly abgeschlossenAm: string
  /**
   * Wodurch diese Fassung überholt wurde, oder `null`, solange sie gilt. Höchstens
   * eine Fassung je Periode steht auf `null` — es ist immer die jüngste.
   */
  readonly geoeffnet: Oeffnung | null
}

export type Jahresabrechnung = {
  /** Die abgerechnete Periode, oder `null`, solange keine angelegt ist. */
  readonly jahr: number | null
  /** Alle Perioden, jüngste zuerst — die Auswahl gehört in dieselbe Auskunft. */
  readonly jahre: readonly number[]
  /**
   * Je Kostenart ein Posten — auch die, auf die nichts gebucht ist —, jeder mit
   * dem Nachweis, aus dem sein Betrag folgt.
   */
  readonly gesamtaufstellung: readonly Abrechnungsposten[]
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
  /**
   * Die Fassung, aus der diese Zahlen stammen, oder `null`, wenn sie soeben
   * gerechnet wurden. Wer sie liest, weiß damit, ob er einen festgeschriebenen
   * Stand vor sich hat oder einen vorläufigen — und welchen der Empfänger eines
   * Dokuments in der Hand hält.
   */
  readonly fassung: number | null
  /**
   * Ob die Periode abgeschlossen ist. Nicht dasselbe wie ein gesetztes
   * `fassung`: eine wieder geöffnete Periode hat Fassungen, ist aber offen, und
   * eine ältere Fassung lässt sich auch dann abrufen.
   */
  readonly abgeschlossen: boolean
  /** Die Fassungen der Periode, jüngste zuerst, samt Kommentar zu jedem Öffnen. */
  readonly fassungen: readonly Fassungseintrag[]
}

/**
 * Was einer Einheit in einer abgeschlossenen Periode an einer Kostenart
 * zugefallen ist.
 *
 * Die Kostenart steht vollständig dabei, weil ihre **Umlagefähigkeit** die
 * Auskunft ist, um derentwillen der Anteil gelesen wird: die Vermietung
 * entscheidet daran, was sie an einen Mieter weiterreicht. Sie kommt aus der
 * Fassung und damit aus dem Stand, der beim Abschluss galt — eine später
 * umgestellte Umlagefähigkeit ändert eine bereits herausgegebene
 * Betriebskostenabrechnung nicht.
 */
export type Einheitskostenanteil = {
  readonly kostenart: Kostenart
  /**
   * Wonach die Gemeinschaft diese Kostenart auf die Einheiten verteilt hat.
   *
   * Er reist mit, weil die Betriebskostenabrechnung ihn ausweisen muss: er ist
   * der Maßstab, nach dem der Einheitsbetrag zustande kam, und ohne ihn stünde
   * dort eine Zahl ohne Herkunft. Aus der Fassung und damit in dem Stand, der
   * beim Abschluss galt — wie die Umlagefähigkeit daneben.
   */
  readonly schluessel: Schluesseltyp
  /**
   * Der Anteil dieser Einheit, vorzeichenbehaftet wie in der Einzelabrechnung:
   * Kosten sind negativ. Dieselbe Zahl, die dort steht — und nicht eine zweite
   * Rechnung, die von ihr abweichen könnte.
   */
  readonly betragCent: number
}

/** Was einer Einheit über alle Kostenarten hinweg zugefallen ist. */
export type Einheitskostenanteile = {
  readonly einheitId: number
  /**
   * Je Kostenart ein Anteil, in der Reihenfolge der Gesamtaufstellung. Die
   * Zuführung zur Erhaltungsrücklage steht nicht darunter: sie hat keine
   * Kostenart und damit keine Umlagefähigkeit — sie ist Vermögensbildung der
   * Gemeinschaft und geht keinen Mieter etwas an.
   */
  readonly anteile: readonly Einheitskostenanteil[]
}

/**
 * Die Kostenanteile aller Einheiten einer abgeschlossenen Periode — das, was
 * über die Grenze zur Vermietung fließt (ADR-0002).
 */
export type Kostenanteile = {
  readonly jahr: number
  /**
   * Die Fassung, aus der die Zahlen stammen. Sie reist mit, weil jedes daraus
   * erzeugte Dokument sie sichtbar trägt: wer eine Betriebskostenabrechnung in
   * der Hand hält, soll erkennen, auf welchem Stand der Jahresabrechnung sie
   * beruht.
   */
  readonly fassung: number
  /** Je Einheit eine Zeile, in der Reihenfolge der Fassung. */
  readonly jeEinheit: readonly Einheitskostenanteile[]
}

/**
 * Was eine Fassung einfriert: die Zahlen der Jahresabrechnung.
 *
 * Nicht mit eingefroren wird, was keine Zahl der Abrechnung ist — die Liste der
 * angelegten Perioden wächst mit jedem neuen Jahr, und welche Fassung gerade
 * gelesen wird, ist eine Aussage über den Abruf und nicht über die Periode. Das
 * Layout bleibt ohnehin außen vor (ADR-0005).
 */
export type Abrechnungszahlen = Omit<
  Jahresabrechnung,
  'jahre' | 'fassung' | 'abgeschlossen' | 'fassungen'
>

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

/**
 * Der Eintrag, auf den ein Datensatz verweist.
 *
 * Kein `Eingabefehler`: die Fremdschlüssel der Datenbank schließen diesen Fall
 * aus. Trifft er trotzdem ein, ist der Bestand beschädigt, und das soll laut
 * abbrechen, statt als leere Zelle in einer Aufstellung zu enden.
 */
export function verwiesen<T>(eintraege: ReadonlyMap<number, T>, id: number, was: string): T {
  const eintrag = eintraege.get(id)
  if (eintrag === undefined) {
    throw new Error(`${was} ${id} fehlt, obwohl ein Datensatz darauf verweist`)
  }
  return eintrag
}

