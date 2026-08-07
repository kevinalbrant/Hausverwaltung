import type { Katalogeintrag } from './begriffe.ts'

/**
 * Die Kostenarten, die das Programm zur Auswahl stellt, samt der Vorbelegung
 * ihrer Umlagefähigkeit auf Mieter.
 *
 * Die umlagefähigen Einträge sind der Katalog des § 2 BetrKV in dessen eigener
 * Reihenfolge und Wortwahl — die verwaltende Person soll ihn nicht auswendig
 * kennen müssen. Nr. 6 fehlt bewusst: „verbundene Heizungs- und
 * Warmwasserversorgungsanlagen" ist keine weitere Kostenart, sondern eine
 * andere Art, Nr. 4 und 5 zusammen abzurechnen. Daran schließen die Kostenarten
 * an, die eine Gemeinschaft ebenfalls führt, die aber ausdrücklich keine
 * Betriebskosten sind.
 *
 * Der Katalog ist eine **Vorbelegung, keine Regel**: was hier steht, entscheidet
 * nur, wie das Merkmal beim Anlegen gesetzt ist. Gespeichert und für die
 * Betriebskostenabrechnung maßgeblich ist allein die Entscheidung der
 * verwaltenden Person an der Kostenart. Deshalb steht die Fundstelle dabei: sie
 * erlaubt, die Vorbelegung nachzuschlagen, statt ihr zu glauben.
 */
export const betriebskostenkatalog: readonly Katalogeintrag[] = [
  ...eintraege(true, [
    ['Grundsteuer', '§ 2 Nr. 1 BetrKV'],
    ['Wasserversorgung', '§ 2 Nr. 2 BetrKV'],
    ['Entwässerung', '§ 2 Nr. 3 BetrKV'],
    ['Heizung', '§ 2 Nr. 4 BetrKV'],
    ['Warmwasserversorgung', '§ 2 Nr. 5 BetrKV'],
    ['Aufzug', '§ 2 Nr. 7 BetrKV'],
    ['Straßenreinigung und Müllbeseitigung', '§ 2 Nr. 8 BetrKV'],
    ['Gebäudereinigung und Ungezieferbekämpfung', '§ 2 Nr. 9 BetrKV'],
    ['Gartenpflege', '§ 2 Nr. 10 BetrKV'],
    ['Beleuchtung', '§ 2 Nr. 11 BetrKV'],
    ['Schornsteinreinigung', '§ 2 Nr. 12 BetrKV'],
    ['Sach- und Haftpflichtversicherung', '§ 2 Nr. 13 BetrKV'],
    ['Hauswart', '§ 2 Nr. 14 BetrKV'],
    // Seit dem 1. Juli 2024 trägt Nr. 15 nicht mehr jeden Kabelanschluss; das
    // Nebenkostenprivileg ist entfallen. Als Vorbelegung bleibt „umlagefähig"
    // der häufigere Fall — geprüft werden muss er trotzdem.
    ['Gemeinschaftsantenne und Breitbandanschluss', '§ 2 Nr. 15 BetrKV'],
    ['Einrichtungen für die Wäschepflege', '§ 2 Nr. 16 BetrKV'],
    ['Sonstige Betriebskosten', '§ 2 Nr. 17 BetrKV'],
  ]),
  ...eintraege(false, [
    ['Verwaltungskosten', '§ 1 Abs. 2 Nr. 1 BetrKV — keine Betriebskosten'],
    ['Erhaltungsaufwand', '§ 1 Abs. 2 Nr. 2 BetrKV — keine Betriebskosten'],
    ['Zuführung zur Erhaltungsrücklage', 'keine Betriebskosten — Vermögensbildung der Gemeinschaft'],
    ['Kontoführung', '§ 1 Abs. 2 Nr. 1 BetrKV — Kosten der Verwaltung'],
  ]),
]

/**
 * Wie das Merkmal „auf Mieter umlagefähig" für eine Kostenart dieses Namens
 * vorbelegt ist.
 *
 * Verglichen wird der Name, nachdem Groß- und Kleinschreibung sowie
 * überzähliger Zwischenraum eingeebnet sind — der Regelweg ist ohnehin die
 * Auswahl aus dem Katalog. Ein frei getippter Name, der auf keinen Eintrag
 * trifft, gilt als **nicht** umlagefähig: das ist die Richtung, in der ein
 * Irrtum nur der verwaltenden Person auffällt und nicht dem Mieter zur Last
 * fällt. Überschreiben lässt sie sich in jedem Fall.
 */
export function vorbelegung(bezeichnung: string): boolean {
  return nachName.get(eingeebnet(bezeichnung))?.umlagefaehig ?? false
}

const eingeebnet = (bezeichnung: string): string =>
  bezeichnung.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('de-DE')

const nachName = new Map(
  betriebskostenkatalog.map((eintrag) => [eingeebnet(eintrag.bezeichnung), eintrag]),
)

function eintraege(
  umlagefaehig: boolean,
  benannt: ReadonlyArray<readonly [string, string]>,
): readonly Katalogeintrag[] {
  return benannt.map(([bezeichnung, fundstelle]) => ({ bezeichnung, fundstelle, umlagefaehig }))
}
