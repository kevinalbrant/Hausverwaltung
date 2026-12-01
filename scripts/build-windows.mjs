import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { packager } from '@electron/packager'
import electronChecksums from 'electron/checksums.json' with { type: 'json' }
import { Arch, build as buildInstaller, Platform } from 'electron-builder'
import { build } from 'esbuild'

const wurzel = fileURLToPath(new URL('../', import.meta.url))
const paket = JSON.parse(await readFile(join(wurzel, 'package.json'), 'utf8'))
const ausgabe = join(wurzel, 'output', 'windows')
const arbeit = await mkdtemp(join(tmpdir(), 'hausverwaltung-windows-'))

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
    arch: 'x64',
    platform: 'win32',
    electronVersion: paket.devDependencies.electron,
    asar: true,
    prune: false,
    download: { cacheRoot: join(ausgabe, '.cache'), checksums: electronChecksums },
  })

  await buildInstaller({
    targets: Platform.WINDOWS.createTarget(['nsis'], Arch.x64),
    prepackaged: paketordner,
    publish: 'never',
    config: {
      appId: 'de.hausverwaltung.desktop',
      productName: 'Hausverwaltung',
      artifactName: 'Hausverwaltung-Windows-x64-Setup.exe',
      directories: { output: ausgabe },
      forceCodeSigning: false,
      win: { forceCodeSigning: false, signAndEditExecutable: false },
      nsis: {
        oneClick: true,
        perMachine: false,
        allowElevation: false,
        runAfterFinish: true,
        createStartMenuShortcut: true,
        createDesktopShortcut: false,
        shortcutName: 'Hausverwaltung',
      },
    },
  })

  console.log(join(ausgabe, 'Hausverwaltung-Windows-x64-Setup.exe'))
} finally {
  await rm(arbeit, { recursive: true, force: true })
}
