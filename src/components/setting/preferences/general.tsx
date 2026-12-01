import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import type { DialogRef } from '@/components/base'
import { navigationItems } from '@/pages/_navigation-meta'
import { supportedLanguages } from '@/services/i18n'

import { HotkeyViewer } from '../mods/hotkey-viewer'
import { ThemeViewer } from '../mods/theme-viewer'

import {
  PreferenceAction,
  PreferenceSection,
  PreferenceSelect,
  PreferenceToggle,
} from './common'

export function GeneralPreferences() {
  const { t } = useTranslation()
  const themeRef = useRef<DialogRef>(null)
  const hotkeysRef = useRef<DialogRef>(null)
  const p = 'settings.preferences'
  const nativeNames: Record<string, string> = {
    zh: '简体中文',
    zhtw: '繁體中文',
    en: 'English',
    ru: 'Русский',
    fa: 'فارسی',
    tt: 'Татар',
    id: 'Bahasa Indonesia',
    ar: 'العربية',
    ko: '한국어',
    tr: 'Türkçe',
    de: 'Deutsch',
    es: 'Español',
    jp: '日本語',
    pt: 'Português',
  }
  return (
    <>
      <ThemeViewer ref={themeRef} />
      <HotkeyViewer ref={hotkeysRef} />
      <PreferenceSection title={t(`${p}.appearance`)}>
        <PreferenceSelect
          field="language"
          title={t('settings.components.verge.basic.fields.language')}
          fallback="zh"
          options={supportedLanguages.map((value) => ({
            value,
            label: nativeNames[value] ?? value,
          }))}
        />
        <PreferenceSelect
          field="theme_mode"
          title={t('settings.components.verge.basic.fields.themeMode')}
          fallback="system"
          options={(['system', 'light', 'dark'] as const).map((value) => ({
            value,
            label: t(`${p}.theme.${value}`),
          }))}
        />
        <PreferenceAction
          title={t(`${p}.customAppearance`)}
          action={t(`${p}.configure`)}
          onClick={() => themeRef.current?.open()}
        />
      </PreferenceSection>
      <PreferenceSection title={t(`${p}.startup`)}>
        <PreferenceToggle
          field="enable_auto_launch"
          title={t('settings.sections.system.fields.autoLaunch')}
        />
        <PreferenceToggle
          field="enable_silent_start"
          title={t('settings.sections.system.fields.silentStart')}
          description={t('settings.sections.system.tooltips.silentStart')}
        />
        <PreferenceSelect
          field="start_page"
          title={t('settings.components.verge.basic.fields.startPage')}
          fallback="/"
          options={Object.values(navigationItems).map((page) => ({
            value: page.path,
            label: t(page.label),
          }))}
        />
        <PreferenceAction
          title={t('settings.components.verge.basic.fields.hotkeySetting')}
          action={t(`${p}.configure`)}
          onClick={() => hotkeysRef.current?.open()}
        />
      </PreferenceSection>
    </>
  )
}
