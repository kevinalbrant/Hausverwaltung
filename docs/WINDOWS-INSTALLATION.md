# Hausverwaltung unter Windows 11 installieren

Die Windows-App läuft auf Windows 11 mit einem x64-Prozessor (Intel oder AMD). Windows auf ARM wird derzeit nicht unterstützt.

## Installation und Update

1. Öffne die [aktuelle GitHub-Veröffentlichung](https://github.com/kevinalbrant/Hausverwaltung/releases/latest) und lade **Hausverwaltung-Windows-x64-Setup.exe** herunter.
2. Beende Hausverwaltung vollständig, wenn sie bereits läuft.
3. Starte die Setup-Datei. Sie installiert Hausverwaltung für dein Windows-Benutzerkonto, benötigt keine Administratorrechte und legt einen Eintrag im Startmenü an.
4. Öffne **Hausverwaltung** über das Startmenü.

Der Installer ist nicht signiert. Windows kann deshalb beim Herunterladen oder Öffnen eine Sicherheitsmeldung anzeigen. Lade die Datei nur aus der verlinkten GitHub-Veröffentlichung herunter und prüfe, dass sie **Hausverwaltung-Windows-x64-Setup.exe** heißt. Windows Smart App Control kann die Ausführung unsignierter Apps zusätzlich blockieren.

Ein Update wird mit derselben App-Identität installiert und verwendet weiter den Datenordner `%APPDATA%\Hausverwaltung`. Bei vorhandener Datenbank startet die App direkt mit diesem Bestand; die Einrichtung zur Auswahl einer Datenbank erscheint dann nicht.

Beim ersten Start nach einem Update erstellt die App vor der ersten ausstehenden Datenbankmigration eine geprüfte Sicherung und führt die Migrationen automatisch aus. Je nach Datenbestand kann dieser Start länger dauern. Schließe die App währenddessen nicht. Ein weiterer Start führt dieselben Migrationen nicht erneut aus.

## Erster Start und Mac-Daten übernehmen

Wenn noch keine Datenbank im Windows-Datenordner liegt, kannst du **Leer starten** wählen oder über **Datenbank auswählen …** eine bestehende SQLite-Datei übernehmen. Das funktioniert auch mit einer Sicherung deiner Mac-Datenbank. Die App erstellt eine eigene Kopie und verändert die ausgewählte Quelldatei nicht.

Die Windows-App speichert ihre Daten in `%APPDATA%\Hausverwaltung\hausverwaltung.sqlite`. Das entspricht in der Regel `C:\Users\<Benutzername>\AppData\Roaming\Hausverwaltung\hausverwaltung.sqlite`.

## Neue Eingaben im Jahresablauf

1. Unter **Rechnungen** erfasst du Betrag, Kostenart und Zuordnungsjahr. Ein bekannter Zahlungstag bleibt ein eigenes Datum und kann in ein anderes Jahr fallen.
2. Unter **Verteilung** wählst du für jede Kostenart und jedes Jahr den passenden Umlageschlüssel. Bei Verbrauch gibst du Maßeinheit und Mengen an. Vorhandene relative Gewichte bleiben Gewichte; sie werden nicht als Eurobeträge gelesen.
3. Unter **Mieter & Zeiträume** erfasst du Personenänderungen ab ihrem Gültigkeitstag. Dieser Bereich ist optional. Wenn du vermietest, kannst du den Vermietungsbereich dort aktivieren und Mietzeiträume sowie Verbrauch je Nutzung pflegen; danach steht **Betriebskosten** in der Navigation bereit.
4. Unter **Vorschüsse** ordnest du tatsächliche Zahlungen dem passenden Jahr und Monat zu. Bestätigte Monatszahlungen eines Eigentümers lassen sich gemeinsam erfassen.
5. Unter **Jahresabrechnung** prüfst du Jahreskontostände, erfasst die jährliche Rücklagenzuführung mit ihrem Schlüssel und kontrollierst den Entwurf. Nach dem Abschluss bleiben die Zahlen unverändert. Eine Korrektur beginnt mit **Periode öffnen …** und einer Begründung; der nächste Abschluss erzeugt eine neue Fassung.
6. Aus der abgeschlossenen Fassung kannst du Gesamt- und Einzelabrechnungen sowie den Wirtschaftsplan ausgeben. Die Betriebskostenabrechnung wird im optionalen Vermietungsbereich für ein abgeschlossenes Jahr erstellt.

## Sichern und wiederherstellen

Beende Hausverwaltung vollständig und kopiere die Datei `hausverwaltung.sqlite` aus `%APPDATA%\Hausverwaltung` an einen sicheren Ort. Beim ersten Start nach einem Update legt die App bei ausstehenden Migrationen zusätzlich eine geprüfte Datei nach dem Muster `hausverwaltung.sqlite.vor-migration-<alt>-auf-<neu>.sqlite` im selben Ordner an. Behalte eigene Sicherungen unabhängig davon.

Zum Wiederherstellen beendest du Hausverwaltung, benennst die aktuelle `hausverwaltung.sqlite` im Datenordner um und kopierst die gewünschte Sicherung dorthin. Die Kopie muss wieder `hausverwaltung.sqlite` heißen. Beim nächsten Start verwendet die App diese Datei und wendet gegebenenfalls noch ausstehende Migrationen darauf an. Die Quelldatei der Sicherung bleibt unverändert.

## Deinstallation

Bei der Deinstallation über **Einstellungen → Apps → Installierte Apps** bleibt die Datenbank erhalten. Wenn du sie ebenfalls löschen möchtest, entferne anschließend den Ordner `%APPDATA%\Hausverwaltung`.
