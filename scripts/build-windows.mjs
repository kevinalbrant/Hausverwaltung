import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { packager } from '@electron/packager'
import electronChecksums from 'electron/checksums.json' with { type: 'json' }
import { build } from 'esbuild'

if (process.platform !== 'win32') throw new Error('Das Windows-Paket muss auf Windows gebaut werden.')

const wurzel = fileURLToPath(new URL('../', import.meta.url))
const paket = JSON.parse(await readFile(join(wurzel, 'package.json'), 'utf8'))
const ausgabe = join(wurzel, 'output', 'windows')
const arbeit = await mkdtemp(join(tmpdir(), 'hausverwaltung-windows-'))

try {
  await mkdir(ausgabe, { recursive: true })
  const quelle = join(arbeit, 'app')
  await mkdir(quelle)
  await cp(join(wurzel, 'dist'), join(quelle, 'web'), { recursive: true })
  await writeFile(join(quelle, 'package.json'), JSON.stringify({
    name: paket.name,
    productName: 'Hausverwaltung',
    version: paket.version,
    type: 'module',
    main: 'main.mjs',
  }))
  await build({
    entryPoints: [join(wurzel, 'src', 'macos', 'main.ts')],
    outfile: join(quelle, 'main.mjs'),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    external: ['electron'],
  })

  const [app] = await packager({
    dir: quelle,
    out: arbeit,
    name: 'Hausverwaltung',
    arch: 'x64',
    platform: 'win32',
    electronVersion: paket.devDependencies.electron,
    asar: true,
    prune: false,
    download: { cacheRoot: join(ausgabe, '.cache'), checksums: electronChecksums },
  })

  const installer = join(ausgabe, `Hausverwaltung-${paket.version}-Windows-x64-Setup.exe`)
  const makensis = [
    'makensis.exe',
    join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'NSIS', 'makensis.exe'),
    join(process.env.ProgramFiles ?? 'C:\\Program Files', 'NSIS', 'makensis.exe'),
  ].find((kandidat) => kandidat === 'makensis.exe' || existsSync(kandidat))
  if (!makensis) throw new Error('NSIS wurde nicht gefunden. Installiere NSIS und stelle sicher, dass makensis.exe verfügbar ist.')

  execFileSync(makensis, [
    `/DVERSION=${paket.version}`,
    `/DSOURCE_DIR=${app}`,
    `/DOUT_FILE=${installer}`,
    join(wurzel, 'installer', 'windows.nsi'),
  ], { stdio: 'inherit' })
  console.log(installer)
} finally {
  await rm(arbeit, { recursive: true, force: true })
}
