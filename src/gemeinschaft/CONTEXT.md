# Gemeinschaft

Führt das Geld der Wohnungseigentümergemeinschaft, ordnet jede Ausgabe einer Kostenart zu, verteilt sie auf die Einheiten und rechnet gegenüber den Eigentümern ab. Kennt keine Mieter.

## Sprache

### Beteiligte

**Gemeinschaft**:
Die Wohnungseigentümergemeinschaft als solche — Trägerin des gemeinschaftlichen Vermögens und Adressatin der Kosten. Im System existiert genau eine.
_Vermeiden_: WEG (nur in Fließtext), Objekt, Haus, Mandant

**Einheit**:
Eine abgeschlossene Wohnung im Sondereigentum genau eines Eigentümers. Kleinste Bezugsgröße jeder Verteilung.
_Vermeiden_: Wohnung, Objekt, Immobilie, Apartment

**Anschrift**:
Die postalische Adresse eines Beteiligten — der Gemeinschaft oder eines Eigentümers. Erscheint als Absender oder Empfänger auf jedem erzeugten Dokument.
_Vermeiden_: Adresse (mehrdeutig — meint sonst die Lage des Hauses), Kontaktdaten

**Bankverbindung**:
Die Angaben, unter denen die Gemeinschaft Geld empfängt: Kreditinstitut, IBAN und BIC. Ein Stammdatum der Gemeinschaft und Teil des Briefkopfs — nicht zu verwechseln mit dem **Bankkonto**, auf dem Buchungen liegen.
_Vermeiden_: Konto, Bankdaten, Zahlungsdaten

**Miteigentumsanteil**:
Der Anteil einer Einheit am gemeinschaftlichen Eigentum. Für neue Verteilungen kein stiller Standard, sondern ein bewusst wählbarer Maßstab; alte Bestandsperioden behalten ihre übernommene MEA-Vorbelegung. Ganzzahlig, gemessen am **Gesamtwert der Miteigentumsanteile** — einem Stammdatum der Gemeinschaft, üblicherweise 1000. Weicht die Summe der Einheiten davon ab, weist das System das aus, ohne die Eingabe zu verhindern.
_Vermeiden_: MEA (nur als Spaltenkopf), Quote, Anteil

**Wohnfläche**:
Die Fläche einer Einheit, geführt als Umlageschlüssel neben dem Miteigentumsanteil. Ganzzahlig in Quadratdezimetern gespeichert (72,45 m² sind 7245) — aus demselben Grund, aus dem Geldbeträge in Cent geführt werden: als Gewicht einer Verteilung darf sie nicht runden.
_Vermeiden_: Fläche, Quadratmeterzahl, Größe

**Eigentümer**:
Eine Person, der eine Einheit gehört. Adressat von Wirtschaftsplan und Jahresabrechnung.
_Vermeiden_: Kunde, Mitglied, Partei

**Eigentumszuordnung**:
Wem eine Einheit ab wann gehört. Datiert geführt und nicht als Angabe an der Einheit: verkauft ein Eigentümer, tritt ab dem Stichtag der nächste an seine Stelle, ohne dass der vorige verschwindet — nur so bleibt eine Auskunft über ein vergangenes Jahr eine Auskunft über dieses Jahr. Eine Zuordnung gilt ab ihrem Stichtag einschließlich und bis zur nächsten; ein Enddatum wird nicht geführt, es wäre eine doppelte Angabe desselben Sachverhalts. Die erste Zuordnung einer Einheit trägt keinen Stichtag: wann sie ihrem ersten Eigentümer zugefallen ist, weiß die Verwaltung nicht, und ein erfundener Tag behauptete es. Sie gilt deshalb rückwärts unbegrenzt, und jede Abfrage findet einen Eigentümer.
_Vermeiden_: Eigentumsverhältnis, Besitz, Eigentumsrecht

**Eigentümerwechsel**:
Der erfasste Übergang einer Einheit auf einen neuen Eigentümer, mit Stichtag. Ab ihm ist der neue Eigentümer Adressat von Wirtschaftsplan und Jahresabrechnung. Welcher Eigentümer eine Abrechnung bekommt, entscheidet der **letzte Tag der Wirtschaftsperiode** — wer im Juni verkauft hat, bekommt die Abrechnung des Jahres nicht mehr.

Ein Wechsel gilt nicht nur in seinem Jahr, sondern in jedem folgenden. Abrechnungen dieser Jahre werden anhand des Eigentümers am letzten Periodentag neu berechnet.
_Vermeiden_: Verkauf (das ist der Vorgang draußen), Übertragung, Umschreibung, Eigentümerwechsel-Datum

**Verwaltende Person**:
Der Eigentümer, der die Verwaltungsarbeit faktisch übernimmt. Kein bestelltes Organ — die Gemeinschaft ist verwalterlos. Einziger Nutzer des Systems.
_Vermeiden_: Verwalter (das ist das bestellte Organ nach § 26 WEG und existiert hier nicht), Admin, Hausmeister

### Geld

**Bankkonto**:
Ein tatsächliches Konto der Gemeinschaft, auf dem Geld zu- und abfließt. Trägt einen Zweck, etwa Bewirtschaftung oder Erhaltungsrücklage.
_Vermeiden_: Konto (mehrdeutig — meint sonst die Kostenart), Kasse, Topf

**Anfangsbestand**:
Der beim Anlegen eines Bankkontos zum Beginn des ausgewählten Wirtschaftsjahrs erfasste Bestand. In Folgejahren wird der Anfangsbestand aus dem berechneten Vorjahresendbestand übernommen. Ein fehlender Bestand ist etwas anderes als null Euro.
_Vermeiden_: Kontostand (mehrdeutig — kann auch die berechnete Summe der Geldbewegungen meinen)

**Berechneter Endbestand**:
Anfangsbestand zuzüglich der Jahresbewegungen des Bankkontos. Ohne erfassten Anfangsbestand gibt es keinen berechneten Endbestand; ein bestätigter Nullbestand ist gültig. Bei **Buchungen** bestimmt der Zahlungstag das Bewegungsjahr, sofern er bekannt ist; fehlt er, zählt ersatzweise das Zuordnungsjahr. **Umbuchungen** zählen nach ihrem Bewegungsdatum gegenläufig auf Herkunfts- und Zielkonto, **Vorschüsse** nach ihrer eigenen Jahreszuordnung.
_Vermeiden_: Kontostand (mehrdeutig), Endbestand (ohne Quelle oder Berechnungsart)

**Buchung**:
Eine Einnahme oder Ausgabe mit Zuordnungsjahr, Betrag, Kostenart und Bankkonto. Ein bekannter Zahlungstag und eine freie Beschreibung sind optional. Das Zuordnungsjahr bestimmt, in welche Jahresabrechnung die Buchung eingeht; der Zahlungstag ändert diese Zuordnung nicht. Für den **berechneten Endbestand** bestimmt der Zahlungstag dagegen das Jahr der Kontobewegung; ohne Zahlungstag wird das Zuordnungsjahr verwendet, ohne einen Tag zu erfinden. Die Buchung trägt außerdem das Merkmal, ob der Betrag in die Verteilung eingeht; der Zweck des Bankkontos belegt es vor, die verwaltende Person kann es überschreiben.
_Vermeiden_: Transaktion, Posten, Beleg

**Umbuchung**:
Eine Verschiebung zwischen zwei Bankkonten der Gemeinschaft — ein Vorgang, der einen Ab- und einen Zufluss erzeugt. Trägt weder Kostenart noch Umlagerelevanz: es entsteht kein Aufwand, das Geld liegt danach nur woanders. Geht deshalb nie in die Kostenverteilung ein. Die Zuführung zur Erhaltungsrücklage ist die häufigste — und wird als eigener Posten trotzdem verteilt (siehe **Zuführung zur Erhaltungsrücklage**).
_Vermeiden_: Übertrag, interne Buchung, Transfer

**Umlagerelevanz**:
Das Merkmal einer **Buchung**, ob sie in die Verteilung auf die Einheiten eingeht. Nicht zu verwechseln mit der **Umlagefähigkeit**, die an der Kostenart hängt und über die Weitergabe an Mieter entscheidet: die Umlagerelevanz sagt, ob die Gemeinschaft diesen Betrag überhaupt verteilt. Der Zweck des Bankkontos belegt sie beim Erfassen vor; gespeichert wird sie an der Buchung und ist dort frei überschreibbar. Ein späterer Wechsel des Kontozwecks ändert erfasste Buchungen nicht.
_Vermeiden_: umlagefähig (das ist das Merkmal der Kostenart), verteilungsrelevant, Umlagekennzeichen

**Vorschuss**:
Eine tatsächliche Geldbewegung zwischen einem Eigentümer und der Gemeinschaft, abgeleitet aus dem Wirtschaftsplan. Wird je Eigentümer mit Zuordnungsjahr, Betrag und **Bankkonto** erfasst; der bekannte tatsächliche Zahlungstag ist optional und darf in ein anderes Jahr fallen. Eine Änderung der Jahreszuordnung erfindet keinen Zahlungstag. Wo er bekannt ist, zählt er wie die **Umbuchung** zum Stand des Bankkontos — dasselbe Geld wird nicht zweimal eingetippt. Trägt weder Kostenart noch Umlagerelevanz: er ist kein Aufwand und kann deshalb nie in die Kostenverteilung geraten.

Der Regelfall ist die laufende Zahlung an die Gemeinschaft. Die Gegenrichtung ist die **Erstattung** und wird als negativer Betrag erfasst; sie ist derselbe Vorgang mit umgekehrtem Vorzeichen und keine eigene Sache.
_Vermeiden_: Hausgeld, Wohngeld, Beitrag, Miete

**Erstattung**:
Die Rückzahlung eines Guthabens an einen Eigentümer — meist die Abrechnungsspitze einer abgeschlossenen Periode, ausgezahlt in der folgenden. Ein **Vorschuss** mit negativem Betrag: sie mindert den Kontostand und das, was in ihrer Periode von diesem Eigentümer eingegangen ist. Der **Rückstand** zählt sie bewusst nicht mit — wer sein Guthaben zurückbekommt, hat nichts versäumt.
_Vermeiden_: Rückzahlung an sich (mehrdeutig — auch der Mieter bekommt zurück), Gutschrift (das ist die des Ablesedienstes), Auszahlung

**Erhaltungsrücklage**:
Der zweckgebundene Vermögensbestand der Gemeinschaft für künftige Erhaltungsmaßnahmen. Geführt auf einem eigenen Bankkonto, aber Teil der Gesamtdarstellung des Vermögens.
_Vermeiden_: Instandhaltungsrücklage (Begriff vor der Reform 2020), Rückstellung, Sparbuch

**Zuführung zur Erhaltungsrücklage**:
Der tatsächliche Nettobetrag, der in einer Wirtschaftsperiode in die Rücklage geflossen ist: neue Einzahlungen abzüglich Rückübertragungen. Er wird separat als Jahresbetrag erfasst. Solange noch kein Jahresbetrag erfasst ist, bleibt die Ableitung aus Umbuchungen lesbar; nach manueller Erfassung werden diese nicht zusätzlich angesetzt. Der eine Posten der Abrechnung ohne Kostenart — kein Aufwand der Gemeinschaft, aber von den Eigentümern aufzubringen. Sein Umlageschlüssel wird je Periode ausdrücklich gewählt und kann wie bei Kosten nach den verfügbaren Schlüsselarten verteilt werden. Sichtbar, sobald ein Rücklagenkonto geführt wird.
_Vermeiden_: Rücklagenzuführung, Ansparung, Einzahlung

**Rücklagen-Soll**:
Die zu Beginn oder während einer Wirtschaftsperiode geplante Zuführung zur Erhaltungsrücklage. Sie gehört zum Wirtschaftsplan derselben Periode und geht in die geplanten Vorschüsse ein. Eine spätere Abweichung ändert das Soll nicht.
_Vermeiden_: Rücklagen-Ist, tatsächliche Zuführung

**Rücklagen-Ist**:
Die tatsächliche Nettozuführung zur Erhaltungsrücklage derselben Periode. Sie wird aus den Umbuchungen berechnet oder manuell als Jahresbetrag festgelegt und erscheint in der Jahresabrechnung. Ein manueller Jahresbetrag ersetzt die Ableitung aus Umbuchungen (ADR-0021); er ändert das Rücklagen-Soll nicht.
_Vermeiden_: Vorjahreswert, Rücklagen-Soll

**Entnahme aus der Erhaltungsrücklage**:
Eine gewöhnliche **Buchung** auf einem Rücklagenkonto, mit Kostenart und ohne Umlagerelevanz. Sie erscheint in der Gesamtaufstellung mit dem Betrag null, weil die Eigentümer sie über die Zuführungen früherer Jahre bereits bezahlt haben; sichtbar wird sie in der Vermögensübersicht, wo die Rücklage entsprechend sinkt. Kein eigener Begriff im Modell, sondern der Regelfall dessen, was der Kontozweck vorbelegt.
_Vermeiden_: Auflösung, Verbrauch, Abbuchung

### Abrechnung

**Kostenart**:
Die inhaltliche Einordnung einer Ausgabe, etwa Versicherung oder Hausreinigung. Bestimmt den Umlageschlüssel und ob die Kosten auf Mieter umlagefähig sind. Trägt einen im System eindeutigen Namen — zwei gleich benannte Kostenarten wären in keiner Aufstellung auseinanderzuhalten. Löschbar nur, solange keine Buchung auf sie verweist; sonst wird sie umbenannt.
_Vermeiden_: Konto, Kategorie, Kostenstelle, Buchungskonto

**Umlagefähigkeit**:
Das Merkmal einer Kostenart, ob ein vermietender Eigentümer diese Kosten an seinen Mieter weitergeben darf. Es entscheidet allein darüber, was in die Betriebskostenabrechnung eingeht. Gespeichert wird die Entscheidung der verwaltenden Person, nicht die des Gesetzes — der Betriebskostenkatalog belegt sie nur vor.
_Vermeiden_: umlagefähige Kosten (meint sonst die Verteilung auf die Einheiten — das ist der Umlageschlüssel), Mieterumlage, Weiterberechnung

**Betriebskostenkatalog**:
Die Liste der Kostenarten, die das Programm zur Auswahl stellt, mit der Vorbelegung ihrer Umlagefähigkeit und der Fundstelle in der BetrKV, aus der diese folgt. Damit die verwaltende Person den Katalog nicht auswendig kennen muss. Ein Vorschlag, keine Auswahl: eine frei benannte Kostenart bleibt möglich, und die Vorbelegung ist überschreibbar.
_Vermeiden_: Kostenartenstamm, Vorlage, Standardkostenarten

**Umlageschlüssel**:
Die Regel, nach der eine Kostenart oder die Zuführung zur Erhaltungsrücklage auf die Einheiten verteilt wird. Je Posten und Wirtschaftsperiode festgelegt und bei jeder Abrechnung neu angewendet. Eine neue Verteilung braucht eine bewusste Auswahl; ohne sie bleibt sie unvollständig. Alte Kostenbestände ohne eigene Festlegung behalten durch die Migration ihre frühere Miteigentumsanteil-Vorbelegung. Feste Eurobeträge werden je Einheit direkt übernommen; Verbrauchsmengen werden im Verhältnis ihres direkt erfassten Verbrauchs verteilt; feste Anteile bleiben alte proportionale Gewichte.
_Vermeiden_: Verteilerschlüssel, Verteilung, Quote

**Gewicht**:
Die Zahl, mit der eine Einheit an einer proportionalen Verteilung teilnimmt — je nach Umlageschlüssel ihr Miteigentumsanteil, ihre Wohnfläche, eine Eins, ihre Personentage, ihre Verbrauchsmenge oder ein alter fester Anteil. Feste Eurobeträge sind keine Gewichte: sie werden nicht proportional umgerechnet. Ist die Summe aller Gewichte null, wird nicht verteilt; der Betrag bleibt sichtbar unverteilt stehen, statt aus der Aufstellung zu verschwinden.
_Vermeiden_: Faktor, Quote, Anteil (das ist das Ergebnis, nicht der Maßstab)

**Verbrauchsmenge**:
Die direkt erfasste Menge, die eine Einheit in einer Wirtschaftsperiode für eine Kostenart verbraucht hat. Sie ist kein Zählerstand: es werden weder Anfangs- und Endstände noch Geräte erfasst. Eine Verteilung verwendet für alle Einheiten dieselbe frei benannte Maßeinheit und Dezimalgenauigkeit. Eine nicht erfasste Menge ist etwas anderes als ausdrücklich null. Die aktuelle Menge und Maßeinheit gehen in die nächste Berechnung ein.
_Vermeiden_: Zählerstand, Ablesewert, Heizkostenberechnung

**Personenzahl**:
Wie viele Personen eine Einheit bewohnen. Dieses Datum gehört der **Gemeinschaft**: sie braucht es für den gleichnamigen Umlageschlüssel und kennt dabei keine Mieter. Eine Angabe gilt ab ihrem Stichtag einschließlich bis zur nächsten; sie kann über Jahresgrenzen fortgelten. Für die Verteilung wird sie mit den gültigen Tagen des Kalenderjahrs multipliziert und als **Personentage** gewichtet. Eine fehlende Ausgangsangabe bleibt unbekannt und wird nicht rückwärts aus einem späteren Wert ergänzt; ausdrücklich null ist dagegen eine vollständige Angabe. Mietverhältnis und aktivierter Vermietungsbereich sind dafür nicht nötig.

Die Vermietung führt eine eigene, gleichnamige Zahl am Mietverhältnis. Das sind zwei Angaben und nicht eine: diese hier gilt je Einheit ab einem Stichtag, jene wechselt mit dem Mieter. Die Vermietung kann daraus einen **Personenzahlvorschlag** geben; gespeichert wird er erst nach ausdrücklicher Übernahme durch die verwaltende Person, nie von selbst.
_Vermeiden_: Bewohnerzahl, Kopfzahl, Belegung

**Personentage**:
Die Personenzahl einer Einheit multipliziert mit den Tagen, an denen sie innerhalb der Wirtschaftsperiode gilt. Anfangs- und Endtage zählen mit; die Summe aller Abschnitte einer Einheit ist ihr Gewicht im Umlageschlüssel **Personenzahl**. Ein fehlender Abschnitt bleibt unbekannt und wird weder als null noch aus einem späteren Wert ergänzt.
_Vermeiden_: Tagesdurchschnitt, Belegungstage

**Wirtschaftsperiode**:
Der Zeitraum, über den abgerechnet wird — das Kalenderjahr. Die Abrechnung wird laufend neu aus den aktuellen Erfassungen berechnet; eine Wirtschaftsperiode wird nicht abgeschlossen.
_Vermeiden_: Geschäftsjahr, Abrechnungsjahr, Periode

**Zuordnungsjahr**:
Das Jahr, zu dem eine Rechnung fachlich gehört. Es wird ausdrücklich erfasst und darf vom Jahr des bekannten Zahlungstags abweichen. Ein Jahreswert in der Beschreibung ändert es nicht.
_Vermeiden_: Rechnungsdatum (das ist ein Tag, der nicht immer bekannt ist), Zahlungsjahr

**Wirtschaftsplan**:
Die Vorausschau auf die Kosten einer Wirtschaftsperiode und die daraus abgeleiteten Vorschüsse je Einheit. Erfasst werden je Kostenart vorzeichenbehaftete Planbeträge: positive Ausgaben und negative Einnahmen, die den Finanzierungsbedarf mindern. Dazu kommt das Rücklagen-Soll derselben Periode. Für den Planvergleich wird das Soll des Vorjahres übernommen; es ist nicht das Rücklagen-Ist. Planbeträge und Rücklagen-Soll werden nach ihren Schlüsseln auf die Einheiten verteilt. Tatsächliche **Vorschüsse** bleiben getrennte Geldbewegungen und erscheinen nicht im Plan-PDF. Der Plan bleibt für die Periode änderbar; Rückstände und Abrechnungen werden aus den aktuellen Erfassungen neu berechnet.
_Vermeiden_: Budget, Plan, Forecast

**Geplante Kosten**:
Was für eine Kostenart in einer Wirtschaftsperiode vorgesehen ist. Je Kostenart und Periode erfasst, wie der Umlageschlüssel — und aus demselben Grund: der Plan gilt für sein Jahr und für kein anderes. Positive Beträge sind Ausgaben, negative Beträge Einnahmen. Die anteilige Einnahme mindert den Vorschuss, den die Eigentümer aufzubringen haben.
_Vermeiden_: Planbetrag, Ansatz, Budgetposition

**Rückstand**:
Was ein Eigentümer, gemessen am Wirtschaftsplan, noch nicht gezahlt hat: die Differenz zwischen seinem geplanten Vorschuss und dem, was von ihm tatsächlich eingegangen ist. Keine Buchung und keine Sollstellung (ADR-0001) — er wird gerechnet, sooft er gefragt wird, und jederzeit während der laufenden Periode. Verglichen wird der Vorschuss des ganzen Jahres mit allem, was bisher einging; eine zeitanteilige Fälligkeit setzte einen Zahlungsplan voraus, den es hier nicht gibt. Angezeigt, nicht verfolgt: ein Mahnwesen ist ausdrücklich nicht Teil dieses Systems.

Gezählt wird nur, was **zur** Gemeinschaft floss: eine **Erstattung** bleibt außen vor. Wer im März sein Guthaben des Vorjahres zurückbekommt und danach seinen vollen Vorschuss zahlt, hat nichts versäumt und darf hier nicht als säumig erscheinen. Der Zahlungssaldo zählt beide Richtungen; nur diese Anzeige sieht weg, und sie sagt es dazu.
_Vermeiden_: Sollstellung, Forderung, Außenstand, offener Posten

**Jahresabrechnung**:
Die Gegenüberstellung der Kosten, die der Wirtschaftsperiode über ihr **Zuordnungsjahr** angehören, mit den ihr zugeordneten Vorschüssen und deren Verteilung auf die Einheiten. Sie zeigt außerdem das Rücklagen-Ist derselben Periode, unabhängig vom Rücklagen-Soll des Wirtschaftsplans. Ein tatsächlicher Zahlungstag kann in einem anderen Jahr liegen; die Jahresabrechnung behauptet deshalb keinen dazu passenden Bankbestand. Der Kontostand wird aus Anfangsbestand und Bewegungen berechnet. Der Vergleich der Kosten mit den tatsächlich erfassten Zahlungen heißt **Zahlungssaldo**; er ist keine beschlossene Abrechnungsspitze.
_Vermeiden_: Abschluss, Bilanz, Endabrechnung

**Gesamtaufstellung**:
Der Teil der Jahresabrechnung, der die umlagerelevanten Kosten der Periode je Kostenart mit ihrem Umlageschlüssel zeigt, dazu die **Zuführung zur Erhaltungsrücklage** und die Gesamtsumme. Was aus der Erhaltungsrücklage bezahlt wurde, steht mit dem Betrag null darin — es ist bereits aufgebracht und wirkt allein in der Vermögensübersicht.
_Vermeiden_: Kostenaufstellung, Gesamtkosten

**Posten**:
Eine Zeile der Gesamtaufstellung: fast immer eine **Kostenart**, einmal die **Zuführung zur Erhaltungsrücklage**, die keine ist. Jeder Posten hat einen Umlageschlüssel, einen Betrag und je Einheit einen Anteil.
_Vermeiden_: Position, Zeile, Kostenblock

**Nachweis**:
Woraus der Betrag eines **Postens** entstanden ist und wonach er verteilt wurde: die einzelnen Buchungen mit ihrem bekannten Zahlungstag, ihrer optionalen Beschreibung und dem Bankkonto — ohne Beschreibung erscheinen Kostenart und Zuordnungsjahr —, beim Rücklagenposten entweder die historischen Umbuchungen oder der separat erfasste Nettobetrag. Der Nachweis nennt diese Herkunft; bei einem manuellen Jahresbetrag sind historische Umbuchungen nicht zusätzlich angesetzt. Dazu kommt das **Gewicht** je Einheit im Umlageschlüssel dieses Postens. Bei der alten Ableitung entspricht die Summe der aufgeführten Umbuchungen dem Postenbetrag. Was nicht in den Betrag eingegangen ist, steht auch nicht darin.

Er wird mit jeder Abrechnung aus den aktuellen Buchungen und Gewichten gesammelt. So passen die aufgeführten Bewegungen zu den Zahlen, die gerade angezeigt werden.
_Vermeiden_: Beleg (das ist das Papier draußen), Herkunft, Drill-down, Protokoll

**Einzelabrechnung**:
Der Teil der Jahresabrechnung, der einer Einheit gehört: ihre Anteile an jeder Kostenart, die für sie geleisteten Vorschüsse und der daraus folgende Zahlungssaldo. Je Einheit eine — und nicht je Eigentümer, auch wenn ihm mehrere gehören.
_Vermeiden_: Einzelaufstellung, Abrechnung des Eigentümers, Teilabrechnung

**Vermögensübersicht**:
Der Teil der Jahresabrechnung, der die Stände aller Bankkonten der Gemeinschaft zum letzten Tag der Periode zeigt — das Bewirtschaftungskonto wie das der Erhaltungsrücklage. Deren Stand wird zusätzlich gesondert ausgewiesen und ist zugleich Teil des Gesamtvermögens: er ist zweckgebunden, aber er gehört der Gemeinschaft. Ein Stichtagswert, nicht der heutige Stand: eine Abrechnung für ein vergangenes Jahr darf nicht zeigen, was inzwischen geschehen ist.
_Vermeiden_: Vermögensstatus, Kontostände, Bilanz

**Kostenanteile**:
Was in einer Wirtschaftsperiode je Einheit auf jede **Kostenart** entfällt, mit deren **Umlagefähigkeit**, Hausgrundlage und Schlüsselwerten sowie gegebenenfalls der Verbrauchsmenge und Maßeinheit — die Angaben, die die Gemeinschaft der Vermietung für die nachvollziehbare Weiterverteilung gibt (ADR-0002). Der Einheitsbetrag wird in der aktuellen Jahresabrechnung berechnet: dieselbe Zahl steht in der **Einzelabrechnung**, und daran lassen sich Jahresabrechnung und Betriebskostenabrechnung gegeneinander prüfen. Hausgrundlage und Schlüsselwerte erläutern den aktuellen Gemeinschaftsweg; aus ihnen wird kein Mieteranteil neu berechnet. Die **Zuführung zur Erhaltungsrücklage** gehört nicht dazu: sie hat keine Kostenart und damit keine Umlagefähigkeit.
_Vermeiden_: Mieterkosten, umlagefähige Kosten (das ist die Auswahl daraus, und sie trifft die Vermietung), Schnittstellendaten

**Zahlungssaldo**:
Der Unterschied zwischen den Kosten einer Einheit und den tatsächlich erfassten, ihr zugerechneten Zahlungen. Ein positiver Wert bedeutet, dass die Zahlungen die Kosten übersteigen; ein negativer Wert zeigt Kosten, die durch die erfassten Zahlungen nicht gedeckt sind. Er behauptet weder eine beschlossene Forderung noch einen Rückzahlungsbeschluss.
_Vermeiden_: Abrechnungsspitze, Nachzahlung, Guthaben

### Dokumente

**Dokument**:
Ein erzeugtes Blatt, das die Gemeinschaft verlässt oder in ihre Unterlagen geht. Entsteht als HTML mit eingebettetem CSS und wird von einem Headless-Browser zu PDF gedruckt (ADR-0007). Jahresabrechnungen entstehen aus den aktuell erfassten Zahlen; spätere Korrekturen können einen erneuten Ausdruck verändern.
_Vermeiden_: Ausdruck, Report, Formular, Vorlage

**Einzelabrechnung als Dokument**:
Das Blatt, das ein Eigentümer bekommt: Anschreiben, je eigener Einheit Kostenzeilen mit Gemeinschaftsbetrag und eigenem Anteil, Zahlungssaldo, die erfassten Vorschüsse und die Vermögensübersicht. Die Kostenzeilen sind nach Umlagefähigkeit auf Mieter gruppiert; die Gesamtaufstellung ist Bestandteil dieser Einzelabrechnung und kein eigenes Dokument. Es geht an den **Eigentümer** und nicht an die Einheit — wem mehrere gehören, bekommt einen Brief mit einem Abschnitt je Einheit. Es enthält keine Zahl eines anderen Eigentümers.
_Vermeiden_: Eigentümerabrechnung, Abrechnungsschreiben

**Wirtschaftsplan als Dokument**:
Das Blatt, mit dem der Plan das Haus verlässt: Anschreiben, geplante Ausgaben, die Rücklagen-Jahressumme, geplante Vorschüsse und die Neufestsetzung der Monatsrate. Tatsächliche Zahlungseingänge gehören nicht in dieses Plan-Dokument. Ausgaben sind nach ihrer **Umlagefähigkeit** auf Mieter gruppiert; die monatliche Neufestsetzung vergleicht den bisherigen Gesamtvorschuss je Einheit einschließlich Rücklage mit dem neuen Vorschlag. Es geht an den **Eigentümer** und nicht an die Einheit, wie die Einzelabrechnung — und enthält keine Zahl eines anderen Eigentümers. Der Plan wird aus den aktuellen Erfassungen berechnet und trägt keinen gesonderten Abrechnungsstand.
_Vermeiden_: Vorschussbescheid, Hausgeldbescheid, Zahlungsaufforderung

**Kopfzeile, Fußzeile, Anschreiben**:
Die frei gepflegten Texte eines Dokuments: was neben dem Absender steht, was unter jeder Seite steht und was als Brief über der Einzelabrechnung oder dem Wirtschaftsplan steht — je Dokumentart ein eigenes Anschreiben, denn ein Plan kündigt an und eine Abrechnung berichtet. **Stammdaten** der Gemeinschaft und nicht Teil der Berechnung — sie werden beim Druck aktuell gelesen. Die Tabellenstruktur ist demgegenüber nicht pflegbar; sie steht im Programm.
_Vermeiden_: Briefkopf (meint umgangssprachlich auch den Absender), Template, Textbaustein
