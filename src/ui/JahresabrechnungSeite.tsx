import { useEffect, useState } from 'react'

import type {
  Einzelabrechnung,
  Jahresabrechnung,
  Vermoegensuebersicht,
} from '../gemeinschaft/anwendung.ts'
import { alsEuro, alsTag, postenschluessel, schluesselwort, summe } from './anzeige.ts'
import { sendeAnfrage, type Jahresabrechnungsantwort } from './api.ts'
import { Periodenauswahl } from './Periodenauswahl.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'

/**
 * Die Jahresabrechnung einer Wirtschaftsperiode.
 *
 * Die einzige Seite, die nur liest: sie zeigt, was aus allem folgt, was
 * anderswo erfasst wurde. Wer hier eine Zahl für falsch hält, ändert sie nicht
 * hier, sondern dort, wo sie herkommt — deshalb gibt es kein Formular und
 * keinen Knopf, sondern nur die Auswahl der Periode.
 */
export function JahresabrechnungSeite() {
  const [abrechnung, setAbrechnung] = useState<Jahresabrechnung | null>(null)
  // Leer heißt „die jüngste Periode" — welche das ist, weiß die Anwendung.
  const [jahr, setJahr] = useState('')
  const [hinweis, setHinweis] = useState('')

  const abfrage = jahr === '' ? '' : `?jahr=${jahr}`

  useEffect(() => {
    void sendeAnfrage<Jahresabrechnungsantwort>(`/api/jahresabrechnung${abfrage}`)
      .then((antwort) => setAbrechnung(antwort.abrechnung))
      .catch(() => setHinweis('Die Jahresabrechnung konnte nicht berechnet werden.'))
  }, [abfrage])

  const kopf = (
    <Seitenkopf
      titel="Jahresabrechnung"
      erklaerung="Was die Wirtschaftsperiode an umlagerelevanten Kosten gebracht hat, was davon auf jede Einheit entfällt und was die Gemeinschaft am Ende auf ihren Konten hatte."
    />
  )

  if (abrechnung === null) {
    return (
      <>
        {kopf}
        <p role="status">{hinweis === '' ? 'Wird geladen …' : hinweis}</p>
      </>
    )
  }

  return (
    <>
      {kopf}

      <Periodenauswahl
        jahr={abrechnung.jahr}
        jahre={abrechnung.jahre}
        gewaehlt={jahr}
        waehlen={setJahr}
      />

      {abrechnung.jahr === null ? (
        <p role="status">
          Noch keine Wirtschaftsperiode angelegt. Abgerechnet wird über ein Kalenderjahr — legen Sie
          im Bereich Verteilung zuerst eines an.
        </p>
      ) : (
        <>
          <Gesamtaufstellung abrechnung={abrechnung} />
          <Einzelabrechnungen abrechnung={abrechnung} />
          {abrechnung.vermoegen !== null && <Vermoegen vermoegen={abrechnung.vermoegen} />}
        </>
      )}

      {hinweis !== '' && <p role="status">{hinweis}</p>}
    </>
  )
}

/**
 * Was die Periode gekostet hat, je Kostenart und nach welchem Schlüssel es
 * verteilt wurde.
 *
 * Aufgeführt sind die umlagerelevanten Kosten, und die Fußzeile sagt das auch:
 * was aus der Erhaltungsrücklage bezahlt wurde, ist bereits aufgebracht und
 * steht allein in der Vermögensübersicht. Ohne diesen Zusatz läse sich die
 * Gesamtsumme als alles, was das Jahr an Geld gekostet hat, und widerspräche
 * der Tabelle drei Karten weiter unten.
 *
 * Blieb ein Posten unverteilt, steht die verteilte Summe als zweite Zeile
 * darunter. Die Abweichung ist die Nachricht: sie soll dort auffallen, wo die
 * Gesamtsumme steht, und nicht erst dem, der zwei Tabellen nebeneinanderhält.
 */
function Gesamtaufstellung(eigenschaften: { abrechnung: Jahresabrechnung }) {
  const { gesamtaufstellung, kostenCent, verteiltCent, jahr } = eigenschaften.abrechnung

  return (
    <div className="karte">
      <table>
        <caption>Gesamtaufstellung {jahr}</caption>
        <thead>
          <tr>
            <th scope="col">Posten</th>
            <th scope="col">Umlageschlüssel</th>
            <th scope="col" className="zahl">
              Betrag
            </th>
          </tr>
        </thead>
        <tbody>
          {gesamtaufstellung.map((posten) => (
            <tr key={postenschluessel(posten)}>
              <td>
                {posten.bezeichnung}
                {posten.kostenart === null && (
                  <span className="nebenbei">
                    Umgebucht auf das Rücklagenkonto — kein Aufwand der Gemeinschaft, aber von den
                    Eigentümern aufzubringen.
                  </span>
                )}
              </td>
              <td>
                {schluesselwort[posten.schluessel]}
                {!posten.verteilbar && posten.betragCent !== 0 && (
                  <span className="nebenbei">
                    Kein Gewicht erfasst — dieser Betrag bleibt unverteilt.
                  </span>
                )}
              </td>
              <td className="zahl">{alsEuro(posten.betragCent)}</td>
            </tr>
          ))}
          {gesamtaufstellung.length === 0 && (
            <tr>
              <td colSpan={3} className="leer">
                Noch keine Kostenart erfasst.
              </td>
            </tr>
          )}
        </tbody>
        {gesamtaufstellung.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={2}>Gesamtsumme der umlagerelevanten Kosten</td>
              <td className="zahl">{alsEuro(kostenCent)}</td>
            </tr>
            {verteiltCent !== kostenCent && (
              <tr>
                <td colSpan={2}>davon auf die Einheiten verteilt</td>
                <td className="zahl">{alsEuro(verteiltCent)}</td>
              </tr>
            )}
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Je Einheit eine Einzelabrechnung, in zwei Tabellen.
 *
 * Zuerst das Ergebnis — Kosten, Vorschüsse, Abrechnungsspitze —, darunter die
 * Aufschlüsselung, aus der es folgt. Beides in einer Tabelle stand hier schon:
 * sie wird mit jeder Kostenart um eine Spalte breiter, und ausgerechnet die,
 * um derentwillen die Seite geöffnet wird, schob sich als erste aus dem Bild.
 *
 * Alle Einheiten untereinander und nicht acht Abschnitte: am Bildschirm wird
 * verglichen, und die Fußzeilen zeigen dabei, dass die Verteilung auf den Cent
 * aufgeht. Die Auftrennung in einen Brief je Eigentümer ist Sache der
 * PDF-Ausgabe.
 */
function Einzelabrechnungen(eigenschaften: { abrechnung: Jahresabrechnung }) {
  const { einzelabrechnungen, gesamtaufstellung, jahr, nichtZugeordneteVorschuesseCent } =
    eigenschaften.abrechnung

  if (einzelabrechnungen.length === 0) {
    return (
      <p role="status">
        Noch keine Einheit angelegt. Ohne Einheiten gibt es nichts, worauf sich die Kosten verteilen
        ließen.
      </p>
    )
  }

  return (
    <>
      <div className="karte">
        <table>
          <caption>Einzelabrechnungen {jahr}</caption>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col" className="zahl">
                Kosten
              </th>
              <th scope="col" className="zahl">
                Vorschüsse
              </th>
              <th scope="col" className="zahl">
                Abrechnungsspitze
              </th>
            </tr>
          </thead>
          <tbody>
            {einzelabrechnungen.map((eintrag) => (
              <tr key={eintrag.einheit.id}>
                <td>
                  {eintrag.einheit.bezeichnung}
                  <span className="nebenbei">{eintrag.einheit.eigentuemer.name}</span>
                </td>
                <td className="zahl">{alsEuro(eintrag.kostenCent)}</td>
                <td className="zahl">{alsEuro(eintrag.vorschuesseCent)}</td>
                <td className="zahl">{alsAbrechnungsspitze(eintrag.abrechnungsspitzeCent)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Summe</td>
              <td className="zahl">{alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.kostenCent))}</td>
              <td className="zahl">{alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.vorschuesseCent))}</td>
              <td className="zahl">
                {alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.abrechnungsspitzeCent))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {nichtZugeordneteVorschuesseCent !== 0 && (
        <p className="abweichung" role="status">
          {alsEuro(nichtZugeordneteVorschuesseCent)} an Vorschüssen stehen in keiner
          Einzelabrechnung: sie stammen von jemandem, dem keine Einheit gehört.
        </p>
      )}

      <div className="karte">
        <table>
          <caption>Anteile je Kostenart {jahr}</caption>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              {gesamtaufstellung.map((posten) => (
                <th key={postenschluessel(posten)} scope="col" className="zahl">
                  {posten.bezeichnung}
                </th>
              ))}
              <th scope="col" className="zahl">
                Kosten
              </th>
            </tr>
          </thead>
          <tbody>
            {einzelabrechnungen.map((eintrag) => (
              <tr key={eintrag.einheit.id}>
                <td>{eintrag.einheit.bezeichnung}</td>
                {eintrag.anteile.map((anteil) => (
                  <td key={postenschluessel(anteil)} className="zahl">
                    {alsEuro(anteil.betragCent)}
                  </td>
                ))}
                <td className="zahl">{alsEuro(eintrag.kostenCent)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Summe</td>
              {gesamtaufstellung.map((posten, stelle) => (
                <td key={postenschluessel(posten)} className="zahl">
                  {alsEuro(
                    summe(
                      einzelabrechnungen.map((eintrag) => eintrag.anteile[stelle]?.betragCent ?? 0),
                    ),
                  )}
                </td>
              ))}
              <td className="zahl">{alsEuro(spalte(einzelabrechnungen, (eintrag) => eintrag.kostenCent))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  )
}

/**
 * Was auf den Konten der Gemeinschaft lag, als die Periode endete.
 *
 * Die Erhaltungsrücklage steht in der Fußzeile ein zweites Mal — nicht als
 * Abzug, sondern als Angabe darüber, welcher Teil des Vermögens gebunden ist.
 * Beide Zahlen zusammen sind die Auskunft: was die Gemeinschaft hat, und was
 * davon für die Erhaltung schon versprochen ist.
 */
function Vermoegen(eigenschaften: { vermoegen: Vermoegensuebersicht }) {
  const { stichtag, bankkonten, erhaltungsruecklageCent, summeCent } = eigenschaften.vermoegen

  return (
    <div className="karte">
      <table>
        <caption>Vermögensübersicht zum {alsTag(stichtag)}</caption>
        <thead>
          <tr>
            <th scope="col">Bankkonto</th>
            <th scope="col" className="zahl">
              Stand
            </th>
          </tr>
        </thead>
        <tbody>
          {bankkonten.map((konto) => (
            <tr key={konto.id}>
              <td>
                {konto.bezeichnung}
                <span className="nebenbei">
                  {konto.zweck === 'erhaltungsruecklage' ? 'Erhaltungsrücklage' : 'Bewirtschaftung'}
                </span>
              </td>
              <td className="zahl">{alsEuro(konto.standCent)}</td>
            </tr>
          ))}
          {bankkonten.length === 0 && (
            <tr>
              <td colSpan={2} className="leer">
                Noch kein Bankkonto angelegt.
              </td>
            </tr>
          )}
        </tbody>
        {bankkonten.length > 0 && (
          <tfoot>
            <tr>
              <td>Vermögen der Gemeinschaft</td>
              <td className="zahl">{alsEuro(summeCent)}</td>
            </tr>
            {erhaltungsruecklageCent !== null && (
              <tr>
                <td>davon Erhaltungsrücklage</td>
                <td className="zahl">{alsEuro(erhaltungsruecklageCent)}</td>
              </tr>
            )}
          </tfoot>
        )}
      </table>
    </div>
  )
}

/**
 * Die Abrechnungsspitze mit dem Wort, das sie meint. Das Vorzeichen allein
 * genügt nicht: „Nachzahlung" oder „Guthaben" ist die Auskunft, um
 * derentwillen die Zeile gelesen wird.
 */
function alsAbrechnungsspitze(betragCent: number): string {
  if (betragCent === 0) return alsEuro(0)
  return betragCent < 0
    ? `${alsEuro(-betragCent)} Nachzahlung`
    : `${alsEuro(betragCent)} Guthaben`
}

/**
 * Die Fußzeile einer Spalte: dieselbe Größe über alle Einheiten aufsummiert.
 *
 * Sie wird hier gezählt und nicht aus der Abrechnung übernommen — gerade, dass
 * die Zeilen darüber sich zu ihr addieren, ist die Auskunft, die diese Zeile
 * gibt.
 */
function spalte(
  einzelabrechnungen: readonly Einzelabrechnung[],
  groesse: (eintrag: Einzelabrechnung) => number,
): number {
  return summe(einzelabrechnungen.map(groesse))
}
