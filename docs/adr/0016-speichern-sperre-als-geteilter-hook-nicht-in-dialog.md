# Speichern-Sperre als geteilter Hook, nicht in `Dialog`

Ein Doppelklick (oder zweimal Enter) auf „Speichern" löst zweimal dieselbe Anfrage aus, weil der
Speichern-Knopf nur an die Feldvollständigkeit gekoppelt ist (`disabled={!vollstaendig}`), nicht an
eine laufende Anfrage — reproduziert u. a. in `BuchungFormular.tsx`, wo das zwei identische
Buchungen erzeugt (siehe `.scratch/qa-testauftrag/2026-09-20-abendtest-ungeschickte-nutzung.md`).
Betroffen sind alle 17 Speicherorte der Oberfläche: 16 Dialog-Formulare sowie
`GemeinschaftFormular` (das einzige Ganzseiten-Formular ohne `<dialog>`).

Die naheliegende Stelle für die Sperre wäre `Dialog.tsx`, weil sie ohnehin schon für jedes
Bearbeitungsfenster zuständig ist. `Dialog` bekommt aber laut eigenem Kommentar nie den
Speichern-Knopf oder die `speichern`-Funktion übergeben — es rendert nur `children` und kennt daher
keine laufende Anfrage. Die Sperre dort zu verankern hieße, den Zustand erst aus jedem Formular
nach oben durchzureichen, also dieselbe Verdrahtung wie bei einem geteilten Hook, nur über eine
Komponente umgeleitet, deren Aufgabe (siehe deren Kommentar sowie ADR-0015) bewusst reine
Fenster-Mechanik bleibt.

Wir verankern die Sperre stattdessen in einem geteilten Hook (`useSpeichernSperre`), den jedes der
17 Formulare einbindet: Speichern-Knopf und (in Dialog-Formularen) „Abbrechen"/„Schließen" sind
gesperrt, solange die Anfrage läuft, mit sichtbarem Ladezeichen. `Dialog.tsx` bleibt unverändert.

## Considered Options

Sperre in `Dialog.tsx` verankern — hätte die 16 Dialog-Fälle mit einer einzigen Änderung
abgedeckt, aber `GemeinschaftFormular` ohnehin nicht erreicht (kein `Dialog`), und hätte `Dialog`
eine Zuständigkeit gegeben, die ADR-0015 ihm bewusst nicht zuschreibt. Verworfen zugunsten des
geteilten Hooks, der beide Fälle einheitlich abdeckt.

## Konsequenzen

- Jedes neue Formular mit Speichern-Knopf muss `useSpeichernSperre` einbinden; das ist kein
  automatischer Schutz, sondern erfordert eine bewusste Zeile pro Formular.
- In Dialog-Formularen sind „Abbrechen"/„Schließen" während der Anfrage ebenfalls gesperrt, damit
  niemand einen Dialog wegklickt, dessen Antwort noch aussteht.
