/**
 * Titel und ein Satz darunter, der sagt, wofür die Seite da ist.
 *
 * Der Satz ist nicht Zierde: die Bereiche dieses Programms heißen nach
 * Fachbegriffen, und wer sie zum ersten Mal öffnet, soll nicht raten müssen,
 * was er hier eintragen soll.
 */
export function Seitenkopf(eigenschaften: { titel: string; erklaerung: string }) {
  return (
    <header className="seitenkopf">
      <h1>{eigenschaften.titel}</h1>
      <p>{eigenschaften.erklaerung}</p>
    </header>
  )
}
