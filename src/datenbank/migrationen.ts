/**
 * Versionierte Schema-Migrationen.
 *
 * Eine Migration wird nach ihrer Veröffentlichung nie mehr geändert und nie
 * entfernt — sonst wären bestehende Datenbanken entwertet. Eine Schema-Änderung
 * ist immer eine zusätzliche Migration mit der nächsten Version.
 */
export type Migration = {
  readonly version: number
  readonly name: string
  readonly sql: string
}

export const migrationen: readonly Migration[] = [
  {
    version: 1,
    name: 'gemeinschaft-stammdaten',
    sql: `
      CREATE TABLE gemeinschaft (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT NOT NULL,
        strasse TEXT NOT NULL,
        plz TEXT NOT NULL,
        ort TEXT NOT NULL,
        kreditinstitut TEXT NOT NULL,
        iban TEXT NOT NULL,
        bic TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: 'einheiten-und-eigentuemer',
    sql: `
      -- 1000 ist der übliche Gesamtwert der Miteigentumsanteile und deshalb die
      -- Vorbelegung. Er ist Vergleichsmaßstab, keine Regel: eine abweichende
      -- Summe wird ausgewiesen, nicht verhindert.
      ALTER TABLE gemeinschaft ADD COLUMN miteigentumsanteile_gesamt INTEGER NOT NULL DEFAULT 1000;

      CREATE TABLE eigentuemer (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        strasse TEXT NOT NULL,
        plz TEXT NOT NULL,
        ort TEXT NOT NULL
      );

      CREATE TABLE einheit (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bezeichnung TEXT NOT NULL,
        miteigentumsanteil INTEGER NOT NULL,
        wohnflaeche_quadratdezimeter INTEGER NOT NULL,
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id)
      );
    `,
  },
  {
    version: 3,
    name: 'kostenarten',
    sql: `
      CREATE TABLE kostenart (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bezeichnung TEXT NOT NULL UNIQUE,
        -- Ob ein vermietender Eigentümer diese Kosten an seinen Mieter
        -- weitergeben darf. Der Betriebskostenkatalog belegt das Merkmal beim
        -- Anlegen vor; gespeichert wird die Entscheidung der verwaltenden
        -- Person, nicht der Katalogeintrag.
        umlagefaehig INTEGER NOT NULL CHECK (umlagefaehig IN (0, 1))
      );
    `,
  },
  {
    version: 4,
    name: 'bankkonten-und-buchungen',
    sql: `
      CREATE TABLE bankkonto (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bezeichnung TEXT NOT NULL,
        -- Der Zweck belegt die Umlagerelevanz einer neuen Buchung vor. Er ist
        -- ein Aufzählungswert, damit diese Vorbelegung eine Regel hat und nicht
        -- an einer Schreibweise hängt.
        zweck TEXT NOT NULL CHECK (zweck IN ('bewirtschaftung', 'erhaltungsruecklage'))
      );

      CREATE TABLE buchung (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- Der Tag des Zu- oder Abflusses als JJJJ-MM-TT. In dieser Form ordnet
        -- SQLite Text wie Datum, und ein Zeitraum ist ein Vergleich zweier
        -- Zeichenketten.
        datum TEXT NOT NULL,
        -- Ganzzahlig in Cent, Zufluss positiv und Abfluss negativ. Der
        -- Kontostand ist damit eine Summe und keine Fallunterscheidung.
        betrag_cent INTEGER NOT NULL,
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id),
        buchungstext TEXT NOT NULL,
        -- Ob die Buchung in die Verteilung auf die Einheiten eingeht. Am
        -- Datensatz gespeichert und nicht aus dem Kontozweck abgeleitet: die
        -- Vorbelegung wirkt beim Erfassen, ein späterer Wechsel des Zwecks
        -- ändert eine erfasste Buchung nicht.
        umlagerelevant INTEGER NOT NULL CHECK (umlagerelevant IN (0, 1))
      );

      CREATE INDEX buchung_datum ON buchung (datum);
    `,
  },
  {
    version: 5,
    name: 'wirtschaftsperioden-und-umlageschluessel',
    sql: `
      -- Eine Wirtschaftsperiode ist ein Kalenderjahr und trägt deshalb keine
      -- eigene Kennung: das Jahr ist ihr Name, und eine zweite Periode
      -- desselben Jahres gäbe es nicht.
      CREATE TABLE wirtschaftsperiode (
        jahr INTEGER PRIMARY KEY CHECK (jahr BETWEEN 1900 AND 2999)
      );

      -- Der Umlageschlüssel hängt an Kostenart UND Periode und nicht an der
      -- Kostenart allein. Nur so verändert eine spätere Schlüsseländerung eine
      -- bereits herausgegebene Abrechnung nicht rückwirkend.
      --
      -- Eine fehlende Zeile ist keine Lücke, sondern der Regelfall: dann gilt
      -- der Miteigentumsanteil. Eine beim Anlegen der Periode geschriebene
      -- Vorbelegung fehlte jeder Kostenart, die es erst danach gibt.
      CREATE TABLE umlageschluessel (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id) ON DELETE CASCADE,
        typ TEXT NOT NULL CHECK (
          typ IN ('miteigentumsanteil', 'wohnflaeche', 'einheitenzahl', 'personenzahl', 'festeAnteile')
        ),
        PRIMARY KEY (jahr, kostenart_id)
      );

      -- Die Gewichte des Schlüssels „feste Anteile" — für Fälle, für die es
      -- keine berechenbare Regel gibt. Eine Einheit ohne Zeile hat das Gewicht
      -- null und bekommt nichts.
      CREATE TABLE fester_anteil (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        gewicht INTEGER NOT NULL CHECK (gewicht >= 0),
        PRIMARY KEY (jahr, kostenart_id, einheit_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES umlageschluessel (jahr, kostenart_id)
          ON DELETE CASCADE
      );

      -- Die Personenzahl gehört der Einheit und der Periode, nicht der
      -- Kostenart: sie ändert sich mit den Jahren, und jede nach Personen
      -- verteilte Kostenart meint dieselbe Zahl.
      CREATE TABLE personenzahl (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        anzahl INTEGER NOT NULL CHECK (anzahl >= 0),
        PRIMARY KEY (jahr, einheit_id)
      );
    `,
  },
  {
    version: 6,
    name: 'vorschuesse',
    sql: `
      -- Was ein Eigentümer tatsächlich gezahlt hat. Eine Sollstellung entsteht
      -- daraus nicht: die Jahresabrechnung ist eine Ist-Rechnung nach Zufluss
      -- und Abfluss (ADR-0001).
      CREATE TABLE vorschuss (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- Der Tag des Zahlungseingangs als JJJJ-MM-TT. Er allein bestimmt die
        -- Wirtschaftsperiode; eine mitgeführte Jahresspalte wäre eine zweite
        -- Fassung derselben Angabe und könnte von ihr abweichen.
        datum TEXT NOT NULL,
        -- Ganzzahlig in Cent, wie jeder Geldbetrag in diesem System, und nicht
        -- negativ: anders als eine Buchung kennt ein Vorschuss nur eine
        -- Richtung — er fließt der Gemeinschaft zu.
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent >= 0),
        -- Gezahlt wird vom Eigentümer und nicht von der Einheit: wem mehrere
        -- Einheiten gehören, überweist einen Betrag.
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id)
      );

      CREATE INDEX vorschuss_datum ON vorschuss (datum);
    `,
  },
  {
    version: 7,
    name: 'umbuchungen',
    sql: `
      -- Eine Verschiebung zwischen zwei eigenen Bankkonten: ein Vorgang, der
      -- einen Ab- und einen Zufluss erzeugt. Als eine Zeile und nicht als zwei
      -- Buchungen, damit die beiden Seiten nicht getrennt voneinander falsch
      -- werden können.
      --
      -- Ohne Kostenart und ohne Umlage-Merkmal: bei einer Umbuchung entsteht
      -- kein Aufwand, das Geld liegt danach nur woanders. Dass eine Umbuchung
      -- nie in die Kostenverteilung eingeht, ist damit eine Eigenschaft des
      -- Schemas und keine Bedingung, die eine Abfrage vergessen könnte.
      CREATE TABLE umbuchung (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- Der Tag der Verschiebung als JJJJ-MM-TT, wie bei jeder Buchung.
        datum TEXT NOT NULL,
        -- Ganzzahlig in Cent und größer als null: die Richtung sagen die
        -- beiden Konten, nicht das Vorzeichen.
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent > 0),
        von_bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id),
        nach_bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id),
        buchungstext TEXT NOT NULL,
        -- Eine Umbuchung auf sich selbst bewegt nichts und ist ein Vertipper.
        CHECK (von_bankkonto_id <> nach_bankkonto_id)
      );

      CREATE INDEX umbuchung_datum ON umbuchung (datum);
    `,
  },
  {
    version: 8,
    name: 'fassungen',
    sql: `
      -- Ein abgeschlossener Stand einer Jahresabrechnung, je Periode
      -- fortlaufend nummeriert.
      --
      -- Gespeichert wird das berechnete Ergebnis und nicht nur der Zeitpunkt:
      -- ein Nachdruck rechnet nicht neu, sondern liest hier (ADR-0005). Als
      -- ein JSON-Feld und nicht als nachgebildetes Tabellenwerk — die Zahlen
      -- werden nach dem Abschluss nur noch am Stück gelesen, nie durchsucht
      -- und nie geändert, und ein zweites Schema neben dem lebenden wäre der
      -- Ort, an dem beide auseinanderliefen.
      --
      -- Was hier nicht mitgeht, sind die Angaben, die sagen, welche Fassung
      -- gerade gelesen wird, und die Liste der angelegten Perioden: das eine
      -- steht in dieser Tabelle, das andere wächst mit jedem neuen Jahr und
      -- ist keine Zahl der Abrechnung.
      CREATE TABLE fassung (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        nummer INTEGER NOT NULL CHECK (nummer >= 1),
        abgeschlossen_am TEXT NOT NULL,
        zahlen TEXT NOT NULL,
        PRIMARY KEY (jahr, nummer)
      );

      -- Das begründete Öffnen einer Fassung. Eine Zeile hier heißt: diese
      -- Fassung gilt nicht mehr.
      --
      -- Dass eine Periode abgeschlossen ist, wird daraus abgeleitet und nicht
      -- als eigenes Merkmal geführt — es ist die jüngste Fassung ohne Öffnung.
      -- Ein zweites Mal gespeichert könnte der Zustand von den Fassungen
      -- abweichen, aus denen er folgt.
      CREATE TABLE oeffnung (
        jahr INTEGER NOT NULL,
        nummer INTEGER NOT NULL,
        geoeffnet_am TEXT NOT NULL,
        -- Pflichtangabe: der Grund einer Korrektur ist das, was die
        -- Fassungshistorie später lesbar macht.
        kommentar TEXT NOT NULL CHECK (kommentar <> ''),
        PRIMARY KEY (jahr, nummer),
        FOREIGN KEY (jahr, nummer) REFERENCES fassung (jahr, nummer)
      );
    `,
  },
  {
    version: 9,
    name: 'dokumentangaben',
    sql: `
      -- Kopfzeile, Fußzeile und Anschreibentext der erzeugten Dokumente. Sie
      -- stehen an der Gemeinschaft und nicht an der Fassung: die Fassung friert
      -- die Zahlen ein, nicht das Layout (ADR-0005).
      --
      -- Leer als Vorbelegung, weil ein bestehender Bestand sie noch nicht hat
      -- und ein ausgedachter Briefkopf schlimmer wäre als gar keiner.
      ALTER TABLE gemeinschaft ADD COLUMN dokument_kopfzeile TEXT NOT NULL DEFAULT '';
      ALTER TABLE gemeinschaft ADD COLUMN dokument_fusszeile TEXT NOT NULL DEFAULT '';
      ALTER TABLE gemeinschaft ADD COLUMN dokument_anschreiben_jahresabrechnung TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    version: 10,
    name: 'wirtschaftsplan',
    sql: `
      -- Was für eine Kostenart in einer Wirtschaftsperiode geplant ist. Der
      -- Plan hängt an Kostenart UND Periode, aus demselben Grund wie der
      -- Umlageschlüssel: er gilt für sein Jahr und für kein anderes.
      --
      -- Gespeichert wird nur der geplante Betrag und nicht der daraus folgende
      -- Vorschuss je Einheit. Der wird gerechnet — nach denselben
      -- Umlageschlüsseln wie die spätere Abrechnung, damit Planung und
      -- Abrechnung vergleichbar bleiben. Mitgeschrieben liefe er mit der ersten
      -- Schlüsseländerung von ihr fort.
      --
      -- Positive Planbeträge sind Ausgaben; negative Beträge sind Einnahmen,
      -- die den Finanzierungsbedarf mindern.
      CREATE TABLE geplante_kosten (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id) ON DELETE CASCADE,
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent >= 0),
        PRIMARY KEY (jahr, kostenart_id)
      );

      -- Der Anschreibentext des Wirtschaftsplans. Je Dokumentart ein eigener:
      -- ein Plan kündigt an, was zu zahlen ist, und sagt damit etwas anderes
      -- als eine Abrechnung über ein vergangenes Jahr.
      ALTER TABLE gemeinschaft ADD COLUMN dokument_anschreiben_wirtschaftsplan TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    version: 11,
    name: 'eigentumszuordnung',
    sql: `
      -- Wem eine Einheit ab wann gehört. Datiert und nicht als Feld an der
      -- Einheit: verkauft ein Eigentümer, bleibt eine bereits abgeschlossene
      -- Abrechnung an den gerichtet, dem die Einheit damals gehörte. Ein
      -- überschriebenes Feld hätte diesen Stand verloren.
      --
      -- Die Zuordnung gilt ab ihrem Stichtag einschließlich und bis zur
      -- nächsten. Ein Enddatum wird nicht geführt: es wäre eine zweite Fassung
      -- desselben Sachverhalts und könnte vom Beginn der folgenden Zuordnung
      -- abweichen.
      CREATE TABLE eigentumszuordnung (
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        -- Der Stichtag als JJJJ-MM-TT, wie jedes Datum in diesem System.
        -- '0001-01-01' ist die erste Zuordnung einer Einheit — „seit jeher":
        -- wann sie dem ersten Eigentümer zugefallen ist, weiß die Verwaltung
        -- nicht, und ein erfundener Tag behauptete es.
        ab_datum TEXT NOT NULL,
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id),
        PRIMARY KEY (einheit_id, ab_datum)
      );

      INSERT INTO eigentumszuordnung (einheit_id, ab_datum, eigentuemer_id)
        SELECT id, '0001-01-01', eigentuemer_id FROM einheit;

      -- Die Spalte weicht der Tabelle: zwei Orte für dieselbe Aussage wären der
      -- Ort, an dem sie auseinanderliefen.
      ALTER TABLE einheit DROP COLUMN eigentuemer_id;
    `,
  },
  {
    version: 12,
    name: 'mietverhaeltnisse',
    sql: `
      -- Die zeitlich begrenzte Überlassung einer Einheit an einen Mieter — der
      -- erste Bestand des Kontexts Vermietung.
      --
      -- Der Mieter steht in dieser Tabelle und nicht in einer eigenen: er ist
      -- in diesem System nur als Partei eines Mietverhältnisses vorhanden, und
      -- derselbe Name in einem zweiten Vertrag ist ein zweites Mietverhältnis
      -- und keine Fortsetzung des ersten. Eine eigene Tabelle verspräche eine
      -- Person, die über ihre Verträge hinaus geführt wird — die gibt es hier
      -- nicht.
      --
      -- Die Gemeinschaft rührt diese Tabelle nie an (ADR-0002): sie kennt
      -- weder Mieter noch Mietverhältnisse, und personenbezogene Mieterdaten
      -- können damit nicht in die Jahresabrechnung geraten.
      CREATE TABLE mietverhaeltnis (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        mieter_name TEXT NOT NULL,
        mieter_strasse TEXT NOT NULL,
        mieter_plz TEXT NOT NULL,
        mieter_ort TEXT NOT NULL,
        -- Erster und letzter Tag als JJJJ-MM-TT, beide einschließlich. NULL als
        -- Ende heißt „läuft noch"; ein erfundener Tag in ferner Zukunft sähe
        -- aus wie eine Angabe.
        beginn TEXT NOT NULL,
        ende TEXT,
        -- Die Personenzahl des Mietverhältnisses — nicht die der Gemeinschaft.
        -- Die zählt je Einheit und Periode für deren Umlageschlüssel, diese
        -- wechselt mit dem Mieter.
        personenzahl INTEGER NOT NULL CHECK (personenzahl >= 0),
        -- Monatliche Beträge, ganzzahlig in Cent: so stehen sie im Mietvertrag.
        -- Was in einer Periode zusammenkommt, folgt daraus und wird nicht
        -- daneben geführt.
        betriebskosten_vorauszahlung_monatlich_cent INTEGER NOT NULL CHECK (betriebskosten_vorauszahlung_monatlich_cent >= 0),
        heizkosten_vorauszahlung_monatlich_cent INTEGER NOT NULL CHECK (heizkosten_vorauszahlung_monatlich_cent >= 0),
        kaltmiete_monatlich_cent INTEGER NOT NULL CHECK (kaltmiete_monatlich_cent >= 0),
        -- Ein Ende vor dem Beginn ist kein Zeitraum. Dass sich zwei
        -- Mietverhältnisse derselben Einheit überschneiden, steht hier
        -- dagegen bewusst nicht: das wird angezeigt und nicht verhindert.
        CHECK (ende IS NULL OR ende >= beginn)
      );

      CREATE INDEX mietverhaeltnis_einheit ON mietverhaeltnis (einheit_id, beginn);
    `,
  },
  {
    version: 13,
    name: 'heizkostenbetraege',
    sql: `
      -- Der Heizkostenanteil, den der Ablesedienst für eine Nutzung einer
      -- Einheit ausweist — händisch übertragen. Das System rechnet die
      -- Heizkostenverordnung nicht nach: es gibt hier keine Zähler, keine
      -- Ablesungen und keine Aufteilung in Grund- und Verbrauchskosten, weil
      -- der Betrag fertig hereinkommt und woher er stammt gleichgültig ist.
      --
      -- Er hängt an genau einem von beidem: an einem Mietverhältnis, dessen
      -- Nutzungszeitraum in der Periode liegt, oder — für die Tage ohne Mieter
      -- — an der Einheit selbst. Zwei Spalten und nicht eine mit Sonderwert,
      -- damit der Fremdschlüssel in beiden Fällen greift; die Bedingung sagt,
      -- dass immer genau eine von ihnen gesetzt ist.
      --
      -- Die Einheit steht nicht neben dem Mietverhältnis: welche vermietet
      -- ist, weiß dieses selbst, und ein Vertrag, der nachträglich der
      -- richtigen Wohnung zugeordnet wird, ließe eine zweite Fassung dieser
      -- Angabe hier stehen.
      --
      -- Das Jahr gehört zum Schlüssel: derselbe Mieter bekommt für jede
      -- Wirtschaftsperiode eine eigene Heizkostenabrechnung.
      CREATE TABLE heizkostenbetrag (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER REFERENCES mietverhaeltnis (id) ON DELETE CASCADE,
        einheit_id INTEGER REFERENCES einheit (id),
        -- Ganzzahlig in Cent, wie jeder Geldbetrag in diesem System, und ohne
        -- Vorzeichen: ein Heizkostenanteil fällt an, er fließt nicht zurück.
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent >= 0),
        CHECK ((mietverhaeltnis_id IS NULL) <> (einheit_id IS NULL))
      );

      -- Je Periode ein Betrag je Nutzung. Zwei Teilindizes statt eines
      -- Primärschlüssels über beide Spalten: in SQLite gelten zwei NULL als
      -- verschieden, und ein gemeinsamer Index ließe denselben Zeitraum
      -- beliebig oft zu.
      CREATE UNIQUE INDEX heizkostenbetrag_mietverhaeltnis
        ON heizkostenbetrag (jahr, mietverhaeltnis_id) WHERE mietverhaeltnis_id IS NOT NULL;
      CREATE UNIQUE INDEX heizkostenbetrag_einheit
        ON heizkostenbetrag (jahr, einheit_id) WHERE einheit_id IS NOT NULL;
    `,
  },
  {
    version: 14,
    name: 'anschreiben_betriebskostenabrechnung',
    sql: `
      -- Der Anschreibentext der Betriebskostenabrechnung. Je Dokumentart ein
      -- eigener: dieses hier spricht als einziges einen Mieter an, und was
      -- einem Eigentümer über das Vermögen seiner Gemeinschaft zu sagen ist,
      -- geht ihn nichts an.
      ALTER TABLE gemeinschaft ADD COLUMN dokument_anschreiben_betriebskostenabrechnung TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    version: 15,
    name: 'vorschuss-traegt-bankkonto',
    sql: `
      -- Der Vorschuss wird eine Geldbewegung: er trägt das Bankkonto, auf dem
      -- er einging, und zählt auf dessen Stand (ADR-0011). Damit entfällt die
      -- zweite Eingabe derselben Zahlung als Buchung.
      --
      -- Eine Buchung erzeugt er dabei nicht: sie müsste eine Kostenart tragen,
      -- und eine Kunst-Kostenart „Vorschüsse" trüge ein Umlage-Merkmal, das die
      -- Vorschüsse bei einem falschen Häkchen ein zweites Mal auf die
      -- Eigentümer verteilte. Der Stand eines Bankkontos ist deshalb die Summe
      -- aus Buchungen, Umbuchungen und Vorschüssen.
      --
      -- Die Spalte ist Pflicht; SQLite kann sie so nicht anfügen, deshalb die
      -- neue Tabelle. Die vorhandenen Datensätze bekommen das erste Bankkonto —
      -- welches es war, weiß die Migration nicht, und eine Zahlung ohne Konto
      -- wäre wieder das Loch, das dieses Ticket schließt.

      -- Nur für den Bestand, der Vorschüsse führt, aber kein Bankkonto: ohne
      -- eines hätte kein Vorschuss ein Ziel. Die Bezeichnung sagt, dass sie
      -- richtigzustellen ist.
      INSERT INTO bankkonto (bezeichnung, zweck)
        SELECT 'Bankkonto (bei der Migration angelegt)', 'bewirtschaftung'
        WHERE EXISTS (SELECT 1 FROM vorschuss) AND NOT EXISTS (SELECT 1 FROM bankkonto);

      CREATE TABLE vorschuss_mit_bankkonto (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        datum TEXT NOT NULL,
        -- Weiterhin nicht negativ; die Erstattung kommt mit der nächsten
        -- Migration.
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent >= 0),
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id),
        -- Das Konto, auf dem die Zahlung einging. Ohne Kostenart und ohne
        -- Umlage-Merkmal, wie bei der Umbuchung: ein Vorschuss ist kein
        -- Aufwand und kann deshalb strukturell nie in die Kostenverteilung
        -- geraten.
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id)
      );

      INSERT INTO vorschuss_mit_bankkonto (id, datum, betrag_cent, eigentuemer_id, bankkonto_id)
        SELECT id, datum, betrag_cent, eigentuemer_id, (SELECT MIN(id) FROM bankkonto)
        FROM vorschuss;

      DROP TABLE vorschuss;
      ALTER TABLE vorschuss_mit_bankkonto RENAME TO vorschuss;

      CREATE INDEX vorschuss_datum ON vorschuss (datum);
      CREATE INDEX vorschuss_bankkonto ON vorschuss (bankkonto_id);
    `,
  },
  {
    version: 16,
    name: 'erstattung-als-negativer-vorschuss',
    sql: `
      -- Weil der Vorschuss eine Geldbewegung ist, hat er eine Gegenrichtung:
      -- die Erstattung eines Guthabens an einen Eigentümer ist ein Vorschuss
      -- mit negativem Betrag. Die Nichtnegativitätsbedingung entfällt deshalb.
      --
      -- Kein Merkmal unterscheidet die Erstattung von einem anderen negativen
      -- Betrag. Es verlangte von der verwaltenden Person eine Unterscheidung,
      -- deren Folgen sie beim Erfassen nicht sieht — genau die Bauart der
      -- stillsten Fehlerquelle dieses Systems. Die Rückstandsanzeige sieht
      -- stattdessen bei jedem negativen Betrag weg und sagt das dazu.
      --
      -- SQLite kann eine Bedingung nicht entfernen; deshalb wieder die neue
      -- Tabelle.
      CREATE TABLE vorschuss_mit_gegenrichtung (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        datum TEXT NOT NULL,
        -- Ganzzahlig in Cent, mit Vorzeichen: positiv fließt der Gemeinschaft
        -- zu, negativ zurück an den Eigentümer.
        betrag_cent INTEGER NOT NULL,
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id),
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id)
      );

      INSERT INTO vorschuss_mit_gegenrichtung (id, datum, betrag_cent, eigentuemer_id, bankkonto_id)
        SELECT id, datum, betrag_cent, eigentuemer_id, bankkonto_id FROM vorschuss;

      DROP TABLE vorschuss;
      ALTER TABLE vorschuss_mit_gegenrichtung RENAME TO vorschuss;

      CREATE INDEX vorschuss_datum ON vorschuss (datum);
      CREATE INDEX vorschuss_bankkonto ON vorschuss (bankkonto_id);
    `,
  },
  {
    version: 17,
    name: 'heizkostenbetrag-darf-gutschreiben',
    sql: `
      -- Der Ablesedienst schreibt gut — meist für eine Periode, die längst
      -- abgeschlossen ist. Ein negativer Heizkostenbetrag ist deshalb eine
      -- Angabe wie jede andere; die Nichtnegativitätsbedingung entfällt.
      --
      -- Der sauberere Weg bleibt, die betroffene Periode zu öffnen und zu
      -- berichtigen: wohnt in der Wohnung inzwischen jemand anders, mindert
      -- eine Gutschrift im Folgejahr die Kosten des falschen Mieters. Die
      -- Oberfläche legt ihn nahe und erzwingt ihn nicht — gesetzliche Regeln
      -- sind in diesem Modell Voreinstellungen und keine Invarianten.
      CREATE TABLE heizkostenbetrag_mit_gutschrift (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER REFERENCES mietverhaeltnis (id) ON DELETE CASCADE,
        einheit_id INTEGER REFERENCES einheit (id),
        -- Ganzzahlig in Cent, mit Vorzeichen: negativ ist eine Gutschrift.
        betrag_cent INTEGER NOT NULL,
        CHECK ((mietverhaeltnis_id IS NULL) <> (einheit_id IS NULL))
      );

      INSERT INTO heizkostenbetrag_mit_gutschrift (jahr, mietverhaeltnis_id, einheit_id, betrag_cent)
        SELECT jahr, mietverhaeltnis_id, einheit_id, betrag_cent FROM heizkostenbetrag;

      DROP TABLE heizkostenbetrag;
      ALTER TABLE heizkostenbetrag_mit_gutschrift RENAME TO heizkostenbetrag;

      CREATE UNIQUE INDEX heizkostenbetrag_mietverhaeltnis
        ON heizkostenbetrag (jahr, mietverhaeltnis_id) WHERE mietverhaeltnis_id IS NOT NULL;
      CREATE UNIQUE INDEX heizkostenbetrag_einheit
        ON heizkostenbetrag (jahr, einheit_id) WHERE einheit_id IS NOT NULL;
    `,
  },
  {
    version: 18,
    name: 'geleistete-vorauszahlungen',
    sql: `
      -- Was ein Mieter in einer Wirtschaftsperiode tatsächlich vorausgezahlt
      -- hat — als Jahressumme je Art, händisch erfasst.
      --
      -- Ohne diese Angabe behauptet die Betriebskostenabrechnung Zahlungen, die
      -- das System nicht kennt: sie rechnet aus dem Monatsbetrag des
      -- Mietvertrags und weist auch dem, der vier Monate nicht gezahlt hat,
      -- zwölf Monate aus. Ist hier nichts erfasst, gilt weiterhin der
      -- abgeleitete Wert — für pünktlich zahlende Mieter ändert sich nichts.
      --
      -- Dieselbe Bauart wie der Heizkostenbetrag: eine Zahl von außen, die
      -- entgegengenommen und nicht nachgerechnet wird, mit demselben
      -- Unterschied zwischen „nicht erfasst" und „null erfasst".
      --
      -- Kein Zahlungsjournal: erfasst wird eine Jahressumme und keine einzelne
      -- Zahlung. Ein Datensatz je Monat wäre genau das Journal, das die
      -- Spezifikation ausschließt; ein Feld am Mietverhältnis scheidet aus,
      -- weil ein Mietverhältnis mehrere Perioden überspannen kann.
      CREATE TABLE geleistete_vorauszahlung (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER NOT NULL REFERENCES mietverhaeltnis (id) ON DELETE CASCADE,
        -- Getrennt nach Art, weil ein Mieter das eine gezahlt haben kann und
        -- das andere nicht — und weil die Abrechnung beides getrennt ausweist.
        art TEXT NOT NULL CHECK (art IN ('betriebskosten', 'heizkosten')),
        -- Ganzzahlig in Cent und nicht negativ: eine geleistete Zahlung fließt
        -- dem Vermieter zu. Null ist eine Angabe — „es kam nichts an".
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent >= 0),
        PRIMARY KEY (jahr, mietverhaeltnis_id, art)
      );
    `,
  },
  {
    version: 19,
    name: 'mietverhaeltnis-loeschbar-nur-ohne-verweis',
    sql: `
      -- Heizkostenbetrag und geleistete Vorauszahlung hingen mit ON DELETE
      -- CASCADE am Mietverhältnis. Löschen war bisher nicht vorgesehen; jetzt ist
      -- es das, und ein Mietverhältnis darf nur gehen, solange nichts darauf
      -- verweist — die Kaskade risse stillschweigend erfasste Beträge mit.
      CREATE TABLE heizkostenbetrag_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER REFERENCES mietverhaeltnis (id),
        einheit_id INTEGER REFERENCES einheit (id),
        betrag_cent INTEGER NOT NULL,
        CHECK ((mietverhaeltnis_id IS NULL) <> (einheit_id IS NULL))
      );
      INSERT INTO heizkostenbetrag_neu SELECT jahr, mietverhaeltnis_id, einheit_id, betrag_cent
        FROM heizkostenbetrag;
      DROP TABLE heizkostenbetrag;
      ALTER TABLE heizkostenbetrag_neu RENAME TO heizkostenbetrag;
      CREATE UNIQUE INDEX heizkostenbetrag_mietverhaeltnis
        ON heizkostenbetrag (jahr, mietverhaeltnis_id) WHERE mietverhaeltnis_id IS NOT NULL;
      CREATE UNIQUE INDEX heizkostenbetrag_einheit
        ON heizkostenbetrag (jahr, einheit_id) WHERE einheit_id IS NOT NULL;

      CREATE TABLE geleistete_vorauszahlung_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER NOT NULL REFERENCES mietverhaeltnis (id),
        art TEXT NOT NULL CHECK (art IN ('betriebskosten', 'heizkosten')),
        betrag_cent INTEGER NOT NULL CHECK (betrag_cent >= 0),
        PRIMARY KEY (jahr, mietverhaeltnis_id, art)
      );
      INSERT INTO geleistete_vorauszahlung_neu
        SELECT jahr, mietverhaeltnis_id, art, betrag_cent FROM geleistete_vorauszahlung;
      DROP TABLE geleistete_vorauszahlung;
      ALTER TABLE geleistete_vorauszahlung_neu RENAME TO geleistete_vorauszahlung;
    `,
  },
  {
    version: 20,
    name: 'jahreskontostaende-laut-kontoauszug',
    sql: `
      -- Die vom Kontoauszug übernommenen Anfangs- und Endbestände gehören
      -- zur Wirtschaftsperiode und nicht zu den Bewegungen. Die bisherigen
      -- Summen aus Buchungen, Umbuchungen und Vorschüssen bleiben als
      -- berechnete historische Stände erhalten.
      CREATE TABLE jahreskontostand (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id),
        -- NULL ist „nicht erfasst“, 0 dagegen ein ausdrücklich bestätigter
        -- Bestand. Die Herkunft unterscheidet den Kontoauszug von einer
        -- bewusst übernommenen Vorjahreszahl.
        anfangsbestand_cent INTEGER,
        anfangsbestand_herkunft TEXT CHECK (
          anfangsbestand_herkunft IS NULL OR
          anfangsbestand_herkunft IN ('kontoauszug', 'vorjahresendstand')
        ),
        -- Ein erfasster Endbestand stammt stets vom Kontoauszug.
        endbestand_cent INTEGER,
        PRIMARY KEY (jahr, bankkonto_id),
        CHECK ((anfangsbestand_cent IS NULL) = (anfangsbestand_herkunft IS NULL))
      );
    `,
  },
  {
    version: 21,
    name: 'buchungen-mit-fachlichem-zuordnungsjahr',
    sql: `
      -- Kostenjahr und Zahlungstag sind verschiedene Angaben. Das neue Jahr
      -- übernimmt für alte Buchungen nachvollziehbar das Jahr ihres bekannten
      -- Tages; Beschreibungen werden ausdrücklich nicht ausgewertet.
      -- Zahlungstag und Beschreibung dürfen bei neuen Jahreskosten fehlen.
      CREATE TABLE buchung_neu (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        zuordnungsjahr INTEGER NOT NULL,
        datum TEXT,
        betrag_cent INTEGER NOT NULL,
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id),
        buchungstext TEXT NOT NULL DEFAULT '',
        umlagerelevant INTEGER NOT NULL CHECK (umlagerelevant IN (0, 1))
      );

      INSERT INTO buchung_neu (
        id, zuordnungsjahr, datum, betrag_cent, bankkonto_id, kostenart_id,
        buchungstext, umlagerelevant
      )
      SELECT id, CAST(substr(datum, 1, 4) AS INTEGER), datum, betrag_cent,
             bankkonto_id, kostenart_id, buchungstext, umlagerelevant
      FROM buchung;

      DROP TABLE buchung;
      ALTER TABLE buchung_neu RENAME TO buchung;
      CREATE INDEX buchung_zuordnungsjahr ON buchung (zuordnungsjahr);
      CREATE INDEX buchung_datum ON buchung (datum);
    `,
  },
  {
    version: 22,
    name: 'feste-eurobetraege-und-ausdrueckliche-umlageschluessel',
    sql: `
      -- Die Auswahl bekommt einen eigenen Typ. Relative Gewichte bleiben als
      -- Altschlüssel erhalten und ihre Zahlen werden unverändert übernommen.
      CREATE TABLE umlageschluessel_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id) ON DELETE CASCADE,
        typ TEXT NOT NULL CHECK (
          typ IN (
            'miteigentumsanteil', 'wohnflaeche', 'einheitenzahl', 'personenzahl',
            'festeAnteile', 'festeEurobetraege'
          )
        ),
        PRIMARY KEY (jahr, kostenart_id)
      );
      INSERT INTO umlageschluessel_neu (jahr, kostenart_id, typ)
        SELECT jahr, kostenart_id, typ FROM umlageschluessel;

      -- Die bestehende Kindtabelle muss mit umziehen, damit ihr Fremdschlüssel
      -- nach dem Ersetzen weiterhin auf denselben fachlichen Schlüssel zeigt.
      CREATE TABLE fester_anteil_neu (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        gewicht INTEGER NOT NULL CHECK (gewicht >= 0),
        PRIMARY KEY (jahr, kostenart_id, einheit_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES umlageschluessel_neu (jahr, kostenart_id)
          ON DELETE CASCADE
      );
      INSERT INTO fester_anteil_neu (jahr, kostenart_id, einheit_id, gewicht)
        SELECT jahr, kostenart_id, einheit_id, gewicht FROM fester_anteil;
      DROP TABLE fester_anteil;
      DROP TABLE umlageschluessel;
      ALTER TABLE umlageschluessel_neu RENAME TO umlageschluessel;
      ALTER TABLE fester_anteil_neu RENAME TO fester_anteil;

      -- Ein leerer Betrag bleibt von ausdrücklich eingetragenen null Cent
      -- unterscheidbar. Die Beträge sind vorzeichenbehaftet wie der Posten.
      CREATE TABLE fester_eurobetrag (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        betrag_cent INTEGER,
        PRIMARY KEY (jahr, kostenart_id, einheit_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES umlageschluessel (jahr, kostenart_id)
          ON DELETE CASCADE
      );

      -- Bestandsperioden behalten ihre bisherige MEA-Vorbelegung. Ab jetzt
      -- neu entstehende Perioden/Kostenarten fehlen hier und brauchen Auswahl.
      INSERT INTO umlageschluessel (jahr, kostenart_id, typ)
        SELECT wirtschaftsperiode.jahr, kostenart.id, 'miteigentumsanteil'
        FROM wirtschaftsperiode CROSS JOIN kostenart
        LEFT JOIN umlageschluessel
          ON umlageschluessel.jahr = wirtschaftsperiode.jahr
          AND umlageschluessel.kostenart_id = kostenart.id
        WHERE umlageschluessel.kostenart_id IS NULL;
    `,
  },
  {
    version: 23,
    name: 'allgemeine-verbrauchsverteilung',
    sql: `
      -- Verbrauch ist ein eigener Schlüssel. Die Tabelle wird neu angelegt,
      -- damit die bisherige Auswahl ihre alte Bedeutung behält.
      CREATE TABLE umlageschluessel_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id) ON DELETE CASCADE,
        typ TEXT NOT NULL CHECK (
          typ IN (
            'miteigentumsanteil', 'wohnflaeche', 'einheitenzahl', 'personenzahl',
            'festeAnteile', 'festeEurobetraege', 'verbrauch'
          )
        ),
        PRIMARY KEY (jahr, kostenart_id)
      );
      INSERT INTO umlageschluessel_neu (jahr, kostenart_id, typ)
        SELECT jahr, kostenart_id, typ FROM umlageschluessel;

      CREATE TABLE fester_anteil_neu (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        gewicht INTEGER NOT NULL CHECK (gewicht >= 0),
        PRIMARY KEY (jahr, kostenart_id, einheit_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES umlageschluessel_neu (jahr, kostenart_id)
          ON DELETE CASCADE
      );
      INSERT INTO fester_anteil_neu (jahr, kostenart_id, einheit_id, gewicht)
        SELECT jahr, kostenart_id, einheit_id, gewicht FROM fester_anteil;

      CREATE TABLE fester_eurobetrag_neu (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        betrag_cent INTEGER,
        PRIMARY KEY (jahr, kostenart_id, einheit_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES umlageschluessel_neu (jahr, kostenart_id)
          ON DELETE CASCADE
      );
      INSERT INTO fester_eurobetrag_neu (jahr, kostenart_id, einheit_id, betrag_cent)
        SELECT jahr, kostenart_id, einheit_id, betrag_cent FROM fester_eurobetrag;

      DROP TABLE fester_anteil;
      DROP TABLE fester_eurobetrag;
      DROP TABLE umlageschluessel;
      ALTER TABLE umlageschluessel_neu RENAME TO umlageschluessel;
      ALTER TABLE fester_anteil_neu RENAME TO fester_anteil;
      ALTER TABLE fester_eurobetrag_neu RENAME TO fester_eurobetrag;

      CREATE TABLE verbrauchsverteilung (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        masseinheit TEXT NOT NULL CHECK (length(trim(masseinheit)) > 0),
        dezimalstellen INTEGER NOT NULL CHECK (dezimalstellen BETWEEN 0 AND 6),
        PRIMARY KEY (jahr, kostenart_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES umlageschluessel (jahr, kostenart_id)
          ON DELETE CASCADE
      );
      CREATE TABLE verbrauchsmenge (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        menge INTEGER CHECK (menge IS NULL OR (typeof(menge) = 'integer' AND menge >= 0)),
        PRIMARY KEY (jahr, kostenart_id, einheit_id),
        FOREIGN KEY (jahr, kostenart_id) REFERENCES verbrauchsverteilung (jahr, kostenart_id)
          ON DELETE CASCADE
      );
    `,
  },
  {
    version: 24,
    name: 'personenzahlen-mit-gueltigkeitsbeginn',
    sql: `
      -- Die Jahreswerte bleiben für alte Zeiträume und Fassungen erhalten.
      -- Neue Angaben bilden eine Folge je Einheit: ein Eintrag gilt ab seinem
      -- Tag einschließlich bis zum nächsten Eintrag, auch über Jahresgrenzen.
      CREATE TABLE personenzahl_aenderung (
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        gueltig_ab TEXT NOT NULL,
        anzahl INTEGER NOT NULL CHECK (anzahl >= 0),
        PRIMARY KEY (einheit_id, gueltig_ab)
      );

      CREATE INDEX personenzahl_aenderung_gueltig_ab
        ON personenzahl_aenderung (gueltig_ab);
    `,
  },
  {
    version: 25,
    name: 'vorschuesse-mit-zuordnungsjahr',
    sql: `
      -- Das Zuordnungsjahr sagt, wofür die Zahlung bestimmt ist; der bekannte
      -- tatsächliche Eingangstag bleibt eine zusätzliche Angabe. Bei früheren
      -- Vorschüssen übernehmen wir die bisherige Zuordnung aus dem Tag, ohne
      -- Beschreibungstexte auszuwerten oder historische Angaben zu ändern.
      --
      -- Die Tabelle zieht um, damit neue Vorschüsse keinen erfundenen
      -- Zahlungstag brauchen. Konten- und Erstattungsangaben bleiben erhalten.
      CREATE TABLE vorschuss_neu (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        zuordnungsjahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        datum TEXT,
        betrag_cent INTEGER NOT NULL,
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id),
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id)
      );

      INSERT INTO vorschuss_neu (
        id, zuordnungsjahr, datum, betrag_cent, eigentuemer_id, bankkonto_id
      )
      SELECT id, CAST(substr(datum, 1, 4) AS INTEGER), datum, betrag_cent,
             eigentuemer_id, bankkonto_id
      FROM vorschuss;

      DROP TABLE vorschuss;
      ALTER TABLE vorschuss_neu RENAME TO vorschuss;
      CREATE INDEX vorschuss_zuordnungsjahr ON vorschuss (zuordnungsjahr);
      CREATE INDEX vorschuss_datum ON vorschuss (datum);
      CREATE INDEX vorschuss_bankkonto ON vorschuss (bankkonto_id);
    `,
  },
  {
    version: 26,
    name: 'vorschuesse-mit-zuordnungsmonat',
    sql: `
      -- Die monatliche Zuordnung ist unabhängig vom tatsächlichen Zahlungstag.
      -- Alte Einträge bleiben ohne Monat, weil er sich aus einem unbekannten
      -- oder abweichenden Zahlungstag nicht verlässlich ableiten lässt.
      ALTER TABLE vorschuss ADD COLUMN zuordnungsmonat INTEGER
        CHECK (zuordnungsmonat IS NULL OR zuordnungsmonat BETWEEN 1 AND 12);

      -- Je Eigentümer und Zuordnungsmonat gibt es höchstens eine monatliche
      -- Zahlung. Damit bleibt eine wiederholte Sammelerfassung idempotent.
      CREATE UNIQUE INDEX vorschuss_monat_eindeutig
        ON vorschuss (zuordnungsjahr, eigentuemer_id, zuordnungsmonat)
        WHERE zuordnungsmonat IS NOT NULL;
    `,
  },
  {
    version: 27,
    name: 'vorschussstapel-mit-wiederholungsschutz',
    sql: `
      -- Die Monatszuordnung beschreibt den fachlichen Monat, ist aber keine
      -- Eindeutigkeit: tatsächliche Teilzahlungen im selben Monat bleiben möglich.
      DROP INDEX vorschuss_monat_eindeutig;

      -- Dieses Protokoll speichert nur den Schlüssel des Sammelauftrags und
      -- seine Antwort. Die Zahlungen selbst bleiben ausschließlich in
      -- der Tabelle vorschuss.
      CREATE TABLE vorschuss_stapel_anfrage (
        idempotenzschluessel TEXT PRIMARY KEY CHECK (length(trim(idempotenzschluessel)) > 0),
        eingabe_json TEXT NOT NULL,
        vorschuss_ids_json TEXT NOT NULL
      );
    `,
  },
  {
    version: 28,
    name: 'jahreszufuehrung-und-umlageschluessel-fuer-ruecklage',
    sql: `
      -- Der vom bisherigen Buchungsmodell abgeleitete Wert bleibt für
      -- historische Perioden lesbar. Ein manueller Jahresbetrag übersteuert
      -- ihn, statt zusätzlich zu den Umbuchungen gezählt zu werden.
      CREATE TABLE jahresbetrag_erhaltungsruecklage (
        jahr INTEGER PRIMARY KEY REFERENCES wirtschaftsperiode (jahr),
        netto_cent INTEGER NOT NULL CHECK (typeof(netto_cent) = 'integer')
      );

      -- Die Zuführung hat keine Kostenart. Sie erhält deshalb eigene
      -- periodenbezogene Schlüssel- und Gewichtstabellen, verwendet in der
      -- Rechnung aber denselben fachlichen Verteilungsweg.
      CREATE TABLE erhaltungsruecklage_umlageschluessel (
        jahr INTEGER PRIMARY KEY REFERENCES wirtschaftsperiode (jahr),
        typ TEXT NOT NULL CHECK (
          typ IN (
            'miteigentumsanteil', 'wohnflaeche', 'einheitenzahl', 'personenzahl',
            'festeAnteile', 'festeEurobetraege', 'verbrauch'
          )
        )
      );

      CREATE TABLE erhaltungsruecklage_fester_anteil (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        gewicht INTEGER NOT NULL CHECK (typeof(gewicht) = 'integer' AND gewicht >= 0),
        PRIMARY KEY (jahr, einheit_id)
      );

      CREATE TABLE erhaltungsruecklage_fester_eurobetrag (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        betrag_cent INTEGER CHECK (betrag_cent IS NULL OR typeof(betrag_cent) = 'integer'),
        PRIMARY KEY (jahr, einheit_id)
      );

      CREATE TABLE erhaltungsruecklage_verbrauchsverteilung (
        jahr INTEGER PRIMARY KEY REFERENCES wirtschaftsperiode (jahr),
        masseinheit TEXT NOT NULL,
        dezimalstellen INTEGER NOT NULL CHECK (dezimalstellen BETWEEN 0 AND 6)
      );

      CREATE TABLE erhaltungsruecklage_verbrauchsmenge (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        menge INTEGER CHECK (menge IS NULL OR (typeof(menge) = 'integer' AND menge >= 0)),
        PRIMARY KEY (jahr, einheit_id)
      );
    `,
  },
  {
    version: 29,
    name: 'optionaler-vermietungsbereich',
    sql: `
      -- Die optionale Navigation ist eine Oberflächeneinstellung. Vorhandene
      -- Mietverhältnisse bleiben erreichbar; eine bisher ungenutzte Vermietung
      -- schaltet sich bei der Aktualisierung nicht ungefragt ein.
      CREATE TABLE anwendungseinstellungen (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        vermietungsbereich_aktiv INTEGER NOT NULL CHECK (vermietungsbereich_aktiv IN (0, 1))
      );

      INSERT INTO anwendungseinstellungen (id, vermietungsbereich_aktiv)
        VALUES (1, CASE WHEN EXISTS (SELECT 1 FROM mietverhaeltnis) THEN 1 ELSE 0 END);
    `,
  },
  {
    version: 30,
    name: 'personenzahl-im-mietverhaeltnis-optional',
    sql: `
      -- Personenzahlen gehören bei neuen Eingaben unmittelbar zur Einheit in
      -- der Gemeinschaft. Alte Mietverhältnisse bleiben ausdrücklich als
      -- Vorschläge verfügbar; neue fehlende Angaben bleiben unbekannt.
      ALTER TABLE mietverhaeltnis ADD COLUMN personenzahl_erfasst INTEGER NOT NULL
        DEFAULT 1 CHECK (personenzahl_erfasst IN (0, 1));
    `,
  },
  {
    version: 31,
    name: 'verbrauchsmengen-je-nutzung',
    sql: `
      -- Die zweite Verteilung gehört in die Vermietung: direkt verbrauchte
      -- Mengen je Nutzung einer Einheit, getrennt nach Jahr und Kostenart.
      -- Die Einheitenkennung bewahrt den Zuordnungskontext, damit ein später geändertes
      -- Mietverhältnis seine alte Menge nicht still auf eine andere Einheit
      -- überträgt. Ziele bleiben ohne Fremdschlüssel erhalten und werden beim
      -- Lesen als verwaist oder widersprüchlich sichtbar.
      CREATE TABLE vermietungs_verbrauchsmenge (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        mietverhaeltnis_id INTEGER,
        ziel_einheit_id INTEGER,
        menge INTEGER CHECK (menge IS NULL OR (typeof(menge) = 'integer' AND menge >= 0)),
        CHECK ((mietverhaeltnis_id IS NOT NULL) <> (ziel_einheit_id IS NOT NULL))
      );

      CREATE UNIQUE INDEX vermietungs_verbrauchsmenge_mietverhaeltnis
        ON vermietungs_verbrauchsmenge (jahr, kostenart_id, mietverhaeltnis_id)
        WHERE mietverhaeltnis_id IS NOT NULL;
      CREATE UNIQUE INDEX vermietungs_verbrauchsmenge_einheit
        ON vermietungs_verbrauchsmenge (jahr, kostenart_id, ziel_einheit_id)
        WHERE ziel_einheit_id IS NOT NULL;
      CREATE INDEX vermietungs_verbrauchsmenge_zuordnung
        ON vermietungs_verbrauchsmenge (jahr, kostenart_id, einheit_id);
    `,
  },
  {
    version: 32,
    name: 'betriebskosten-ausgabestaende',
    sql: `
      -- Jede Betriebskostenabrechnung erhält einen kleinen, nummerierten
      -- Ausgabestand. Das JSON friert die verwendeten Zahlen und Mengen ein;
      -- Layout, Briefkopf und Drucktag bleiben wie bei anderen Dokumenten
      -- außerhalb dieses Stands. Ein späterer Druck kann damit entweder den
      -- gespeicherten Stand wiedergeben oder bei geänderten Eingaben einen
      -- neuen Stand erzeugen.
      CREATE TABLE betriebskosten_ausgabestand (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER NOT NULL,
        nummer INTEGER NOT NULL CHECK (nummer >= 1),
        fassung INTEGER NOT NULL CHECK (fassung >= 1),
        erstellt_am TEXT NOT NULL,
        zahlen TEXT NOT NULL,
        PRIMARY KEY (jahr, mietverhaeltnis_id, nummer)
      );
    `,
  },
  {
    version: 33,
    name: 'externe-betraege-je-nutzung',
    sql: `
      -- Bereits fertig ermittelte Beträge einer allgemeinen Kostenposition
      -- können je Nutzung übernommen werden. Quelle, Einheit und Kostenart
      -- bleiben zusammen sichtbar; Beträge ohne eindeutiges Ziel werden nicht
      -- still auf eine andere Position übertragen.
      CREATE TABLE vermietungs_externe_position (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        quelle TEXT NOT NULL DEFAULT '',
        alte_heizkosten_uebernommen INTEGER NOT NULL DEFAULT 0
          CHECK (alte_heizkosten_uebernommen IN (0, 1)),
        PRIMARY KEY (jahr, kostenart_id, einheit_id)
      );

      CREATE TABLE vermietungs_externer_betrag (
        jahr INTEGER NOT NULL,
        kostenart_id INTEGER NOT NULL,
        einheit_id INTEGER NOT NULL,
        mietverhaeltnis_id INTEGER,
        ziel_einheit_id INTEGER,
        betrag_cent INTEGER CHECK (betrag_cent IS NULL OR typeof(betrag_cent) = 'integer'),
        CHECK ((mietverhaeltnis_id IS NOT NULL) <> (ziel_einheit_id IS NOT NULL)),
        FOREIGN KEY (jahr, kostenart_id, einheit_id)
          REFERENCES vermietungs_externe_position (jahr, kostenart_id, einheit_id)
          ON DELETE CASCADE
      );

      CREATE UNIQUE INDEX vermietungs_externer_betrag_mietverhaeltnis
        ON vermietungs_externer_betrag (jahr, kostenart_id, einheit_id, mietverhaeltnis_id)
        WHERE mietverhaeltnis_id IS NOT NULL;
      CREATE UNIQUE INDEX vermietungs_externer_betrag_einheit
        ON vermietungs_externer_betrag (jahr, kostenart_id, einheit_id, ziel_einheit_id)
        WHERE ziel_einheit_id IS NOT NULL;

      -- Ein alter Heizkostenbetrag bekommt erst durch eine ausdrückliche
      -- Entscheidung seine neue allgemeine Kostenposition. Die alte Tabelle
      -- bleibt unverändert erhalten und weiterhin lesbar.
      CREATE TABLE vermietungs_heizkosten_uebernahme (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id),
        kostenart_id INTEGER NOT NULL,
        PRIMARY KEY (jahr, einheit_id)
      );
    `,
  },
  {
    version: 34,
    name: 'anfangsbestand-beim-bankkonto',
    sql: `
      ALTER TABLE bankkonto ADD COLUMN anfangsbestand_cent INTEGER
        CHECK (anfangsbestand_cent IS NULL OR typeof(anfangsbestand_cent) = 'integer');
      ALTER TABLE bankkonto ADD COLUMN anfangsjahr INTEGER
        CHECK (anfangsjahr IS NULL OR typeof(anfangsjahr) = 'integer');

      -- Den neuesten bekannten Anfangsbestand als Kontobasis übernehmen. Wenn
      -- nur ein Kontoauszugs-Endbestand vorliegt, beginnt die Basis im Folgejahr.
      UPDATE bankkonto SET
        anfangsbestand_cent = COALESCE(
          (SELECT anfangsbestand_cent FROM jahreskontostand
           WHERE bankkonto_id = bankkonto.id AND anfangsbestand_cent IS NOT NULL
           ORDER BY jahr DESC LIMIT 1),
          (SELECT endbestand_cent FROM jahreskontostand
           WHERE bankkonto_id = bankkonto.id AND endbestand_cent IS NOT NULL
           ORDER BY jahr DESC LIMIT 1)
        ),
        anfangsjahr = COALESCE(
          (SELECT jahr FROM jahreskontostand
           WHERE bankkonto_id = bankkonto.id AND anfangsbestand_cent IS NOT NULL
           ORDER BY jahr DESC LIMIT 1),
          (SELECT jahr + 1 FROM jahreskontostand
           WHERE bankkonto_id = bankkonto.id AND endbestand_cent IS NOT NULL
           ORDER BY jahr DESC LIMIT 1)
        );
    `,
  },
  {
    version: 35,
    name: 'neuester-bekannter-kontostand-als-basis',
    sql: `
      -- Ein Endbestand gilt als Basis des Folgejahrs. Wähle die Basis mit dem
      -- spätesten Jahr; bei gleichem Basisjahr hat der Anfangsbestand Vorrang.
      UPDATE bankkonto SET
        anfangsbestand_cent = CASE
          WHEN COALESCE((SELECT MAX(jahr) FROM jahreskontostand
                         WHERE bankkonto_id = bankkonto.id AND endbestand_cent IS NOT NULL), -1) + 1
             > COALESCE((SELECT MAX(jahr) FROM jahreskontostand
                         WHERE bankkonto_id = bankkonto.id AND anfangsbestand_cent IS NOT NULL), -1)
          THEN (SELECT endbestand_cent FROM jahreskontostand
                WHERE bankkonto_id = bankkonto.id AND endbestand_cent IS NOT NULL
                ORDER BY jahr DESC LIMIT 1)
          ELSE (SELECT anfangsbestand_cent FROM jahreskontostand
                WHERE bankkonto_id = bankkonto.id AND anfangsbestand_cent IS NOT NULL
                ORDER BY jahr DESC LIMIT 1)
        END,
        anfangsjahr = CASE
          WHEN COALESCE((SELECT MAX(jahr) FROM jahreskontostand
                         WHERE bankkonto_id = bankkonto.id AND endbestand_cent IS NOT NULL), -1) + 1
             > COALESCE((SELECT MAX(jahr) FROM jahreskontostand
                         WHERE bankkonto_id = bankkonto.id AND anfangsbestand_cent IS NOT NULL), -1)
          THEN (SELECT jahr + 1 FROM jahreskontostand
                WHERE bankkonto_id = bankkonto.id AND endbestand_cent IS NOT NULL
                ORDER BY jahr DESC LIMIT 1)
          ELSE (SELECT jahr FROM jahreskontostand
                WHERE bankkonto_id = bankkonto.id AND anfangsbestand_cent IS NOT NULL
                ORDER BY jahr DESC LIMIT 1)
        END;
    `,
  },
  {
    version: 36,
    name: 'wirtschaftsplan-monatswerte-je-einheit',
    sql: `
      -- Die bisherige Monatsrate und die geplante monatliche Rücklage gehören
      -- zu einer Einheit und einer Wirtschaftsperiode. Sie sind Planwerte,
      -- keine tatsächlichen Zahlungseingänge.
      CREATE TABLE wirtschaftsplan_einheit (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id) ON DELETE CASCADE,
        bisheriger_vorschuss_monatlich_cent INTEGER NOT NULL CHECK (bisheriger_vorschuss_monatlich_cent >= 0),
        ruecklagen_monatlich_cent INTEGER NOT NULL CHECK (ruecklagen_monatlich_cent >= 0),
        PRIMARY KEY (jahr, einheit_id)
      ) WITHOUT ROWID, STRICT;
    `,
  },
  {
    version: 37,
    name: 'wirtschaftsplan-jahresruecklage',
    sql: `
      -- Die bisherigen Monatsbeträge werden zu einer Jahressumme zusammengefasst.
      CREATE TABLE wirtschaftsplan_ruecklage_jahr (
        jahr INTEGER PRIMARY KEY REFERENCES wirtschaftsperiode (jahr),
        betrag_cent INTEGER NOT NULL CHECK (
          typeof(betrag_cent) = 'integer' AND betrag_cent >= 0
        )
      ) WITHOUT ROWID, STRICT;

      INSERT INTO wirtschaftsplan_ruecklage_jahr (jahr, betrag_cent)
      SELECT jahr, SUM(ruecklagen_monatlich_cent) * 12
      FROM wirtschaftsplan_einheit
      GROUP BY jahr;

      -- Die Einheitszeilen behalten nur noch die bisherige Monatsrate. Die
      -- geplante Rücklage steht einmal je Wirtschaftsperiode oben.
      CREATE TABLE wirtschaftsplan_einheit_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        einheit_id INTEGER NOT NULL REFERENCES einheit (id) ON DELETE CASCADE,
        bisheriger_vorschuss_monatlich_cent INTEGER NOT NULL CHECK (
          typeof(bisheriger_vorschuss_monatlich_cent) = 'integer'
          AND bisheriger_vorschuss_monatlich_cent >= 0
        ),
        PRIMARY KEY (jahr, einheit_id)
      ) WITHOUT ROWID, STRICT;

      INSERT INTO wirtschaftsplan_einheit_neu (
        jahr, einheit_id, bisheriger_vorschuss_monatlich_cent
      )
      SELECT jahr, einheit_id, bisheriger_vorschuss_monatlich_cent
      FROM wirtschaftsplan_einheit;

      DROP TABLE wirtschaftsplan_einheit;
      ALTER TABLE wirtschaftsplan_einheit_neu RENAME TO wirtschaftsplan_einheit;
    `,
  },
  {
    version: 38,
    name: 'wirtschaftsplan-bisheriger-vorschuss-gesamt',
    sql: `
      -- Die bisherige Monatsrate wird einmal je Periode erfasst und mit
      -- einem automatisch berechenbaren Umlageschlüssel auf Einheiten verteilt.
      CREATE TABLE wirtschaftsplan_vorschuss_vorperiode (
        jahr INTEGER PRIMARY KEY REFERENCES wirtschaftsperiode (jahr),
        betrag_cent INTEGER CHECK (
          betrag_cent IS NULL OR (typeof(betrag_cent) = 'integer' AND betrag_cent >= 0)
        ),
        umlageschluessel TEXT CHECK (
          umlageschluessel IS NULL OR umlageschluessel IN (
            'wohnflaeche', 'einheitenzahl', 'personenzahl', 'miteigentumsanteil'
          )
        )
      ) WITHOUT ROWID, STRICT;
    `,
  },
  {
    version: 39,
    name: 'wirtschaftsplan-bisheriger-vorschuss-gesamt-verworfen',
    sql: 'DROP TABLE IF EXISTS wirtschaftsplan_vorschuss_vorperiode;',
  },
  {
    version: 40,
    name: 'wirtschaftsplan-ruecklage-vorjahr',
    sql: `
      CREATE TABLE wirtschaftsplan_ruecklage_vorjahr (
        jahr INTEGER PRIMARY KEY REFERENCES wirtschaftsperiode (jahr),
        betrag_cent INTEGER CHECK (
          betrag_cent IS NULL OR (typeof(betrag_cent) = 'integer' AND betrag_cent >= 0)
        ),
        umlageschluessel TEXT CHECK (
          umlageschluessel IS NULL OR umlageschluessel IN (
            'wohnflaeche', 'einheitenzahl', 'personenzahl', 'miteigentumsanteil'
          )
        )
      ) WITHOUT ROWID, STRICT;
    `,
  },
  {
    version: 41,
    name: 'wirtschaftsplan-ruecklage-vorjahr-bestand',
    sql: `
      INSERT OR IGNORE INTO wirtschaftsplan_ruecklage_vorjahr (
        jahr, betrag_cent, umlageschluessel
      )
      SELECT periode.jahr, vorjahr.betrag_cent,
        CASE WHEN schluessel.typ IN (
          'wohnflaeche', 'einheitenzahl', 'personenzahl', 'miteigentumsanteil'
        ) THEN schluessel.typ ELSE NULL END
      FROM wirtschaftsperiode AS periode
      JOIN wirtschaftsplan_ruecklage_jahr AS vorjahr
        ON vorjahr.jahr = (
          SELECT MAX(jahr) FROM wirtschaftsperiode WHERE jahr < periode.jahr
        )
      LEFT JOIN erhaltungsruecklage_umlageschluessel AS schluessel
        ON schluessel.jahr = vorjahr.jahr;
    `,
  },
  {
    version: 42,
    name: 'wirtschaftsplan-betraege-mit-vorzeichen',
    sql: `
      CREATE TABLE geplante_kosten_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id) ON DELETE CASCADE,
        betrag_cent INTEGER NOT NULL CHECK (typeof(betrag_cent) = 'integer'),
        PRIMARY KEY (jahr, kostenart_id)
      );
      INSERT INTO geplante_kosten_neu SELECT jahr, kostenart_id, betrag_cent FROM geplante_kosten;
      DROP TABLE geplante_kosten;
      ALTER TABLE geplante_kosten_neu RENAME TO geplante_kosten;
    `,
  },
  {
    version: 43,
    name: 'betriebskosten-ausgabestand-ohne-gemeinschaftsfassung',
    sql: `
      CREATE TABLE betriebskosten_ausgabestand_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER NOT NULL,
        nummer INTEGER NOT NULL CHECK (nummer >= 1),
        fassung INTEGER CHECK (fassung IS NULL OR fassung >= 1),
        erstellt_am TEXT NOT NULL,
        zahlen TEXT NOT NULL,
        PRIMARY KEY (jahr, mietverhaeltnis_id, nummer)
      );
      INSERT INTO betriebskosten_ausgabestand_neu SELECT * FROM betriebskosten_ausgabestand;
      DROP TABLE betriebskosten_ausgabestand;
      ALTER TABLE betriebskosten_ausgabestand_neu RENAME TO betriebskosten_ausgabestand;
    `,
  },
  {
    version: 44,
    name: 'betriebskosten-ausgabestand-ohne-fassung',
    sql: `
      CREATE TABLE betriebskosten_ausgabestand_neu (
        jahr INTEGER NOT NULL REFERENCES wirtschaftsperiode (jahr),
        mietverhaeltnis_id INTEGER NOT NULL,
        nummer INTEGER NOT NULL CHECK (nummer >= 1),
        erstellt_am TEXT NOT NULL,
        zahlen TEXT NOT NULL,
        PRIMARY KEY (jahr, mietverhaeltnis_id, nummer)
      );
      INSERT INTO betriebskosten_ausgabestand_neu (
        jahr, mietverhaeltnis_id, nummer, erstellt_am, zahlen
      ) SELECT jahr, mietverhaeltnis_id, nummer, erstellt_am, zahlen
        FROM betriebskosten_ausgabestand;
      DROP TABLE betriebskosten_ausgabestand;
      ALTER TABLE betriebskosten_ausgabestand_neu RENAME TO betriebskosten_ausgabestand;
    `,
  },
]
