# Lokale Web-App mit SQLite, kein Hosting

Die Anwendung läuft auf dem Rechner der verwaltenden Person und wird im Browser bedient; die Daten liegen in einer SQLite-Datei daneben. Es gibt keine Anmeldung, keine Benutzerverwaltung und keinen Server. Gewählt wurde das nicht aus Bequemlichkeit, sondern weil das System nach ADR-0003 personenbezogene Daten fremder Mieter enthält — auf einem gehosteten Server würde daraus eine Auftragsverarbeitung mit entsprechenden Pflichten.

## Konsequenzen

- Kein Zugriff von unterwegs und kein Zugriff für andere Eigentümer. Vertretbar, weil die Abrechnung einmal jährlich am Schreibtisch entsteht.
- Backup ist das Kopieren einer Datei; es gibt keine automatische Sicherung. Datenverlust ist ein Bedienungsthema, kein technisches.
- Eine spätere Öffnung nach außen ist kein Deployment-Schritt, sondern zieht Authentifizierung, Rollen und eine datenschutzrechtliche Bewertung nach sich.
