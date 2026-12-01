import { Alert } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { UsageCredentialsDialog } from '@/components/usage/usage-credentials-dialog'
import { tunnelmasterUsage, type UsageDoSettings } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { setCacheData, useQuery } from '@/services/query-client'

import {
  PreferenceAction,
  PreferenceRow,
  PreferenceSection,
  PreferenceSelect,
  PreferenceToggle,
} from './common'

export function StatisticsPreferences() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const p = 'settings.preferences'
  const [configuring, setConfiguring] = useState(false)
  const settings = useQuery({
    queryKey: ['usage', 'do-settings'],
    queryFn: tunnelmasterUsage.settings,
    retry: false,
    refetchOnWindowFocus: true,
  })
  const changeCredentials = async (write: () => Promise<UsageDoSettings>) => {
    const result = await mutate(write, {
      id: 'tunnelmaster-do-credentials',
      errorNotice: false,
    })
    if (result.ok) await setCacheData(['usage', 'do-settings'], result.value)
  }
  return (
    <>
      <PreferenceSection title={t(`${p}.menuBehavior`)}>
        <PreferenceSelect
          field="tray_event"
          title={t('settings.components.verge.basic.fields.trayClickEvent')}
          fallback="usage"
          options={[
            { value: 'usage', label: t('usage.title') },
            { value: 'main_window', label: t(`${p}.showMain`) },
            { value: 'tray_menu', label: t(`${p}.showMenu`) },
            { value: 'disable', label: t(`${p}.doNothing`) },
          ]}
        />
        <PreferenceToggle
          field="enable_tray_speed"
          title={t(`${p}.traySpeed`)}
          description={t(`${p}.traySpeedHint`)}
        />
        <PreferenceToggle
          field="traffic_graph"
          fallback
          title={t(`${p}.homeChart`)}
        />
      </PreferenceSection>
      <PreferenceSection
        title={t(`${p}.history`)}
        description={t(`${p}.historyHint`)}
      >
        <PreferenceRow
          title={t(`${p}.retention`)}
          description={t(`${p}.retentionHint`)}
        >
          {t(`${p}.oneYear`)}
        </PreferenceRow>
        <PreferenceAction
          title={t(`${p}.historyDashboard`)}
          action={t(`${p}.open`)}
          onClick={() => navigate('/usage')}
        />
      </PreferenceSection>
      <PreferenceSection
        title={t(`${p}.serverMonitoring`)}
        description={t(`${p}.serverHint`)}
      >
        {settings.error != null && (
          <Alert severity="warning">{t(`${p}.monitoringUnavailable`)}</Alert>
        )}
        <PreferenceRow
          title={t(`${p}.monitoringServer`)}
          description={
            settings.data?.dropletId
              ? `DigitalOcean · #${settings.data.dropletId}`
              : t(`${p}.notConfigured`)
          }
        />
        <PreferenceRow
          title={t(`${p}.credentialStorage`)}
          description={
            settings.data?.storage === 'localFile'
              ? t(`${p}.localCredentials`)
              : settings.data?.storage === 'keychain'
                ? t(`${p}.keychainCredentials`)
                : t(`${p}.notConfigured`)
          }
        />
        <PreferenceAction
          title={t(`${p}.monitoringCredentials`)}
          action={t(`${p}.configure`)}
          onClick={() => setConfiguring(true)}
        />
      </PreferenceSection>
      {configuring && (
        <UsageCredentialsDialog
          settings={settings.data}
          onClose={() => setConfiguring(false)}
          onChange={changeCredentials}
        />
      )}
    </>
  )
}
