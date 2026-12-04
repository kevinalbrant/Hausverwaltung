/**
 * Die Begriffe rund um Bankkonten und ihren Zweck. Teil der Aufteilung von
 * `begriffe.ts` nach Themen; Erläuterung der Begriffe: `CONTEXT.md`.
 */

/**
 * Wofür ein Bankkonto geführt wird. Ein Aufzählungswert und kein freier Text,
 * weil daran die Vorbelegung der Umlagerelevanz hängt.
 */
export type Bankkontozweck = 'bewirtschaftung' | 'erhaltungsruecklage'

export type BankkontoEingabe = {
  readonly bezeichnung: string
  readonly zweck: Bankkontozweck
  readonly anfangsbestandCent?: number
  readonly anfangsjahr?: number
}

export type BankkontoAnlageEingabe = BankkontoEingabe & {
  readonly anfangsbestandCent: number
  readonly anfangsjahr: number
}

export type Bankkonto = Omit<BankkontoEingabe, 'anfangsbestandCent' | 'anfangsjahr'> & {
  readonly id: number
  readonly anfangsbestandCent: number | null
  readonly anfangsjahr: number | null
  /**
   * Der berechnete Stand in Cent: Anfangsbestand plus alle Bewegungen seit
   * dem Eröffnungsjahr. Eine fehlende Basis wird in Jahresübersichten als
   * nicht berechenbar ausgewiesen.
   */
  readonly standCent: number
}

/**
 * Was eine Buchung auf einem Konto dieses Zwecks im Regelfall ist: was die
 * Gemeinschaft bewirtschaftet, wird verteilt; was aus der Erhaltungsrücklage
 * fließt, ist bereits aufgebracht und ginge sonst ein zweites Mal auf die
 * Eigentümer.
 *
 * Die Regel steht hier und nicht im Modul der Bankkonten, weil auch das
 * Formular sie braucht, um das Häkchen vorzubelegen — und eine zweite Fassung
 * in der Oberfläche wäre genau die Abweichung, die niemandem auffiele.
 */
export function vorbelegungUmlagerelevanz(zweck: Bankkontozweck): boolean {
  return zweck === 'bewirtschaftung'
}
