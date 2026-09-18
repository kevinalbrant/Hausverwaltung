# 29 — Der Heizkostenzeitraum nennt seine Unterbrechung

**What to build:** Für eine Einheit, die von April bis September vermietet war, steht auf der Heizkostenseite: „Ohne Mietverhältnis · 01.01.2025 bis 31.12.2025 · 182 Tage". Spanne und Tageszahl widersprechen sich für jeden, der die Unterscheidung nicht kennt — und sie ist fein: der **Heizkostenzeitraum** einer Nutzung ist bewusst **kein** Nutzungszeitraum, er zählt für die Einheit nur die Tage der Lücken und deckt damit nicht jeden Tag zwischen seinem ersten und seinem letzten. Das Modell weiß das, die Anzeige schreibt beide in derselben Form.

Nach diesem Ticket sagt der Zeitraum, dass er unterbrochen ist. Die Auskunft kommt aus der **Vermietung**: sie hat die Lücken selbst gezählt und ist die einzige Stelle, die es weiß. Die Oberfläche druckt sie nur noch. Die Alternative — aus Spanne und Tageszahl zurückrechnen — wäre eine zweite, ungeprüfte Fassung derselben Rechnung an einer Stelle, an der niemand nach ihr suchte.

Der Zusatz nennt die Unterbrechung, ohne die Lücken aufzuzählen. Eine Aufzählung lüde dazu ein, je Lücke einen Betrag zu erwarten; die **Tage ohne Mietverhältnis** sind aber eine Nutzung mit einem Betrag, weil der Ablesedienst dem Eigentümer eine Zahl ausweist und nicht eine je Lücke.

Der aussagekräftige Fall für die Prüfung ist die Einheit mit einem Mietverhältnis in der Jahresmitte: eine Nutzung, zwei Lücken, ein Betrag. Eine Einheit, die das ganze Jahr nicht vermietet war, ist nicht unterbrochen; eine, deren Mietverhältnis am 1. Januar beginnt und im Jahr endet, hat genau eine Lücke und ist es ebenfalls nicht.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Der Heizkostenzeitraum einer Nutzung sagt, ob er unterbrochen ist
- [ ] Unterbrochen ist er genau dann, wenn die Tage ohne Mietverhältnis in mehr als einer Lücke liegen
- [ ] Die Oberfläche setzt den Zusatz an die Spanne und zählt die Lücken nicht auf
- [ ] Die Nutzung bleibt eine mit einem Betrag; an der Erfassung ändert sich nichts
- [ ] Die Oberfläche rechnet die Unterbrechung nicht selbst aus
