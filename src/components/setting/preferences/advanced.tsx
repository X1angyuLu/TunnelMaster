import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import type { DialogRef } from '@/components/base'
import {
  exportDiagnosticInfo,
  openAppDir,
  openLogsDir,
  openDevTools,
} from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'

import { BackupViewer } from '../mods/backup-viewer'
import { ConfigViewer } from '../mods/config-viewer'
import { LiteModeViewer } from '../mods/lite-mode-viewer'
import { MiscViewer } from '../mods/misc-viewer'

import { PreferenceAction, PreferenceSection } from './common'

export function AdvancedPreferences() {
  const { t } = useTranslation()
  const p = 'settings.preferences'
  const backupRef = useRef<DialogRef>(null)
  const configRef = useRef<DialogRef>(null)
  const miscRef = useRef<DialogRef>(null)
  const liteRef = useRef<DialogRef>(null)
  return (
    <>
      <BackupViewer ref={backupRef} />
      <ConfigViewer ref={configRef} />
      <MiscViewer ref={miscRef} />
      <LiteModeViewer ref={liteRef} />
      <PreferenceSection title={t(`${p}.configuration`)}>
        <PreferenceAction
          title={t('settings.components.verge.advanced.fields.backupSetting')}
          action={t(`${p}.manage`)}
          onClick={() => backupRef.current?.open()}
        />
        <PreferenceAction
          title={t('settings.components.verge.advanced.fields.runtimeConfig')}
          action={t(`${p}.view`)}
          onClick={() => configRef.current?.open()}
        />
        <PreferenceAction
          title={t('settings.components.verge.advanced.fields.openConfDir')}
          action={t(`${p}.open`)}
          onClick={openAppDir}
        />
        <PreferenceAction
          title={t(
            'settings.components.verge.advanced.fields.liteModeSettings',
          )}
          action={t(`${p}.configure`)}
          onClick={() => liteRef.current?.open()}
        />
      </PreferenceSection>
      <PreferenceSection title={t(`${p}.diagnostics`)}>
        <PreferenceAction
          title={t('settings.components.verge.advanced.fields.openLogsDir')}
          action={t(`${p}.open`)}
          onClick={openLogsDir}
        />
        <PreferenceAction
          title={t(
            'settings.components.verge.advanced.fields.exportDiagnostics',
          )}
          action={t(`${p}.copy`)}
          onClick={async () => {
            const result = await mutate(() => exportDiagnosticInfo(), {
              id: 'export-diagnostic-info',
              errorNotice: false,
            })
            if (result.ok)
              showNotice.success(
                'shared.feedback.notifications.common.copySuccess',
              )
          }}
        />
        <PreferenceAction
          title={t('settings.components.verge.basic.fields.misc')}
          action={t(`${p}.configure`)}
          onClick={() => miscRef.current?.open()}
        />
        <PreferenceAction
          title={t('settings.components.verge.advanced.fields.openDevTools')}
          action={t(`${p}.open`)}
          onClick={async () => {
            await mutate(() => openDevTools(), {
              id: 'open-devtools',
              errorNotice: false,
            })
          }}
        />
      </PreferenceSection>
    </>
  )
}
