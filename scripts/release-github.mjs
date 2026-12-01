import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { compareVersions } from 'compare-versions'

import { normalizeArchive } from './lib/update-archive.mjs'

const root = path.resolve(import.meta.dirname, '..')
const repo = 'X1angyuLu/TunnelMaster'
const args = process.argv.slice(2)
const option = (name) => {
  const i = args.indexOf(name)
  return i < 0 ? undefined : args[i + 1]
}
const publish = args.includes('--publish')
const version = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json')),
).version
const tag = `v${version}`
const arch = os.arch() === 'arm64' ? 'aarch64' : 'x86_64'
const platform = `darwin-${arch}`
const output = path.join(root, 'release.local', tag)
const key =
  process.env.TAURI_SIGNING_PRIVATE_KEY_PATH ??
  path.join(os.homedir(), '.config/TunnelMaster/signing/updater.key')
const run = (file, argv, options = {}) =>
  execFileSync(file, argv, { cwd: root, stdio: 'inherit', ...options })
const capture = (file, argv) =>
  run(file, argv, { stdio: 'pipe', encoding: 'utf8' }).trim()
const sha = (file) =>
  createHash('sha256').update(fs.readFileSync(file)).digest('hex')

if (process.platform !== 'darwin')
  throw new Error('This publisher currently packages macOS releases only.')
if (!fs.existsSync(key)) throw new Error(`Missing signing key: ${key}`)
if (publish) {
  if (capture('git', ['branch', '--show-current']) !== 'main')
    throw new Error('Publish from main.')
  if (capture('git', ['status', '--porcelain']))
    throw new Error('Commit changes before publishing.')
  const remote = capture('gh', [
    'api',
    `repos/${repo}/commits/main`,
    '--jq',
    '.sha',
  ])
  if (remote !== capture('git', ['rev-parse', 'HEAD']))
    throw new Error('Push main before publishing.')
  if (
    spawnSync('gh', ['release', 'view', tag, '--repo', repo], {
      stdio: 'ignore',
    }).status === 0
  ) {
    throw new Error(`${tag} already exists; published releases are immutable.`)
  }
}
fs.mkdirSync(output, { recursive: true })
const artifact = option('--artifact')
if (!artifact) {
  run('pnpm', ['tauri', 'build', '--bundles', 'app', '--', '--locked'], {
    env: {
      CARGO_PROFILE_RELEASE_DEBUG: '0',
      CARGO_PROFILE_RELEASE_STRIP: 'symbols',
      CARGO_PROFILE_RELEASE_LTO: 'false',
      CARGO_PROFILE_RELEASE_CODEGEN_UNITS: '16',
      ...process.env,
      pnpm_config_verify_deps_before_run: 'false',
      TAURI_SIGNING_PRIVATE_KEY: key,
      TAURI_SIGNING_PRIVATE_KEY_PASSWORD:
        process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD ?? '',
    },
  })
}
const archive = path.join(output, `TunnelMaster_${version}_${arch}.app.tar.gz`)
await normalizeArchive(
  path.resolve(
    root,
    artifact ?? 'target/release/bundle/macos/TunnelMaster.app.tar.gz',
  ),
  archive,
)
const plist = execFileSync('tar', [
  '-xOf',
  archive,
  'TunnelMaster.app/Contents/Info.plist',
])
const artifactVersion = execFileSync(
  'plutil',
  ['-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', '-'],
  { input: plist, encoding: 'utf8' },
).trim()
if (artifactVersion !== version)
  throw new Error(`Installer is v${artifactVersion}, expected v${version}.`)
run(
  path.join(root, 'node_modules/.bin/tauri'),
  [
    'signer',
    'sign',
    '--private-key-path',
    key,
    '--app-version',
    version,
    archive,
  ],
  {
    env: {
      ...process.env,
      TAURI_SIGNING_PRIVATE_KEY_PASSWORD:
        process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD ?? '',
    },
  },
)
const download = `https://github.com/${repo}/releases/download/${tag}/`
const entry = {
  url: download + path.basename(archive),
  signature: fs.readFileSync(`${archive}.sig`, 'utf8').trim(),
}
const assets = [archive, `${archive}.sig`]
let previousArchive = option('--previous-archive')
let previousVersion = option('--previous-version')
if (Boolean(previousArchive) !== Boolean(previousVersion))
  throw new Error('Specify both --previous-archive and --previous-version.')
if (!previousArchive) {
  const previousDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'tunnelmaster-release-'),
  )
  try {
    run(
      'gh',
      [
        'release',
        'download',
        '--repo',
        repo,
        '--pattern',
        'latest.json',
        '--dir',
        previousDir,
      ],
      { stdio: 'pipe' },
    )
    const previous = JSON.parse(
      fs.readFileSync(path.join(previousDir, 'latest.json')),
    )
    if (previous.version !== version && previous.platforms?.[platform]) {
      const previousURL = new URL(previous.platforms[platform].url)
      if (
        previousURL.origin !== 'https://github.com' ||
        !previousURL.pathname.startsWith(`/${repo}/releases/download/`)
      ) {
        throw new Error('Unexpected previous release location.')
      }
      previousVersion = previous.version
      const name = path.basename(previousURL.pathname)
      run('gh', [
        'release',
        'download',
        `v${previousVersion}`,
        '--repo',
        repo,
        '--pattern',
        name,
        '--dir',
        previousDir,
      ])
      previousArchive = path.join(previousDir, name)
    }
  } catch (error) {
    console.warn(
      `No downloadable previous release; publishing a full installer. ${error.message.split('\n')[0]}`,
    )
  }
}
if (previousArchive && compareVersions(previousVersion, version) < 0) {
  const patch = path.join(
    output,
    `TunnelMaster_${previousVersion}_to_${version}_${arch}.zst`,
  )
  const result = spawnSync(
    'zstd',
    [
      '--patch-from',
      path.resolve(previousArchive),
      archive,
      '-o',
      patch,
      '-f',
      '-q',
    ],
    { stdio: 'inherit' },
  )
  if (
    result.status === 0 &&
    fs.statSync(patch).size < fs.statSync(archive).size * 0.8
  ) {
    const restored = `${patch}.check`
    run('zstd', [
      '-d',
      '--patch-from',
      path.resolve(previousArchive),
      patch,
      '-o',
      restored,
      '-f',
      '-q',
    ])
    if (sha(restored) !== sha(archive))
      throw new Error('Delta reconstruction failed.')
    fs.rmSync(restored)
    entry.delta = {
      from_version: previousVersion,
      base_sha256: sha(previousArchive),
      patch_sha256: sha(patch),
      sha256: sha(archive),
      size: fs.statSync(archive).size,
      patch_size: fs.statSync(patch).size,
      url: download + path.basename(patch),
    }
    assets.push(patch)
    console.log(
      `Delta: ${((100 * entry.delta.patch_size) / entry.delta.size).toFixed(1)}% of full download.`,
    )
  } else {
    fs.rmSync(patch, { force: true })
    console.log(
      'Delta would not save enough bandwidth; using the full installer.',
    )
  }
}
const notes = option('--notes')
  ? fs.readFileSync(option('--notes'), 'utf8')
  : 'Signed automatic updates with incremental downloads when available. Downloads in the background and installs on next launch.'
const manifest = path.join(output, 'latest.json')
fs.writeFileSync(
  manifest,
  `${JSON.stringify({ version, notes, pub_date: new Date().toISOString(), platforms: { [platform]: entry } }, null, 2)}\n`,
)
assets.push(manifest)
if (publish) {
  const notesFile = path.join(output, 'release-notes.txt')
  fs.writeFileSync(notesFile, notes)
  run('gh', [
    'release',
    'create',
    tag,
    ...assets,
    '--repo',
    repo,
    '--target',
    capture('git', ['rev-parse', 'HEAD']),
    '--draft',
    '--title',
    `TunnelMaster ${version}`,
    '--notes-file',
    notesFile,
  ])
  run('gh', [
    'release',
    'edit',
    tag,
    '--repo',
    repo,
    '--draft=false',
    '--latest',
  ])
}
console.log(`${publish ? 'Published' : 'Prepared'} ${tag}: ${output}`)
