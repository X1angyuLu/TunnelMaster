import { execFileSync } from 'node:child_process'
import {
  copyFile,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const icons = join(root, 'src-tauri/icons')
const mark = await readFile(
  join(root, 'src/assets/image/tunnelmaster-mark.svg'),
  'utf8',
)
const body = mark.replace(/<svg[^>]*>/u, '').replace('</svg>', '')
const temporary = await mkdtemp(join(tmpdir(), 'tunnelmaster-brand-'))
const rasterize = (input, output, sizes = []) => {
  execFileSync('pnpm', ['tauri', 'icon', input, '--output', output, ...sizes], {
    cwd: root,
    stdio: 'pipe',
  })
}

try {
  const app = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<defs>
  <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#193D47"/><stop offset="1" stop-color="#081B27"/>
  </linearGradient>
  <radialGradient id="light" cx=".14" cy="0" r="1">
    <stop stop-color="#70CAC5" stop-opacity=".23"/><stop offset="1" stop-color="#70CAC5" stop-opacity="0"/>
  </radialGradient>
  <filter id="shadow" x="-.2" y="-.2" width="1.4" height="1.5">
    <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#081B27" flood-opacity=".20"/>
  </filter>
</defs>
<rect x="64" y="56" width="896" height="896" rx="204" fill="url(#sea)" filter="url(#shadow)"/>
<rect x="64" y="56" width="896" height="896" rx="204" fill="url(#light)"/>
<rect x="65" y="57" width="894" height="894" rx="203" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"/>
<g transform="translate(155 147) scale(21)" color="#E6F6F3" fill="none">
${body.replace('fill="currentColor"', 'fill="#E9B58F"')}
</g>
</svg>`
  const appSource = join(root, 'src/assets/image/tunnelmaster-app.svg')
  await writeFile(appSource, app)
  rasterize(appSource, join(temporary, 'app'))
  for (const name of await readdir(join(temporary, 'app'))) {
    if (/\.(png|icns|ico)$/u.test(name)) {
      await copyFile(join(temporary, 'app', name), join(icons, name))
    }
  }
  await copyFile(
    join(icons, 'icon.ico'),
    join(root, 'src/assets/image/logo.ico'),
  )
  for (const state of ['active', 'idle']) {
    const glyph = body.replaceAll('currentColor', '#fff')
    const content =
      state === 'active'
        ? glyph
        : `
<defs><mask id="cut"><rect width="34" height="34" fill="white"/>
<path d="M5 4L30 29" stroke="black" stroke-width="6" stroke-linecap="round"/></mask></defs>
<g mask="url(#cut)">${glyph}</g>
<path d="M5 4L30 29" stroke="white" stroke-width="2.5" stroke-linecap="round"/>`
    const source = join(temporary, `${state}.svg`)
    await writeFile(
      source,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34" fill="none">${content}</svg>`,
    )
    rasterize(source, join(temporary, state), ['--png', '48'])
    await copyFile(
      join(temporary, state, '48x48.png'),
      join(icons, `tunnelmaster-tray-${state}.png`),
    )
  }
  console.log(
    'Generated application icons, favicon, and both menu-bar states from the vector mark.',
  )
} finally {
  await rm(temporary, { recursive: true, force: true })
}
