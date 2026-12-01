/**
 * Die Begriffe des Kontexts Gemeinschaft als Typen — die Sprache, in der Seam A
 * spricht. Sie stehen hier und nicht in `anwendung.ts`, damit die Module des
 * Kontexts sie benutzen können, ohne von der Schnittstelle abzuhängen, die sie
 * selbst bilden.
 *
 * Nach Themen aufgeteilt auf mehrere `*-begriffe.ts`-Module — diese Datei ist
 * nur noch die Re-Export-Fassade, damit keine Aufrufstelle ihren Importpfad
 * hätte ändern müssen. Wer neu schreibt, darf auch direkt aus dem
 * spezifischeren Modul importieren.
 *
 * Erläuterung der Begriffe: `CONTEXT.md`.
 */

/**
 * Die Formprüfung gehört keinem Kontext und steht deshalb daneben
 * (`src/eingaben/pruefung.ts`). Sie wird hier weitergereicht, damit die Module
 * dieses Kontexts wie bisher eine Anlaufstelle für ihre Sprache haben.
 */
export {
  Eingabefehler,
  istGueltigeIbanGrundform,
  pruefeForm,
  pruefeJaNeinFallsAngegeben,
} from '../eingaben/pruefung.ts'

export * from './stammdaten-begriffe.ts'
export * from './einheiten-begriffe.ts'
export * from './kostenarten-begriffe.ts'
export * from './bankkonten-begriffe.ts'
export * from './buchungen-begriffe.ts'
export * from './verteilung-begriffe.ts'
export * from './vorschuesse-begriffe.ts'
export * from './wirtschaftsplan-begriffe.ts'
export * from './jahresabrechnung-begriffe.ts'
export * from './jahreskontostaende-begriffe.ts'
export * from './kostenanteile-begriffe.ts'
