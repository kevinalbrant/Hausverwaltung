# Code-Review-Nacharbeit

Status: resolved

Entstanden aus `/code-review` gegen den ersten Commit (`937511e`), der den kompletten Aufbau
des Programms über 61 Commits abdeckt. Standards- und Spec-Achse liefen als zwei parallele
Sub-Agenten; die Standards-Achse fand keine harten ADR-Verstöße, nur drei Ermessens-Smells nach
der Fowler-Baseline. Ein vierter ursprünglicher Kandidat (Anschrift-Typ doppelt in
`gemeinschaft/begriffe.ts` und `vermietung/begriffe.ts`) wurde beim Gegenlesen verworfen: der
Docblock in `vermietung/begriffe.ts` begründet die Trennung ausdrücklich mit ADR-0002 — eine
Zusammenlegung wäre keine Bereinigung, sondern der Bruch der dokumentierten Kontextgrenze.

Ein weiterer Fund kam aus einem manuellen Frontend-Rundgang (Chrome) parallel zur Code-Review:
Feldfehler im „Neue Buchung"-Dialog erscheinen sofort beim Öffnen eines leeren Formulars. Auch
das ist in `src/ui/Feld.tsx` als bewusstes Verhalten für `art="name"` dokumentiert (im
Unterschied zu `art="plz"`, das erst nach `onBlur` reagiert) — der Docblock begründet aber nur
Pflichtfeld vs. Formatfeld, nicht Neuanlage vs. Bearbeiten. Nutzer-Entscheidung: das Verhalten für
Neuanlage-Formulare dennoch anzupassen.

## Problem Statement

Drei unabhängige Wartbarkeits- und UX-Befunde aus derselben Review-Sitzung, in einem gemeinsamen
Ordner, weil sie aus derselben Sitzung stammen — nicht, weil sie sich im Code berühren:

1. **`src/server/http.ts`, Funktion `beantworteApi`**: 53 sequentielle
   `if (bereich === … && methode === …)`-Blöcke über ca. 550 Zeilen, jeder mit demselben Skelett
   (Bedingung → Anwendungsaufruf → `sendeJson`). Kein ADR-Verstoß — die Datei begründet sich
   bewusst als „dünner Adapter" — aber ein Repeated-Switch-artiges Muster, das bei jedem neuen
   Endpoint unübersichtlicher wird.
2. **`src/gemeinschaft/begriffe.ts`** (969 Zeilen) bündelt Typen, Validierung und Konstanten für
   praktisch den gesamten Gemeinschaft-Kontext in einer Datei. Entspricht dem in `CONTEXT.md`
   dokumentierten „geteiltes Vokabular"-Ansatz, ist bei diesem Umfang aber ein
   Divergent-Change-Kandidat: unabhängige fachliche Änderungen (z. B. neue Kostenart-Regel vs.
   neue Eigentümer-Regel) fassen künftig dieselbe Datei aus unterschiedlichen Gründen an.
3. **`src/ui/Feld.tsx` / `src/ui/BuchungFormular.tsx`**: Im „Neue Buchung"-Dialog (und anderen
   Neuanlage-Formularen mit `art="name"` bzw. `Zahlenfeld`+`meldungFalls`) erscheinen
   Pflichtfeld-Meldungen (leerer Name, Betrag 0,00 €) sofort beim Öffnen eines frischen, leeren
   Formulars — bevor die Person überhaupt etwas eingegeben hat.

## Solution

**Router**: `beantworteApi` bekommt eine `bereich+methode → Handler`-Dispatch-Tabelle statt der
if-Kette. Verhalten bleibt identisch, nur die Struktur ändert sich.

**`begriffe.ts`**: Aufteilung nach Themen (z. B. Stammdaten-Typen, Kostenart/Umlageschlüssel-Typen,
Validierungsfunktionen), mit Re-Export oder direkten Imports an den Aufrufstellen. Keine
Verhaltensänderung, nur Struktur.

**Feldfehler-Timing**: In einem frisch geöffneten, leeren Neuanlage-Formular zeigen Pflichtfelder
(`art="name"`, `Zahlenfeld` mit `meldungFalls`) ihre Meldung künftig erst nach der ersten
Berührung des jeweiligen Feldes (`onBlur`) — analog zum bestehenden `plz`-Verhalten, pro Feld
einzeln (nicht formularweit). Bearbeiten-Formulare mit vorbefüllten Werten bleiben unverändert
bei der Sofort-Anzeige, da dort jeder angezeigte Wert bereits gespeichert oder vom Nutzer
eingegeben ist.

## User Stories

1. Als Entwickler möchte ich einen neuen API-Endpoint hinzufügen können, ohne eine 550-Zeilen-Kette
   nach der richtigen Einfügestelle absuchen zu müssen.
2. Als Entwickler möchte ich eine neue Kostenart-Regel ändern können, ohne eine 969-Zeilen-Datei zu
   öffnen, die auch Eigentümer- und Bankverbindungs-Typen enthält.
3. Als verwaltende Person möchte ich beim Öffnen von „Neue Buchung" kein rotes Formular sehen, bevor
   ich überhaupt etwas eingetragen habe.
4. Als verwaltende Person möchte ich weiterhin sofort sehen, wenn ich ein Pflichtfeld verlasse, ohne
   es auszufüllen — nur nicht schon beim bloßen Öffnen.

## Out of Scope

- Die IBAN-Formatprüfung im Gemeinschaft-Formular (`art="name"`-artiges Sofortverhalten dort) ist
  nicht Teil dieses Findings — nur die neu betroffenen Neuanlage-Formulare mit `Feld`/`Zahlenfeld`.
- Der Anschrift-Typ bleibt bewusst doppelt (ADR-0002), kein Ticket dazu.
- Eine Mod-97-IBAN-Prüfsumme, ein Vorlagen-Editor oder andere aus früheren Reviews bekannte
  Out-of-Scope-Punkte sind hier nicht erneut aufgeführt.

## Further Notes

Alle drei Tickets sind unabhängig voneinander, keine Blockierungen. Nummerierung 01–03.
