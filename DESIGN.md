---
name: Hausverwaltung
description: Ein-Personen-Werkzeug für die Selbstverwaltung einer verwalterlosen WEG — Abrechnung, kein Auftritt.
colors:
  grund: "#f6f7f9"
  flaeche: "#ffffff"
  rand: "#e3e6ea"
  rand-kraeftig: "#cbd1d9"
  schrift: "#1b1f24"
  schrift-leise: "#616b76"
  akzent: "#2f5fd0"
  akzent-dunkel: "#24499f"
  akzent-leise: "#eef2fc"
  warnung: "#a8341f"
  warnung-leise: "#fdf1ee"
typography:
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "15px"
    lineHeight: 1.55
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 650
    letterSpacing: "-0.01em"
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    letterSpacing: "0.03em"
rounded:
  klein: "0.3rem"
  md: "0.5rem"
spacing:
  xs: "0.3rem"
  sm: "0.5rem"
  md: "0.9rem"
  lg: "1.25rem"
  xl: "2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.akzent}"
    textColor: "#ffffff"
    rounded: "{rounded.klein}"
    padding: "0.45rem 0.9rem"
  button-primary-hover:
    backgroundColor: "{colors.akzent-dunkel}"
  button-secondary:
    backgroundColor: "{colors.flaeche}"
    textColor: "{colors.schrift}"
    rounded: "{rounded.klein}"
    padding: "0.45rem 0.9rem"
  button-secondary-hover:
    backgroundColor: "{colors.grund}"
  card:
    backgroundColor: "{colors.flaeche}"
    rounded: "{rounded.md}"
    padding: "1.25rem"
  input:
    backgroundColor: "{colors.flaeche}"
    textColor: "{colors.schrift}"
    rounded: "{rounded.klein}"
    padding: "0.5rem 0.65rem"
---

# Design System: Hausverwaltung

## Overview

**Creative North Star: "Das Kontobuch, nicht der Prospekt"**

Diese Oberfläche stellt sich nicht aus — sie führt Buch. Ein Eigentümer verwaltet seine WEG allein,
lokal, ohne Verwalter; die Software ist Werkzeug für eine wiederkehrende, verantwortliche Aufgabe,
kein Produkt, das um Aufmerksamkeit wirbt. Jede Gestaltungsentscheidung ist im Code selbst begründet
(siehe die Kommentare in `stil.css`), und diese Begründungen sind die eigentliche Designsprache:
Farbe ist knapp, damit die eine rote Warnung auffällt, wenn Miteigentumsanteile nicht aufgehen;
Zustand trägt immer Form *und* Text, nie Farbe allein; Feldbreiten sind Aussagen darüber, was
hineingehört.

Die Abrechnung endet auf Papier — die Bildschirmansicht widerspricht dem Papier deshalb nicht: feste
helle Darstellung, kein Dark Mode, keine dekorative Tiefe. Karten liegen auf, sie schweben nicht.

**Key Characteristics:**
- Eine einzige Akzentfarbe, sparsam eingesetzt — nicht aus Zurückhaltung, sondern damit Seltenheit
  selbst die Aufmerksamkeit trägt.
- Jeder farbige Zustand ist redundant kodiert (Text, Form, Symbol) — nie Farbe allein.
- Tabellen sind das zentrale Element, nicht Karten mit Illustration: Beträge stehen spaltengleich
  (`font-variant-numeric: tabular-nums`).
- Flach, papiernah, ohne Bewegung als Selbstzweck.

## Colors

Fast monochrom: ein kühles Grau trägt die Fläche, eine einzige blaue Akzentfarbe trägt Handlung und
aktiven Zustand, ein gedecktes Rot trägt ausschließlich Warnung.

### Primary
- **Kräftiges Blau** (`#2f5fd0`, dunkel `#24499f`, leise `#eef2fc`): Die einzige Akzentfarbe der
  Anwendung. Trägt genau eine Handlung je Ansicht (`button.haupt`, den primären Formular-Submit),
  den aktiven Navigationspunkt und den „ja"-Zustandspunkt. Erscheint sonst nirgends — ihre Seltenheit
  ist die Voraussetzung dafür, dass die rote Warnung auffällt.

### Neutral
- **Grund** (`#f6f7f9`): Seitenhintergrund, leicht ins Kühle gezogen, damit Weiß nicht kalt wirkt.
- **Fläche** (`#ffffff`): Karten, Formularfelder, Navigationsleiste, Fenster.
- **Rand** (`#e3e6ea`): Standardtrennlinien und -umrandungen.
- **Rand, kräftig** (`#cbd1d9`): Eingabefeld-Rahmen und die kräftigere Linie unter einer Tabellensumme.
- **Schrift** (`#1b1f24`): Lauftext und Überschriften.
- **Schrift, leise** (`#616b76`): Nebentexte, inaktive Navigation, Tabellenkopf, Feldbeschriftung.

### Named Rules
**The One Accent Rule.** Genau eine Handlung je Ansicht trägt die Akzentfarbe — die, die den
Vorgang abschließt. Alles andere ist Grau.

**The No Color Alone Rule.** Jeder farbige Zustand trägt zusätzlich Text oder Form. Der
Zustandspunkt (`.zustand`) ist immer ein Kreis mit Rand; nur sein „ja"-Zustand füllt sich blau. Ein
ungültiges Feld bekommt roten Rand *und* eine Fehlermeldung darunter, nie nur die Farbe.

## Typography

**Body Font:** system-ui, -apple-system, 'Segoe UI', sans-serif (Systemschrift, keine geladene
Webfont)

**Character:** Eine einzige Systemschriftfamilie für den gesamten Text; Hierarchie entsteht über
Größe, Gewicht und Buchstabenabstand, nicht über einen zweiten Schriftcharakter.

### Hierarchy
- **Title** (650, 1.5rem, letter-spacing -0.01em): Seitentitel (`h1`), genau einer je Ansicht.
- **Subtitle** (600, 1rem): Fenstertitel (`h2` im Dialog), Tabellenüberschrift (`caption`).
- **Body** (400, 15px / 0.9rem in Tabellen, line-height 1.55): Lauftext, Tabellenzellen.
- **Label** (600, 0.8rem, letter-spacing 0.03em, GROSSBUCHSTABEN): Fieldset-Legenden und
  Tabellenkopfzeilen — leise eingefärbt, damit sie führen, ohne vorzutreten.
- **Nebensatz** (400, 0.8–0.9rem, `--schrift-leise`): Erklärender Satz unter einem Seitentitel oder
  unter einem Tabellenfeld.

Zahlen laufen durchweg tabellarisch (`font-variant-numeric: tabular-nums`), damit Beträge
untereinander ausgerichtet stehen.

### Named Rules
**The Field Width Rule.** Die Breite eines Eingabefelds ist eine Aussage darüber, was hineingehört
— ein `mittel`-Feld (max. 15rem) für kurze Namen, ein `kurz`-Feld (max. 8rem) für eine Postleitzahl
oder Zahl; kein Feld läuft ohne Grund über die halbe Seite.

## Layout

Feste zweispaltige Struktur: eine 15rem breite Seitenleiste links (`--seitenleiste`), der Inhalt
rechts, `main` begrenzt auf 64rem (breit genug für die siebenspaltige Buchungstabelle). Unter
48rem Fensterbreite legt sich die Leiste nach oben und wird zur horizontalen Zeile; die
Wortmarken-Unterzeile verschwindet, um Platz zu sparen.

Vertikaler Rhythmus über Karten und Formulare: aufeinanderfolgende `.karte`- oder `form`-Elemente
erhalten `1.25rem` Abstand. Ein Filter liegt in einer eigenen Karte über der zu filternden Tabelle,
nie in einem eingeklappten Fenster — er engt ein, was darunter steht, und muss deshalb sichtbar
bleiben.

## Elevation & Depth

Flach bei Ruhe, minimale Erhebung nur zur Trennung von Fläche und Grund — keine schwebenden Karten,
keine dekorativen Schatten. Karten *liegen* auf der Seite, sie schweben nicht.

### Shadow Vocabulary
- **Erhebung** (`0 1px 2px rgb(16 24 40 / 6%), 0 1px 3px rgb(16 24 40 / 4%)`): Karten und
  Fieldsets — knapp genug, um Papier nicht zu widersprechen.
- **Fenstertiefe** (`0 10px 15px -3px rgb(16 24 40 / 10%), 0 4px 6px -4px rgb(16 24 40 / 10%)`):
  Ausschließlich das `dialog`-Fenster, das über der Seite liegt und dafür sichtbar abgehoben sein
  muss; Backdrop `rgb(16 24 40 / 35%)`.

### Named Rules
**The Cards Rest Rule.** Karten liegen auf, sie schweben nicht — Erhebung ist minimal und
strukturell, nicht ambient.

## Shapes

Zwei Radiusstufen: `0.5rem` für Karten, Fieldsets und das Fenster; `0.3rem` (klein) für Knöpfe,
Eingabefelder und den Zustandspunkt-Rand. Keine spitzen Ecken, keine sichtbar runden — Formsprache
bleibt zurückhaltend und einheitlich.

## Components

### Buttons
- **Shape:** klein gerundet (0.3rem)
- **Standard:** weiße Fläche, kräftiger grauer Rand (`--rand-kraeftig`), dunkle Schrift — die
  neutrale Handlung.
- **Primary (`.haupt`):** Akzentblau gefüllt, weiße Schrift, dunkleres Blau bei Hover. Genau ein
  `.haupt`-Knopf je Formular — der, der den Vorgang abschließt.
- **Leise (`.leise`):** kleiner, ohne Rahmen betont, gedämpfte Schrift, dunkler bei Hover — für
  Nebenhandlungen wie „Schließen" im Fenster.
- **Deaktiviert:** 45% Deckkraft, Cursor „nicht erlaubt", Hoverzustand hebt sich nicht auf.
- **Als Link (`a.knopf`):** sieht wie ein Knopf aus, bleibt aber ein `<a>` — für Ziele außerhalb der
  Anwendung (ein vom Browser angezeigtes PDF), damit Kontextmenü und mittlerer Klick funktionieren.

### Cards / Containers
- **Corner Style:** 0.5rem
- **Background:** Fläche (`#ffffff`) auf Grund (`#f6f7f9`)
- **Shadow Strategy:** siehe Elevation & Depth, „Erhebung"
- **Border:** 1px, `--rand`
- **Overflow:** horizontal scrollbar (`overflow-x: auto`) statt eine Tabellenspalte abzuschneiden.

### Inputs / Fields
- **Style:** weiße Fläche, 1px kräftiger Rand, 0.3rem Radius, `box-sizing: border-box` (Rahmen und
  Innenabstand zählen zur Breite, damit `input` und `select` in einer Filterreihe gleich breit
  ausfallen).
- **Focus:** durchgängiger 2px-Fokusring in der Akzentfarbe mit 2px Abstand (`:focus-visible`,
  seitenweit einheitlich, nie nur Farbe ohne Kontur).
- **Error:** roter Rand *und* rosafarbener Hintergrund (`aria-invalid`) *und* eine Fehlermeldung als
  `.feldmeldung`-Text darunter — nie nur eines davon. `.feldmeldung` ist bewusst schlicht (kleine
  Schrift, Warnfarbe, keine Fläche): sie gehört zu genau diesem einen Feld, das schon rot umrandet
  ist. `.abweichung` (Fläche, linker Akzentrand) bleibt der ganzen Aktion vorbehalten — einem
  Dialog-Banner oder einer Seitenmeldung, die eine Aktion und nicht ein einzelnes Feld betrifft.
- **Breitenstufen:** `kurz` (8rem) für kurze Zahlen/Codes, `mittel` (15rem) für Namen, sonst bis
  26rem Maximalbreite.

### Navigation
Feste linke Leiste, weiße Fläche, rechter Rand als Trennlinie. Inaktive Punkte: transparent,
gedämpfte Schrift; Hover: `--grund`-Hintergrund, dunklere Schrift; aktiver Punkt: Akzent-leise
Hintergrund (`#eef2fc`), akzentdunkle Schrift (`#24499f`), *und* Fettschrift — Zustand ist damit
auch ohne Farbwahrnehmung lesbar. Unter 48rem wird die Leiste zur horizontalen Zeile oben.

### Zustandspunkt (Signature Component)
Ein kleiner Kreis vor einem Statuswort (`.zustand`): Rand in `--rand-kraeftig`, ungefüllt im
Normalfall, blau gefüllt und blau umrandet im „ja"-Zustand. Trägt Ja/Nein-Zustände
(umlagefähig, umlagerelevant) mit Form statt ausschließlich Farbe.

### Dialog (Signature Component)
Baut auf dem nativen `<dialog>`-Element statt einem nachgebauten Overlay — Fokusfalle, Escape,
Hintergrund-Abdunklung kommen vom Browser. Kopfzeile trägt Titel und einen `.leise`-Schließen-Knopf,
getrennt vom Inhalt durch eine Randlinie; ein Formularhinweis (`.abweichung`) erscheint im Fenster
selbst, nie auf der Seite dahinter.

## Do's and Don'ts

### Do:
- **Do** genau eine Handlung je Ansicht mit `button.haupt` (Akzentfarbe) auszeichnen — die, die den
  Vorgang abschließt.
- **Do** jeden farbigen Zustand redundant mit Text oder Form kodieren.
- **Do** Feldbreiten als Aussage über den erwarteten Inhalt wählen (`kurz`/`mittel`/Standard).
- **Do** native Elemente nutzen, wo der Browser sie mitbringt (`<dialog>`, `<input type="date">`)
  statt sie nachzubauen.
- **Do** Zahlen mit `tabular-nums` spaltengleich setzen.

### Don't:
- **Don't** eine zweite Akzentfarbe einführen — die Seltenheit der einen ist der Punkt.
- **Don't** Zustand ausschließlich über Farbe vermitteln.
- **Don't** Karten schweben lassen oder dekorative Schatten hinzufügen — Erhebung ist strukturell,
  nicht ambient.
- **Don't** einen Dark Mode oder eine zweite Bildschirmdarstellung einführen — die Ansicht soll dem
  gedruckten Ergebnis nicht widersprechen.
- **Don't** Formularfelder breiter machen, als ihr Inhalt es rechtfertigt.
