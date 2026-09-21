import { useState } from 'react'

import { useSpeichernSperre } from './useSpeichernSperre.ts'

/**
 * Was jede Seite über den Anwendungsaufrufen zurückbekommt: den vollständigen
 * Stand unter dem Namen `uebersicht`.
 *
 * Der Haken hängt an dieser Form, weil zehn der zwölf Seiten sie haben. Die
 * beiden anderen — Wirtschaftsplan und Jahresabrechnung — nennen ihr Ergebnis
 * anders, weil es keine Aufstellung des Erfassten ist; sie ziehen nach, wenn
 * sie ohnehin angefasst werden, und bringen dann ihre Umbenennung mit.
 */
type Uebersichtsantwort = { readonly uebersicht: unknown }

/**
 * Der wiederkehrende Zustand einer bearbeitenden Seite: der angezeigte Stand,
 * das offene Fenster und der Hinweis, der zu ihm gehört.
 *
 * `bearbeitung` sagt, welches Fenster offen ist — bei mehreren Fenstern einer
 * Seite als Aufzählung, damit sich zwei nicht zugleich für offen halten können.
 */
export type Formular<Antwort extends Uebersichtsantwort, Bearbeitung> = {
  readonly uebersicht: Antwort['uebersicht'] | null
  readonly bearbeitung: Bearbeitung | null
  readonly hinweis: string
  /** Ob gerade eine Speichern-Anfrage läuft (siehe `useSpeichernSperre`). */
  readonly gesperrt: boolean
  /** Übernimmt einen Stand, den die Seite selbst geladen hat. */
  readonly uebernimm: (uebersicht: Antwort['uebersicht']) => void
  /** Meldet, was die Seite selbst festgestellt hat — etwa beim Laden. */
  readonly melde: (hinweis: string) => void
  /** Öffnet ein Fenster. */
  readonly bearbeite: (bearbeitung: Bearbeitung) => void
  readonly aendere: (auftrag: () => Promise<Antwort>) => Promise<boolean>
  readonly schliessen: () => void
}

/**
 * Der Formularzustand, den bisher jede Seite für sich hielt.
 *
 * Er stand in zwölf Seiten wortgleich; eine Änderung am Verhalten — etwa daran,
 * wann ein Hinweis verschwindet — hätte sonst zwölf Dateien betroffen und wäre
 * in elfen vergessen worden.
 *
 * Das Laden bleibt bei der Seite: welche Meldung ein fehlgeschlagener Abruf
 * trägt, ist von Seite zu Seite verschieden — die eine sagt, was der Server
 * geantwortet hat, die andere einen eigenen Satz.
 */
export function useFormular<
  Antwort extends Uebersichtsantwort,
  Bearbeitung = never,
>(): Formular<Antwort, Bearbeitung> {
  type Stand = Antwort['uebersicht']

  const [uebersicht, setUebersicht] = useState<Stand | null>(null)
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null)
  const [hinweis, setHinweis] = useState('')
  const { laeuft, geschuetzt, schliessenGesperrt } = useSpeichernSperre()

  return {
    uebersicht,
    bearbeitung,
    hinweis,
    gesperrt: laeuft,
    uebernimm: setUebersicht,
    melde: setHinweis,
    bearbeite: setBearbeitung,

    /**
     * Jede Änderung gibt den vollständigen Stand zurück; die Anzeige folgt ihm.
     * Was schiefging, steht als Hinweis da und lässt das Fenster offen — die
     * Eingabe soll nicht verloren gehen, nur weil sie abgewiesen wurde.
     *
     * Läuft über `geschuetzt`, damit ein Doppelklick auf „Speichern" nur eine
     * Anfrage auslöst (siehe `useSpeichernSperre`).
     */
    aendere: async (auftrag) =>
      (await geschuetzt(async () => {
        setHinweis('')
        try {
          setUebersicht((await auftrag()).uebersicht)
          return true
        } catch (fehler) {
          setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
          return false
        }
      })) ?? false,

    /**
     * Schließt das Fenster und nimmt den Hinweis mit, der zu ihm gehörte —
     * wirkungslos, solange eine Anfrage läuft, damit niemand ein Fenster
     * wegklickt, dessen Antwort noch aussteht.
     */
    schliessen: () =>
      schliessenGesperrt(() => {
        setBearbeitung(null)
        setHinweis('')
      }),
  }
}
