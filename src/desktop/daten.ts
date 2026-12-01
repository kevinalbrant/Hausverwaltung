import { chmod, mkdtemp, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import { migrationen } from '../datenbank/migrationen.ts'

export async function uebernehmeDatenbank(quelle: string, ziel: string): Promise<void> {
  const zwischenverzeichnis = await mkdtemp(join(dirname(ziel), 'import-'))
  const kopie = join(zwischenverzeichnis, 'hausverwaltung.sqlite')

  try {
    const original = new DatabaseSync(quelle, { readOnly: true })
    try {
      const bekannt = original.prepare(
        "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'schema_migrationen'",
      ).get()
      if (!bekannt) throw new Error('Die gewählte Datei ist keine Datenbank der Hausverwaltung.')
      const neuesteVersion = migrationen.at(-1)?.version ?? 0
      const neuer = original.prepare('SELECT 1 FROM schema_migrationen WHERE version > ?').get(neuesteVersion)
      if (neuer) throw new Error('Die Datei wurde mit einer neueren Version der Hausverwaltung erstellt.')
      await backup(original, kopie)
    } finally {
      original.close()
    }

    const datenbank = oeffneDatenbank(kopie)
    try {
      const ergebnis = datenbank.prepare('PRAGMA quick_check').get()
      if (ergebnis?.['quick_check'] !== 'ok') throw new Error('Die Datenbank ist beschädigt.')
      if (!datenbank.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'gemeinschaft'").get()) {
        throw new Error('Die gewählte Datei ist keine Datenbank der Hausverwaltung.')
      }
      // Die importierte Datei soll auch allein, ohne eine WAL-Datei, vollständig sein.
      datenbank.exec('PRAGMA journal_mode = DELETE')
    } finally {
      datenbank.close()
    }

    // POSIX-Dateirechte gelten auf macOS und Linux, nicht auf Windows.
    if (process.platform !== 'win32') await chmod(kopie, 0o600)
    await rename(kopie, ziel)
  } finally {
    await rm(zwischenverzeichnis, { recursive: true, force: true })
  }
}
