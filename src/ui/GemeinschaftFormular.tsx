import { useEffect, useState } from 'react'

import type { GemeinschaftStammdaten } from '../gemeinschaft/anwendung.ts'
import {
  istGueltigeAnschrift,
  istGueltigeIbanGrundform,
  istGueltigerPflichtname,
} from '../eingaben/pruefung.ts'
import { sendeAnfrage } from './api.ts'
import { Feld, Textfeld, Zahlenfeld } from './Feld.tsx'
import { Ladezeichen } from './Ladezeichen.tsx'
import { Seitenkopf } from './Seitenkopf.tsx'
import { useSpeichernSperre } from './useSpeichernSperre.ts'

const leer: GemeinschaftStammdaten = {
  name: '',
  anschrift: { strasse: '', plz: '', ort: '' },
  bankverbindung: { kreditinstitut: '', iban: '', bic: '' },
  miteigentumsanteileGesamt: 1000,
  dokument: {
    kopfzeile: '',
    fusszeile: '',
    anschreibenJahresabrechnung: '',
    anschreibenWirtschaftsplan: '',
    anschreibenBetriebskostenabrechnung: '',
  },
}

export function GemeinschaftFormular() {
  const [stammdaten, setStammdaten] = useState<GemeinschaftStammdaten>(leer)
  const [gesamt, setGesamt] = useState<number | null>(leer.miteigentumsanteileGesamt)
  const [geladen, setGeladen] = useState(false)
  const [hinweis, setHinweis] = useState('')
  const [fehlgeschlagen, setFehlgeschlagen] = useState(false)
  const [ibanBeruehrt, setIbanBeruehrt] = useState(false)
  const { laeuft: gesperrt, geschuetzt } = useSpeichernSperre()

  useEffect(() => {
    void sendeAnfrage<{ stammdaten: GemeinschaftStammdaten | null }>('/api/gemeinschaft')
      .then((koerper) => {
        if (koerper.stammdaten === null) return
        setStammdaten(koerper.stammdaten)
        setGesamt(koerper.stammdaten.miteigentumsanteileGesamt)
      })
      .catch(() => setHinweis('Die Stammdaten konnten nicht geladen werden.'))
      .finally(() => setGeladen(true))
  }, [])

  async function speichern(ereignis: React.FormEvent) {
    ereignis.preventDefault()
    if (gesamt === null) return
    await geschuetzt(async () => {
      setHinweis('')
      setFehlgeschlagen(false)
      try {
        await sendeAnfrage('/api/gemeinschaft', 'PUT', {
          ...stammdaten,
          miteigentumsanteileGesamt: gesamt,
        })
        setHinweis('Gespeichert.')
      } catch (fehler) {
        setHinweis(fehler instanceof Error ? fehler.message : 'Speichern fehlgeschlagen.')
        setFehlgeschlagen(true)
      }
    })
  }

  const anschrift = (feld: keyof GemeinschaftStammdaten['anschrift']) => ({
    wert: stammdaten.anschrift[feld],
    aendern: (wert: string) =>
      setStammdaten({ ...stammdaten, anschrift: { ...stammdaten.anschrift, [feld]: wert } }),
  })

  const bankverbindung = (feld: keyof GemeinschaftStammdaten['bankverbindung']) => ({
    wert: stammdaten.bankverbindung[feld],
    aendern: (wert: string) =>
      setStammdaten({
        ...stammdaten,
        bankverbindung: { ...stammdaten.bankverbindung, [feld]: wert },
      }),
  })

  const dokument = (feld: keyof GemeinschaftStammdaten['dokument']) => ({
    wert: stammdaten.dokument[feld],
    aendern: (wert: string) =>
      setStammdaten({ ...stammdaten, dokument: { ...stammdaten.dokument, [feld]: wert } }),
  })

  const kopf = (
    <Seitenkopf
      titel="Gemeinschaft"
      erklaerung="Die Angaben, die auf jedem erzeugten Dokument als Absender erscheinen — einmal gepflegt, nie wieder eingetippt."
    />
  )

  if (!geladen)
    return (
      <>
        {kopf}
        <p role="status">Wird geladen …</p>
      </>
    )

  return (
    <>
      {kopf}
      <form onSubmit={speichern}>
        <Feld
          beschriftung="Name"
          wert={stammdaten.name}
          aendern={(name) => setStammdaten({ ...stammdaten, name })}
          art="name"
          platzhalter="z. B. WEG Musterstraße 7"
        />

        <fieldset>
          <legend>Anschrift</legend>
          <Feld
            beschriftung="Straße und Hausnummer"
            art="name"
            meldungLeer="Bitte eine Straße eintragen."
            platzhalter="Musterstraße 7"
            {...anschrift('strasse')}
          />
          <Feld
            beschriftung="Postleitzahl"
            breite="kurz"
            art="plz"
            platzhalter="10115"
            {...anschrift('plz')}
          />
          <Feld
            beschriftung="Ort"
            breite="mittel"
            art="name"
            meldungLeer="Bitte einen Ort eintragen."
            platzhalter="Berlin"
            {...anschrift('ort')}
          />
        </fieldset>

        <fieldset>
          <legend>Bankverbindung</legend>
          <Feld
            beschriftung="Kreditinstitut"
            platzhalter="z. B. Commerzbank"
            {...bankverbindung('kreditinstitut')}
          />
          <Feld
            beschriftung="IBAN"
            platzhalter="DE12 3456 7890 1234 5678 90"
            fehler={
              ibanBeruehrt && !istGueltigeIbanGrundform(stammdaten.bankverbindung.iban)
                ? 'Bitte eine IBAN im gültigen Format eintragen.'
                : undefined
            }
            onBlur={() => setIbanBeruehrt(true)}
            {...bankverbindung('iban')}
          />
          <Feld
            beschriftung="BIC"
            breite="mittel"
            platzhalter="COBADEFFXXX"
            {...bankverbindung('bic')}
          />
        </fieldset>

        <fieldset>
          <legend>Miteigentumsanteile</legend>
          <Zahlenfeld
            beschriftung="Gesamtwert, zu dem sich die Anteile ergänzen sollen"
            wert={gesamt}
            aendern={setGesamt}
          />
        </fieldset>

        <fieldset>
          <legend>Erzeugte Dokumente</legend>
          <p className="nebenbei">
            Diese Angaben werden beim Druck aktuell gelesen und gehören nicht zur Berechnung: ein
            Nachdruck zeigt die aktuellen Zahlen und den heutigen Briefkopf.
          </p>
          <Feld beschriftung="Kopfzeile" {...dokument('kopfzeile')} />
          <Textfeld beschriftung="Fußzeile" zeilen={2} {...dokument('fusszeile')} />
          <Textfeld
            beschriftung="Anschreiben zur Jahresabrechnung"
            zeilen={6}
            {...dokument('anschreibenJahresabrechnung')}
          />
          <Textfeld
            beschriftung="Anschreiben zum Wirtschaftsplan"
            zeilen={6}
            {...dokument('anschreibenWirtschaftsplan')}
          />
          <Textfeld
            beschriftung="Anschreiben zur Betriebskostenabrechnung"
            zeilen={6}
            {...dokument('anschreibenBetriebskostenabrechnung')}
          />
        </fieldset>

        <button
          type="submit"
          className="haupt"
          disabled={
            gesamt === null ||
            !istGueltigerPflichtname(stammdaten.name) ||
            !istGueltigeAnschrift(stammdaten.anschrift) ||
            !istGueltigeIbanGrundform(stammdaten.bankverbindung.iban) ||
            gesperrt
          }
        >
          {gesperrt ? 'Speichert …' : 'Speichern'}
        </button>
        {hinweis !== '' && (
          <p role="status" className={fehlgeschlagen ? 'abweichung' : undefined}>
            {hinweis}
          </p>
        )}
      </form>
      {gesperrt && <Ladezeichen seitenweit />}
    </>
  )
}
