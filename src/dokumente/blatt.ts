/**
 * Das Blatt, auf dem jedes erzeugte Dokument steht: Briefkopf, Tabellen,
 * Fußleiste — und das Stylesheet, mit dem der Browser daraus ein PDF druckt.
 *
 * Die Struktur steht im Programm und ist nicht pflegbar; variabel sind allein
 * Kopfzeile, Fußzeile und Anschreibentext aus den Stammdaten. Ein Editor für
 * das Layout ist ausdrücklich nicht vorgesehen — er wäre eine zweite Sprache,
 * in der dieselben Zahlen falsch stehen könnten.
 *
 * Alles, was von außen kommt, geht durch `text` oder durch die Zellen einer
 * Tabelle. Auszeichnung entsteht hier und nirgends sonst: ein Eigentümer, der
 * „Kupfer & Kupfer" heißt, ist ein Name und kein Markup.
 */

import { alsDrucktag } from '../darstellung/format.ts'
import {
  Eingabefehler,
  type Anschrift,
  type Bankverbindung,
  type Dokumentangaben,
  type GemeinschaftStammdaten,
} from '../gemeinschaft/begriffe.ts'

export type Dokument = {
  /** Die Überschrift des Blattes, zugleich der Titel der Seite. */
  readonly titel: string
  /** Ein Vorschlag für den Dateinamen, ohne Endung. */
  readonly dateiname: string
  /** Das vollständige, in sich geschlossene HTML — ohne Verweis nach außen. */
  readonly html: string
}

/** Eine Spalte einer Tabelle. `zahl` rückt sie rechtsbündig und gibt ihr Ziffern gleicher Breite. */
export type Spalte = {
  readonly kopf: string
  readonly zahl?: boolean
}

/**
 * Eine Zelle. `nebenbei` steht kleiner darunter — der Eigentümer unter der
 * Einheit, der Zweck unter dem Bankkonto: die Angabe, die die Zeile einordnet,
 * ohne eine eigene Spalte zu verdienen.
 */
export type Zelle = {
  readonly wert: string
  readonly nebenbei?: string
  readonly spannt?: number
  readonly fett?: boolean
}

/** Wandelt Text in Auszeichnung um — die einzige Stelle, an der das passiert. */
export function text(wert: string): string {
  return wert
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/**
 * Ein mehrzeiliger Text als Absätze: eine Leerzeile trennt, ein einfacher
 * Umbruch bleibt einer. Die verwaltende Person tippt ihr Anschreiben, wie sie
 * es meint, und muss dafür kein Format lernen.
 */
export function absaetze(wert: string): string {
  return wert
    .split(/\n\s*\n/)
    .map((absatz) => absatz.trim())
    .filter((absatz) => absatz !== '')
    .map((absatz) => `<p>${text(absatz).replaceAll('\n', '<br>')}</p>`)
    .join('\n')
}

/**
 * Eine Tabelle mit Überschrift, optionaler Fußzeile und der Auskunft, dass
 * nichts darin steht, falls nichts darin steht — eine leere Tabelle ohne Zeile
 * läse sich als vergessen.
 */
export function tabelle(eigenschaften: {
  readonly titel: string
  readonly spalten: readonly Spalte[]
  readonly zeilen: readonly (readonly Zelle[])[]
  /** Eine hervorgehobene Summenzeile am Ende des Tabellenkörpers. */
  readonly zwischensumme?: readonly Zelle[]
  readonly fuss?: readonly (readonly Zelle[])[]
  readonly leer?: string
  /**
   * Ob die Tabelle den Seitenwechsel nicht überschreiten darf. Für die kurzen:
   * eine Vermögensübersicht, deren zwei Konten auf zwei Blättern stehen, liest
   * sich wie zwei Übersichten. Die langen — alle Kostenarten, alle Einheiten —
   * müssen umbrechen dürfen, sonst passten sie auf kein Blatt.
   */
  readonly ungeteilt?: boolean
}): string {
  const { titel, spalten, zeilen, fuss = [], leer = 'Nichts erfasst.' } = eigenschaften

  /**
   * Eine Zeile, Zelle für Zelle. Die Spalte wird mitgezählt und nicht aus der
   * Stelle in der Liste gelesen: eine Zelle, die zwei Spalten überspannt,
   * verschiebt alle folgenden — und mit ihnen die Ausrichtung, an der die
   * Beträge einer Fußzeile untereinanderstehen.
   */
  const reihe = (zellen: readonly Zelle[], klasse?: string): string => {
    let spalte = 0
    const gesetzt = zellen.map((inhalt) => {
      const zahl = spalten[spalte]?.zahl === true
      spalte += inhalt.spannt ?? 1

      const spanne = inhalt.spannt === undefined ? '' : ` colspan="${inhalt.spannt}"`
      const nebenbei =
        inhalt.nebenbei === undefined ? '' : `<span class="nebenbei">${text(inhalt.nebenbei)}</span>`
      const wert = inhalt.fett ? `<strong>${text(inhalt.wert)}</strong>` : text(inhalt.wert)
      return `<td${spanne}${zahl ? ' class="zahl"' : ''}>${wert}${nebenbei}</td>`
    })

    return `<tr${klasse === undefined ? '' : ` class="${klasse}"`}>${gesetzt.join('')}</tr>`
  }

  const koerper =
    zeilen.length > 0
      ? zeilen.map((zellen) => reihe(zellen)).join('\n')
      : `<tr><td colspan="${spalten.length}" class="leer">${text(leer)}</td></tr>`
  const zwischensumme =
    eigenschaften.zwischensumme === undefined
      ? ''
      : reihe(eigenschaften.zwischensumme, 'zwischensumme')

  return [
    eigenschaften.ungeteilt === true ? '<table class="ungeteilt">' : '<table>',
    `<caption>${text(titel)}</caption>`,
    `<thead><tr>${spalten
      .map((spalte) => `<th scope="col"${spalte.zahl === true ? ' class="zahl"' : ''}>${text(spalte.kopf)}</th>`)
      .join('')}</tr></thead>`,
    `<tbody>${[koerper, zwischensumme].filter(Boolean).join('\n')}</tbody>`,
    ...(fuss.length === 0
      ? []
      : [`<tfoot>${fuss.map((zellen) => reihe(zellen)).join('\n')}</tfoot>`]),
    '</table>',
  ].join('\n')
}

/** Der Absender, wie er über jedem Dokument steht. */
export type Absender = {
  readonly name: string
  readonly anschrift: Anschrift
  /** Die frei gepflegte Kopfzeile, oder leer. */
  readonly kopfzeile: string
}

/** Der Adressat eines Dokuments, das an eine bestimmte Person geht. */
export type Empfaenger = {
  readonly name: string
  readonly anschrift: Anschrift
}

/**
 * Die Stammdaten, ohne die kein Dokument entsteht: ein Blatt ohne Absender
 * ginge aus dem Haus und niemand wüsste, von wem.
 *
 * Die Prüfung steht hier und nicht in jeder Dokumentart — sie wäre sonst je Art
 * eine Gelegenheit, sie zu vergessen, und je Art eine andere Meldung.
 */
export function erfassteStammdaten(
  stammdaten: GemeinschaftStammdaten | null,
): GemeinschaftStammdaten {
  if (stammdaten === null) {
    throw new Eingabefehler(
      'Für ein Dokument fehlen die Stammdaten der Gemeinschaft. Ohne sie hätte das Blatt ' +
        'keinen Absender — bitte zuerst im Bereich Gemeinschaft erfassen.',
    )
  }
  return stammdaten
}

/**
 * Dieselbe Prüfung für das eine Dokument, das die Gemeinschaft nicht als
 * Absender trägt: die Betriebskostenabrechnung kommt vom Vermieter (ADR-0010)
 * und braucht von den Stammdaten nur, was auf dem Briefbogen steht.
 *
 * Ohne sie hätte das Blatt kein Anschreiben und keine Rückfrageadresse — der
 * Mieter wüsste nicht, an wen er sich mit einer Frage wendet.
 */
export function erfassteDokumentangaben(
  angaben: Dokumentangaben | null,
): Dokumentangaben {
  if (angaben === null) {
    throw new Eingabefehler(
      'Für ein Dokument fehlen die Stammdaten der Gemeinschaft. Ohne sie hätte das Blatt weder ' +
        'Anschreiben noch Fußzeile — bitte zuerst im Bereich Gemeinschaft erfassen.',
    )
  }
  return angaben
}

/** Der Absender, wie er über jedem Dokument der Gemeinschaft steht. */
export function alsAbsender(stammdaten: GemeinschaftStammdaten): Absender {
  return {
    name: stammdaten.name,
    anschrift: stammdaten.anschrift,
    kopfzeile: stammdaten.dokument.kopfzeile,
  }
}

/**
 * Setzt ein Blatt zusammen.
 *
 * Der `vermerk` steht zweimal darauf: im Briefkopf und in der Fußleiste, die
 * der Browser auf jede gedruckte Seite wiederholt. Er kann zum Beispiel einen
 * gespeicherten Mieterdokument-Ausgabestand benennen.
 */
export function blatt(eigenschaften: {
  readonly titel: string
  readonly untertitel: string
  readonly vermerk?: string
  /** Der Tag des Drucks, `JJJJ-MM-TT`. Er kommt von außen: das Blatt liest keine Uhr. */
  readonly drucktag: string
  readonly absender: Absender
  readonly empfaenger?: Empfaenger
  /** Bankdaten, auf die Zahlungen für dieses Dokument gehen sollen. */
  readonly zahlungsverbindung?: {
    readonly name: string
    readonly bankverbindung: Bankverbindung
  }
  /** Ob die Fußleiste die aktuelle Druckseite benennt. */
  readonly seitenzahlen?: boolean
  /** Tabellen erhalten eine kleinere Schrift, wenn das Dokument viele Zahlen enthält. */
  readonly kleinereTabellen?: boolean
  readonly anschreiben?: string
  readonly fusszeile: string
  readonly abschnitte: readonly string[]
}): string {
  const {
    titel,
    untertitel,
    vermerk,
    drucktag,
    absender,
    empfaenger,
    zahlungsverbindung,
    seitenzahlen = false,
    kleinereTabellen = false,
    anschreiben,
    fusszeile,
  } = eigenschaften
  const seitenzahl = seitenzahlen
    ? `
@page {
  @bottom-right {
    content: "Seite " counter(page);
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: 7.5pt;
    color: #5a636e;
  }
}`
    : ''

  /**
   * Ein Anschriftenblock. Postleitzahl und Ort stehen in einer Zeile, wie auf
   * jedem Briefumschlag — und diese eine Zusammensetzung steht hier, damit
   * Absender und Empfänger nicht in zwei Schreibweisen auseinanderlaufen.
   */
  const anschriftenblock = (name: string, anschrift: Anschrift, einzug: string): string =>
    [
      `<p class="name">${text(name)}</p>`,
      anschrift.strasse,
      `${anschrift.plz} ${anschrift.ort}`.trim(),
    ]
      .filter((zeile) => zeile.trim() !== '')
      .map((zeile, stelle) => (stelle === 0 ? zeile : `<p>${text(zeile)}</p>`))
      .join(`\n${einzug}`)

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${text(titel)}</title>
<style>
${stil}${seitenzahl}
</style>
</head>
<body${kleinereTabellen ? ' class="kleinere-tabellen"' : ''}>
<header class="briefkopf">
  <div class="absender">
    ${anschriftenblock(absender.name, absender.anschrift, '    ')}${
      absender.kopfzeile.trim() === ''
        ? ''
        : `\n    <p class="kopfzeile">${text(absender.kopfzeile)}</p>`
    }
  </div>${
    zahlungsverbindung === undefined
      ? ''
      : `\n  <div class="zahlungsverbindung">
    <p class="zahlungsaufforderung">Zahlungen bitte nur auf:</p>
    <p class="name">${text(zahlungsverbindung.name)}</p>
    <p>${text(zahlungsverbindung.bankverbindung.kreditinstitut)}</p>
    <p>IBAN ${text(zahlungsverbindung.bankverbindung.iban)}</p>
    <p>BIC ${text(zahlungsverbindung.bankverbindung.bic)}</p>
  </div>`
  }${vermerk === undefined ? '' : `\n  <p class="dokumentvermerk">${text(vermerk)}</p>`}
</header>
<p class="drucktag">${text(
    absender.anschrift.ort.trim() === ''
      ? alsDrucktag(drucktag)
      : `${absender.anschrift.ort.trim()}, ${alsDrucktag(drucktag)}`,
  )}</p>

${
  empfaenger === undefined
    ? ''
    : `<address class="empfaenger">
  ${anschriftenblock(empfaenger.name, empfaenger.anschrift, '  ')}
</address>
`
}
<h1>${text(titel)}</h1>
<p class="untertitel">${text(untertitel)}</p>

${anschreiben === undefined || anschreiben.trim() === '' ? '' : `<section class="anschreiben">\n${absaetze(anschreiben)}\n</section>\n`}
${eigenschaften.abschnitte.join('\n\n')}

<footer class="fussleiste">
  <span>${text(vermerk === undefined ? titel : `${titel} · ${vermerk}`)}</span>
  ${fusszeile === '' ? '' : `<span>${text(fusszeile)}</span>`}
</footer>
</body>
</html>
`
}

/**
 * Ein Dateiname, den jedes Dateisystem annimmt und ein Mensch wiedererkennt.
 * Er ist ein Vorschlag und keine Kennung — zugeordnet wird über das, was im
 * Dokument selbst steht.
 */
export function dateiname(teile: readonly string[]): string {
  return teile
    .join('-')
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replaceAll('Ä', 'Ae')
    .replaceAll('Ö', 'Oe')
    .replaceAll('Ü', 'Ue')
    .replaceAll('ß', 'ss')
    .replaceAll(/[^A-Za-z0-9-]+/g, '-')
    .replaceAll(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Das Stylesheet des Dokuments — eingebettet und nicht verlinkt, damit die
 * Datei allein steht: der Headless-Browser druckt sie ohne Server, und wer sie
 * ablegt, hat alles beisammen.
 *
 * Die Fußleiste steht `fixed` am unteren Rand: so wiederholt der Browser sie
 * beim Drucken auf jeder Seite und trägt einen vorhandenen Dokumentvermerk durch das ganze
 * Dokument.
 */
const stil = `
@page {
  size: A4;
  margin: 16mm 16mm 20mm;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding-bottom: 9mm;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 9.5pt;
  line-height: 1.45;
  color: #14181d;
}

.briefkopf {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12mm;
  padding-bottom: 3mm;
  border-bottom: 0.6pt solid #14181d;
}

.briefkopf p {
  margin: 0;
}

.briefkopf .name {
  font-weight: 700;
}

.briefkopf .kopfzeile {
  margin-top: 1.5mm;
  color: #5a636e;
}

.zahlungsverbindung {
  margin-left: auto;
  font-size: 8pt;
}

.zahlungsverbindung p {
  margin: 0;
}

.zahlungsaufforderung {
  font-weight: 600;
}

.dokumentvermerk {
  flex: none;
  padding: 1mm 3mm;
  border: 0.6pt solid #14181d;
  border-radius: 1mm;
  font-weight: 700;
  white-space: nowrap;
}

.drucktag {
  margin: 3mm 0 0;
  text-align: right;
}

.empfaenger {
  margin: 6mm 0 0;
  font-style: normal;
}

.empfaenger p {
  margin: 0;
}

.empfaenger .name {
  font-weight: 600;
}

h1 {
  margin: 9mm 0 1mm;
  font-size: 15pt;
  line-height: 1.2;
}

.untertitel {
  margin: 0 0 6mm;
  color: #5a636e;
}

.anschreiben {
  margin-bottom: 8mm;
  max-width: 150mm;
}

.anschreiben p {
  margin: 0 0 3mm;
}

table {
  width: 100%;
  margin: 0 0 7mm;
  border-collapse: collapse;
  /* Eine lange Tabelle darf über den Seitenwechsel laufen; zusammengehalten
     werden nur ihre einzelnen Zeilen und ihre Überschrift (siehe unten). Eine
     Aufstellung mit acht Einheiten passte sonst auf kein Blatt. */
  break-inside: auto;
}

.kleinere-tabellen table {
  font-size: 8pt;
  page-break-inside: avoid;
  break-inside: avoid;
}

.kleinere-tabellen caption {
  font-size: 9.5pt;
}

caption {
  padding-bottom: 2mm;
  text-align: left;
  font-size: 11pt;
  font-weight: 700;
  break-after: avoid;
}

thead {
  display: table-header-group;
}

tr {
  break-inside: avoid;
}

/* Eine kurze Tabelle bleibt beisammen — siehe „ungeteilt". */
.ungeteilt {
  page-break-inside: avoid;
  break-inside: avoid;
}

.wirtschaftsplan-einnahmen {
  page-break-before: always;
  break-before: page;
}

th,
td {
  padding: 1.6mm 2mm;
  text-align: left;
  vertical-align: top;
  border-bottom: 0.4pt solid #d4d9df;
}

thead th {
  border-bottom: 0.8pt solid #14181d;
  font-size: 8pt;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #5a636e;
}

.zahl {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Die Summenzeile steht einmal am Ende und nicht auf jeder Seite: eine
   Tabellenfußzeile wiederholt der Browser sonst wie den Tabellenkopf, und eine
   „Summe" über einem halben Dutzend Zeilen behauptete eine Summe, die diese
   Zeilen nicht ergeben. */
tfoot {
  display: table-row-group;
}

/* Der kräftige Strich trennt die Fußzeile vom Körper und steht deshalb einmal
   darüber — nicht über jeder ihrer Zeilen. */
tfoot td {
  border-top: none;
  border-bottom: none;
  font-weight: 700;
}

tfoot tr:first-child td {
  border-top: 0.8pt solid #14181d;
}

tr.zwischensumme td {
  border-top: 0.8pt solid #14181d;
  border-bottom: none;
  font-weight: 700;
}

.jahresabrechnung-ergebnis {
  table-layout: fixed;
}

.jahresabrechnung-ergebnis td:first-child {
  width: 58%;
}

.jahresabrechnung-ergebnis td:nth-child(2),
.jahresabrechnung-ergebnis td:nth-child(3) {
  width: 21%;
}

.jahresabrechnung-ergebnis tr.ergebnis-gesamt td {
  font-weight: 700;
}

.nebenbei {
  display: block;
  font-size: 8pt;
  font-weight: 400;
  color: #5a636e;
}

.leer {
  color: #5a636e;
}

.hinweis {
  margin: -4mm 0 8mm;
  color: #5a636e;
}

/* Fest am unteren Rand und nicht mitlaufend: so wiederholt der Browser die
   Leiste beim Drucken auf jeder Seite und trägt einen Dokumentvermerk durch das
   ganze Dokument. Der Preis ist, dass sie keinen Platz freihält — deshalb der
   weiße Grund, damit eine Zeile, die zufällig bis an den unteren Rand des
   Satzspiegels reicht, dahinter verschwindet, statt sich mit ihr zu
   verschränken. In den Seitenrand ausweichen kann sie nicht: dort beschneidet
   der Browser sie. */
.fussleiste {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #ffffff;
  display: flex;
  justify-content: space-between;
  gap: 8mm;
  padding-top: 2mm;
  border-top: 0.4pt solid #d4d9df;
  font-size: 7.5pt;
  color: #5a636e;
}

`
