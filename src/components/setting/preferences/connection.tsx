import { Stack } from '@mui/material'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import type { DialogRef } from '@/components/base'
import ProxyControlSwitches from '@/components/shared/proxy-control-switches'
import { showNotice } from '@/services/notice-service'

import { SysproxyViewer } from '../mods/sysproxy-viewer'
import { TunViewer } from '../mods/tun-viewer'
import SettingClash from '../setting-clash'

import { PreferenceAction, PreferenceSection, PreferenceToggle } from './common'

export function ConnectionPreferences() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const sysproxyRef = useRef<DialogRef>(null)
  const tunRef = useRef<DialogRef>(null)
  const p = 'settings.preferences'
  return (
    <>
      <SysproxyViewer ref={sysproxyRef} />
      <TunViewer ref={tunRef} />
      <PreferenceSection
        title={t(`${p}.connectionControl`)}
        description={t(`${p}.connectionHint`)}
      >
        <ProxyControlSwitches
          label={t('settings.sections.system.toggles.systemProxy')}
          onError={showNotice.error}
        />
        <ProxyControlSwitches
          label={t('settings.sections.system.toggles.tunMode')}
          onError={showNotice.error}
        />
        <PreferenceAction
          title={t(`${p}.systemProxyDetails`)}
          action={t(`${p}.configure`)}
          onClick={() => sysproxyRef.current?.open()}
        />
        <PreferenceAction
          title={t(`${p}.tunDetails`)}
          action={t(`${p}.configure`)}
          onClick={() => tunRef.current?.open()}
        />
      </PreferenceSection>
      <PreferenceSection
        title={t(`${p}.routing`)}
        description={t(`${p}.routingHint`)}
      >
        <PreferenceAction
          title={t(`${p}.profiles`)}
          action={t(`${p}.open`)}
          onClick={() => navigate('/profile')}
        />
        <PreferenceAction
          title={t(`${p}.rules`)}
          action={t(`${p}.open`)}
          onClick={() => navigate('/rules')}
        />
        <PreferenceToggle
          field="auto_close_connection"
          fallback
          title={t('settings.modals.misc.fields.autoCloseConnections')}
          description={t('settings.modals.misc.tooltips.autoCloseConnections')}
        />
      </PreferenceSection>
      <details>
        <summary
          style={{ cursor: 'pointer', fontSize: 13, padding: '8px 4px' }}
        >
          {t(`${p}.advancedNetwork`)}
        </summary>
        <Stack
          sx={{
            mt: 1,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            borderRadius: 2.5,
          }}
        >
          <SettingClash
            title={t(`${p}.advancedNetwork`)}
            onError={showNotice.error}
          />
        </Stack>
      </details>
    </>
  )
}
