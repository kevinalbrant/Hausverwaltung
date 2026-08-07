# 12 — Eigentümerwechsel

**What to build:** Verkauft ein Eigentümer seine Einheit, erfasst die verwaltende Person den Wechsel mit Stichtag. Ab dann ist der neue Eigentümer Adressat von Wirtschaftsplan und Jahresabrechnung. Bereits abgeschlossene Fassungen behalten jedoch ihren **damaligen** Adressaten — eine Abrechnung für 2026 ist an den Eigentümer gerichtet, dem die Einheit 2026 gehörte, auch wenn sie 2028 nachgedruckt wird.

Die Zuordnung Einheit↔Eigentümer wird deshalb datiert geführt, nicht als einfaches Feld an der Einheit.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Ein Eigentümerwechsel ist je Einheit mit Stichtag erfassbar
- [ ] Die Zuordnung Einheit↔Eigentümer ist historisiert und für jeden Zeitpunkt abfragbar
- [ ] Aktuelle Ansichten und neue Abrechnungen verwenden den zum Periodenende zuständigen Eigentümer
- [ ] Der Nachdruck einer abgeschlossenen Fassung nennt den damaligen Eigentümer, nicht den heutigen
- [ ] Ein Test deckt ab: Wechsel mitten in einer Periode, danach Abschluss, danach erneuter Wechsel, danach Nachdruck der alten Fassung
