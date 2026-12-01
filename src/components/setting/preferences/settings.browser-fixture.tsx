import '@/assets/styles/page.scss'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { mockIPC, mockWindows } from '@tauri-apps/api/mocks'
import i18next from 'i18next'
import { createRoot } from 'react-dom/client'
import { initReactI18next } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { SWRConfig } from 'swr'

import layout from '@/locales/en/layout.json'
import settings from '@/locales/en/settings.json'
import shared from '@/locales/en/shared.json'
import usage from '@/locales/en/usage.json'
import zhSettings from '@/locales/zh/settings.json'
import zhUsage from '@/locales/zh/usage.json'
import { useLoadingOverlay } from '@/pages/_layout/hooks/use-loading-overlay'
import { ThemeModeProvider } from '@/services/states'

const config: Record<string, unknown> = {
  language: 'en',
  theme_mode: 'system',
  enable_auto_launch: false,
  enable_silent_start: false,
  auto_check_update: true,
  auto_install_update: true,
}
let manualChecks = 0
let rejectSave = false
mockWindows('main')
mockIPC((command, payload) => {
  if (command === 'get_verge_config') return { ...config }
  if (command === 'patch_verge_config') {
    if (rejectSave) throw new Error('Fixture refused save')
    Object.assign(
      config,
      (payload as { payload: Record<string, unknown> }).payload,
    )
    return
  }
  if (command === 'plugin:updater|check') {
    manualChecks += 1
    return null
  }
  if (command === 'get_tunnelmaster_do_settings')
    return { dropletId: '123', storage: 'localFile', keychainAvailable: false }
  if (command === 'plugin:window|is_visible') return true
  if (command === 'plugin:event|listen') return 0
  if (command === 'plugin:event|unlisten' || command === 'plugin:event|emit')
    return
  throw new Error(`Unexpected settings command ${command}`)
})
const check = (value: unknown, message: string) => {
  if (!value) throw new Error(message)
}
const waitFor = async (condition: () => unknown, message: string) => {
  for (let i = 0; i < 100; i += 1) {
    if (condition()) return
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  throw new Error(message)
}
const button = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('button, [role="button"]')].find(
    (item) => item.textContent?.trim() === text,
  )
const toggle = (label: string) =>
  document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)
async function run() {
  const { default: SettingPage } = await import('@/pages/settings')
  await i18next.use(initReactI18next).init({
    lng: 'en',
    resources: {
      en: { translation: { settings, usage, layout, shared } },
      zh: { translation: { settings: zhSettings, usage: zhUsage } },
    },
  })
  document.body.style.width = '100%'
  document.body.style.margin = '0'
  document.querySelector<HTMLElement>('main')!.style.height = '100vh'
  const dark = matchMedia('(prefers-color-scheme: dark)').matches
  const theme = createTheme({
    typography: { fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif' },
    palette: {
      mode: dark ? 'dark' : 'light',
      primary: { main: '#33899b' },
      background: {
        default: dark ? '#1e2025' : '#f6f7f8',
        paper: dark ? '#282b31' : '#fff',
      },
    },
  })
  const Preview = () => {
    useLoadingOverlay(true)
    return <SettingPage />
  }
  const root = createRoot(document.querySelector('main')!)
  root.render(
    <SWRConfig value={{}}>
      <ThemeModeProvider initialState="light">
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <MemoryRouter initialEntries={['/settings']}>
            <Preview />
          </MemoryRouter>
        </ThemeProvider>
      </ThemeModeProvider>
    </SWRConfig>,
  )
  await waitFor(
    () => toggle('Auto Launch')?.disabled === false,
    'General settings did not load',
  )
  toggle('Auto Launch')?.click()
  await waitFor(
    () => config.enable_auto_launch === true && toggle('Auto Launch')?.checked,
    'Saved preference did not reconcile',
  )
  rejectSave = true
  toggle('Silent Start')?.click()
  await waitFor(
    () => toggle('Silent Start')?.disabled === false,
    'Failed setting did not unlock',
  )
  check(
    config.enable_silent_start === false && !toggle('Silent Start')?.checked,
    'Rejected save appeared applied',
  )
  rejectSave = false
  button('Software updates')?.click()
  await waitFor(
    () => toggle('Auto Check Update')?.disabled === false,
    'Update settings did not open',
  )
  check(
    !document.body.textContent?.includes('{version}'),
    'Version interpolation is broken',
  )
  toggle('Auto Check Update')?.click()
  await waitFor(
    () => config.auto_check_update === false,
    'Auto-check setting was not saved',
  )
  await waitFor(
    () => toggle('Install Updates Automatically')?.disabled,
    'Auto-install was editable with checks off',
  )
  button('Check for Updates')?.click()
  await waitFor(
    () =>
      manualChecks === 1 &&
      document.body.textContent?.includes('You’re up to date'),
    'Manual check failed while automatic checks were disabled',
  )
  button('Menu bar & usage')?.click()
  await waitFor(
    () => document.body.textContent?.includes('DigitalOcean · #123'),
    'Server monitoring settings were not shown',
  )
  check(
    document.body.textContent?.includes('Private file on this Mac'),
    'Credential storage was misrepresented',
  )
  const search = document.querySelector<HTMLInputElement>(
    'input[aria-label="Search settings…"]',
  )!
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )!.set!.call(search, 'incremental')
  search.dispatchEvent(new Event('input', { bubbles: true }))
  await waitFor(
    () =>
      document
        .querySelector('[aria-current="page"]')
        ?.textContent?.includes('Software updates'),
    'Search did not find the update section',
  )
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )!.set!.call(search, '')
  search.dispatchEvent(new Event('input', { bubbles: true }))
  button('Software updates')?.click()
  await waitFor(
    () => toggle('Auto Check Update')?.disabled === false,
    'Update settings did not return',
  )
  toggle('Auto Check Update')?.click()
  await waitFor(
    () => config.auto_check_update === true,
    'Automatic update preference could not be restored',
  )
  await i18next.changeLanguage('zh')
  await waitFor(
    () => document.body.textContent?.includes('软件更新'),
    'Translated settings did not render',
  )
  await waitFor(
    () =>
      !document.getElementById('initial-loading-overlay') ||
      document.getElementById('initial-loading-overlay')?.dataset.hidden ===
        'true',
    'Startup overlay covers the settings page',
  )
  const panel = document.querySelector('[data-tunnelmaster-preferences]')!
  check(
    panel.getBoundingClientRect().right <= innerWidth + 1,
    'Settings overflow the viewport',
  )
}
export const done = run().then(
  () => ({ passed: true }),
  (error: unknown) => ({
    passed: false,
    failure: error instanceof Error ? error.stack : String(error),
  }),
)
