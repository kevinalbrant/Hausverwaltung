import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { packager } from '@electron/packager'
import electronChecksums from 'electron/checksums.json' with { type: 'json' }
import { build } from 'esbuild'

if (process.platform !== 'darwin') throw new Error('Die DMG muss auf macOS gebaut werden.')

const wurzel = fileURLToPath(new URL('../', import.meta.url))
const paket = JSON.parse(await readFile(join(wurzel, 'package.json'), 'utf8'))
const ausgabe = join(wurzel, 'output', 'macos')
const arbeit = await mkdtemp(join(tmpdir(), 'hausverwaltung-macos-'))
const architektur = 'arm64'

try {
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
    entryPoints: [join(wurzel, 'src', 'desktop', 'main.ts')],
    outfile: join(quelle, 'main.mjs'),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    external: ['electron'],
  })

  const [paketordner] = await packager({
    dir: quelle,
    out: arbeit,
    name: 'Hausverwaltung',
    appBundleId: 'de.hausverwaltung.desktop',
    arch: architektur,
    platform: 'darwin',
    electronVersion: paket.devDependencies.electron,
    asar: true,
    prune: false,
    osxSign: {
      identity: '-',
      identityValidation: false,
      preAutoEntitlements: false,
      optionsForFile: () => ({ hardenedRuntime: false, signatureFlags: '0x0' }),
      continueOnError: false,
    },
    download: { cacheRoot: join(ausgabe, '.cache'), checksums: electronChecksums },
  })

  const volume = join(arbeit, 'volume')
  await mkdir(volume)
  await rename(join(paketordner, 'Hausverwaltung.app'), join(volume, 'Hausverwaltung.app'))
  await symlink('/Applications', join(volume, 'Programme'))
  const dateiname = `Hausverwaltung-${paket.version}-macOS-${architektur}.dmg`
  const image = join(arbeit, dateiname)
  execFileSync('hdiutil', [
    'create', '-srcfolder', volume, '-volname', 'Hausverwaltung', '-format', 'UDZO', image,
  ], { stdio: 'inherit' })

  await mkdir(ausgabe, { recursive: true })
  await rename(image, join(ausgabe, dateiname))
  console.log(join(ausgabe, dateiname))
} finally {
  await rm(arbeit, { recursive: true, force: true })
}
