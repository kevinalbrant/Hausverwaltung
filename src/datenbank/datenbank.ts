import { createHash, randomUUID } from 'node:crypto'
import {
  chmodSync,
  closeSync,
  existsSync,
  linkSync,
  openSync,
  readSync,
  unlinkSync,
} from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

import { Eingabefehler } from '../eingaben/pruefung.ts'
import { migrationen as alleMigrationen, type Migration } from './migrationen.ts'

/**
 * Öffnet die SQLite-Datei und bringt ihr Schema auf den aktuellen Stand.
 *
 * `:memory:` ist als Pfad erlaubt und liefert eine Datenbank, die nur so lange
 * lebt wie die Verbindung — das ist der Regelfall im Test.
 *
 * `migrationen` ist nur deshalb ein Parameter, damit ein Test einen künftigen
 * Schema-Schritt vorwegnehmen kann; im Betrieb gilt immer die vollständige Liste.
 */
export function oeffneDatenbank(
  pfad: string,
  migrationen: readonly Migration[] = alleMigrationen,
): DatabaseSync {
  const datenbank = new DatabaseSync(pfad)
  try {
    datenbank.exec('PRAGMA foreign_keys = ON')
    migriere(datenbank, migrationen)
    return datenbank
  } catch (fehler) {
    datenbank.close()
    throw fehler
  }
}

function migriere(datenbank: DatabaseSync, migrationen: readonly Migration[]): void {
  const angewendet = angewandteMigrationen(datenbank)
  const ausstehend = migrationen.filter((migration) => !angewendet.has(migration.version))

  if (ausstehend.length === 0) {
    datenbank.exec(
      'CREATE TABLE IF NOT EXISTS schema_migrationen (version INTEGER PRIMARY KEY, name TEXT NOT NULL, ausgefuehrt_am TEXT NOT NULL)',
    )
    return
  }

  sichereBestandVorMigration(datenbank, ausstehend[0]!, angewendet)

  datenbank.exec('BEGIN')
  let aktiveMigration: Migration | undefined
  try {
    datenbank.exec(
      'CREATE TABLE IF NOT EXISTS schema_migrationen (version INTEGER PRIMARY KEY, name TEXT NOT NULL, ausgefuehrt_am TEXT NOT NULL)',
    )

    for (const migration of ausstehend) {
      aktiveMigration = migration
      datenbank.exec(migration.sql)
      datenbank
        .prepare('INSERT INTO schema_migrationen (version, name, ausgefuehrt_am) VALUES (?, ?, ?)')
        .run(migration.version, migration.name, new Date().toISOString())
    }

    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    if (aktiveMigration) {
      throw new Error(
        `Migration ${aktiveMigration.version} (${aktiveMigration.name}) fehlgeschlagen`,
        { cause: fehler },
      )
    }
    throw fehler
  }
}

function angewandteMigrationen(datenbank: DatabaseSync): Set<number> {
  const migrationsTabelle = datenbank
    .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'schema_migrationen'")
    .get()
  if (!migrationsTabelle) return new Set()

  return new Set(
    datenbank
      .prepare('SELECT version FROM schema_migrationen')
      .all()
      .map((zeile) => Number(zeile['version'])),
  )
}

function hatAnwendungstabellen(datenbank: DatabaseSync): boolean {
  return Boolean(
    datenbank
      .prepare(
        "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrationen' LIMIT 1",
      )
      .get(),
  )
}

function letzteAngewandteVersion(angewendet: ReadonlySet<number>): number {
  return angewendet.size > 0 ? Math.max(...angewendet) : 0
}

/**
 * Erstellt vor dem ersten Schreibzugriff einen konsistenten, eigenständigen
 * SQLite-Snapshot. `VACUUM INTO` liest dabei auch bereits bestätigte WAL-Seiten.
 */
function sichereBestandVorMigration(
  datenbank: DatabaseSync,
  naechsteMigration: Migration,
  angewendet: ReadonlySet<number>,
): void {
  const hauptdatei = datenbank
    .prepare('PRAGMA database_list')
    .all()
    .find((zeile) => zeile['name'] === 'main')?.['file']
  if (typeof hauptdatei !== 'string' || hauptdatei === '') return

  if (!hatAnwendungstabellen(datenbank)) return

  const bisherigeVersion = letzteAngewandteVersion(angewendet)
  const sicherung = `${hauptdatei}.vor-migration-${bisherigeVersion}-auf-${naechsteMigration.version}.sqlite`
  const temporaer = `${sicherung}.${process.pid}.${randomUUID()}.tmp`

  try {
    datenbank.exec(`VACUUM INTO '${temporaer.replaceAll("'", "''")}'`)
    chmodSync(temporaer, 0o600)

    if (!existsSync(sicherung)) {
      try {
        // Der Hardlink veröffentlicht nur den vollständig geschriebenen
        // Snapshot und überschreibt keine bereits vorhandene Sicherung.
        linkSync(temporaer, sicherung)
      } catch (fehler) {
        if (!existsSync(sicherung)) throw fehler
      }
    }

    if (sha256Datei(temporaer) !== sha256Datei(sicherung)) {
      throw new Error('Die vorhandene Sicherung enthält einen anderen Datenbestand.')
    }
    pruefeSicherung(sicherung, bisherigeVersion)
  } catch (fehler) {
    throw new Error(
      `Die erforderliche Sicherung des Datenbestands vor der Datenbankaktualisierung konnte nicht erstellt oder geprüft werden (${sicherung}). Die Datenbank wurde nicht geändert. Prüfe Schreibrechte, freien Speicherplatz und ob eine vorhandene Sicherungsdatei zu diesem Datenbestand gehört. Sichere die Datei bei Bedarf manuell und starte die Hausverwaltung erneut.`,
      { cause: fehler },
    )
  } finally {
    if (existsSync(temporaer)) unlinkSync(temporaer)
  }
}

function sha256Datei(pfad: string): string {
  const datei = openSync(pfad, 'r')
  const hash = createHash('sha256')
  const block = Buffer.allocUnsafe(64 * 1024)
  try {
    let gelesen: number
    do {
      gelesen = readSync(datei, block, 0, block.length, null)
      if (gelesen > 0) hash.update(block.subarray(0, gelesen))
    } while (gelesen > 0)
  } finally {
    closeSync(datei)
  }
  return hash.digest('hex')
}

function pruefeSicherung(pfad: string, erwarteteVersion: number): void {
  const sicherung = new DatabaseSync(pfad, { readOnly: true })
  try {
    const pruefung = sicherung.prepare('PRAGMA quick_check').get()
    if (pruefung?.['quick_check'] !== 'ok') throw new Error('Die Sicherung ist beschädigt.')

    if (!hatAnwendungstabellen(sicherung)) throw new Error('Die Sicherung enthält keinen Datenbestand.')

    const angewendet = angewandteMigrationen(sicherung)
    const version = letzteAngewandteVersion(angewendet)
    if (version !== erwarteteVersion) {
      throw new Error('Die vorhandene Sicherung gehört zu einem anderen Datenbankstand.')
    }
  } finally {
    sicherung.close()
  }
}

/**
 * Löscht eine Zeile, solange nichts darauf verweist. Was verweist, weiß allein
 * die Datenbank — ihre Fremdschlüssel kennen auch die Verweise späterer
 * Migrationen, eine hier gepflegte Liste veraltete genau dann, wenn sie gebraucht
 * würde. Ein Anstoß wird zum `Eingabefehler`.
 */
export function loescheOhneVerweis(
  datenbank: DatabaseSync,
  tabelle: 'einheit' | 'eigentuemer' | 'mietverhaeltnis' | 'bankkonto',
  id: number,
  was: string,
): void {
  datenbank.exec('BEGIN')
  try {
    const ergebnis = datenbank.prepare(`DELETE FROM ${tabelle} WHERE id = ?`).run(id)
    if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannt: ${was} ${id}`)
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    if (fehler instanceof Error && fehler.message.includes('FOREIGN KEY constraint failed')) {
      throw new Eingabefehler(
        `${was} ${id} ist nicht löschbar, weil noch etwas darauf verweist.`,
      )
    }
    throw fehler
  }
}
