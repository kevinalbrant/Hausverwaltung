import assert from 'node:assert/strict'
import test from 'node:test'

import {
  istGueltigeAnschrift,
  istGueltigeIbanGrundform,
  istGueltigePlz,
  istGueltigerPflichtname,
} from '../../src/eingaben/pruefung.ts'

test('ein leerer oder nur aus Leerzeichen bestehender Name ist kein gültiger Pflichtname', () => {
  assert.equal(istGueltigerPflichtname(''), false)
  assert.equal(istGueltigerPflichtname('   '), false)
})

test('ein Name mit Zeichen nach dem Beschneiden ist gültig', () => {
  assert.equal(istGueltigerPflichtname('Anna Beispiel'), true)
  assert.equal(istGueltigerPflichtname('  Anna Beispiel  '), true)
})

test('eine zu kurze IBAN ist keine gültige Grundform', () => {
  assert.equal(istGueltigeIbanGrundform('DE1234567890'), false)
})

test('eine IBAN ohne oder mit ungültigem Ländercode ist keine gültige Grundform', () => {
  assert.equal(istGueltigeIbanGrundform('1234567890123456789012'), false)
  assert.equal(istGueltigeIbanGrundform('D312345678901234567890'), false)
})

test('eine rein numerische IBAN ist keine gültige Grundform', () => {
  assert.equal(istGueltigeIbanGrundform('12345678901234567890'), false)
})

test('eine formal gültige IBAN wird angenommen, mit und ohne Gruppierungs-Leerzeichen', () => {
  assert.equal(istGueltigeIbanGrundform('DE12345678901234567890'), true)
  assert.equal(istGueltigeIbanGrundform('DE12 3456 7890 1234 5678 90'), true)
})

test('eine Postleitzahl mit nicht genau fünf Ziffern ist ungültig', () => {
  assert.equal(istGueltigePlz(''), false)
  assert.equal(istGueltigePlz('1234'), false)
  assert.equal(istGueltigePlz('123456'), false)
  assert.equal(istGueltigePlz('ABCDE'), false)
})

test('eine fünfstellige Postleitzahl ist gültig, auch mit führender Null', () => {
  assert.equal(istGueltigePlz('30159'), true)
  assert.equal(istGueltigePlz('01067'), true)
})

test('eine Anschrift ist erst vollständig, wenn Straße, PLZ und Ort es sind', () => {
  const gueltig = { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' }
  assert.equal(istGueltigeAnschrift(gueltig), true)
  assert.equal(istGueltigeAnschrift({ ...gueltig, strasse: '' }), false)
  assert.equal(istGueltigeAnschrift({ ...gueltig, plz: '1234' }), false)
  assert.equal(istGueltigeAnschrift({ ...gueltig, ort: '  ' }), false)
})
