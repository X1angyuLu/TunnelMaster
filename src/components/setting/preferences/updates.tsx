import SystemUpdateAltRounded from '@mui/icons-material/SystemUpdateAltRounded'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material'
import type { Update } from '@tauri-apps/plugin-updater'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { DialogRef } from '@/components/base'
import { useUpdate } from '@/hooks/use-update'
import { useVerge } from '@/hooks/use-verge'
import { openExternalUrl } from '@/utils/open-external-url'
import { version } from '@root/package.json'

import { UpdateViewer } from '../mods/update-viewer'

import { PreferenceAction, PreferenceSection, PreferenceToggle } from './common'

export function UpdatePreferences() {
  const { t } = useTranslation()
  const { verge } = useVerge()
  const { checkUpdate } = useUpdate(false)
  const [checking, setChecking] = useState(false)
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState<string>()
  const [update, setUpdate] = useState<Update | null>(null)
  const viewerRef = useRef<DialogRef>(null)
  const p = 'settings.preferences'
  const check = async () => {
    setChecking(true)
    setError(undefined)
    try {
      const { data } = await checkUpdate()
      setUpdate(data)
      setChecked(true)
    } catch (failure) {
      setError(String(failure))
    } finally {
      setChecking(false)
    }
  }
  return (
    <>
      <UpdateViewer ref={viewerRef} update={update} />
      <Box
        sx={{
          borderRadius: 3,
          p: 3,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'action.hover',
              color: 'text.secondary',
            }}
          >
            <SystemUpdateAltRounded />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 16, fontWeight: 650 }}>
              TunnelMaster
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t(`${p}.currentVersion`, { version })}
            </Typography>
          </Box>
          <Chip
            size="small"
            label={t(`${p}.stableChannel`)}
            variant="outlined"
          />
        </Stack>
        <Typography sx={{ fontSize: 13, my: 2, color: 'text.secondary' }}>
          {t(`${p}.updateSchedule`)}
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
        >
          <Button
            variant="contained"
            size="small"
            disableElevation
            disabled={checking}
            onClick={() => void check()}
            startIcon={
              checking ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <SystemUpdateAltRounded />
              )
            }
            sx={{ textTransform: 'none' }}
          >
            {t(
              checking
                ? `${p}.checking`
                : 'settings.components.verge.advanced.fields.checkUpdates',
            )}
          </Button>
          {checked && !update && (
            <Typography variant="body2" color="success.main" role="status">
              {t(`${p}.upToDate`)}
            </Typography>
          )}
          {update && (
            <Button size="small" onClick={() => viewerRef.current?.open()}>
              {t(`${p}.availableVersion`, { version: update.version })}
            </Button>
          )}
        </Stack>
        {error && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {t(`${p}.updateFailed`)} {error}
          </Alert>
        )}
      </Box>
      <PreferenceSection title={t(`${p}.automaticUpdates`)}>
        <PreferenceToggle
          field="auto_check_update"
          fallback
          title={t('settings.modals.misc.fields.autoCheckUpdate')}
          description={t(`${p}.autoCheckHint`)}
        />
        <PreferenceToggle
          field="auto_install_update"
          fallback
          disabled={verge?.auto_check_update === false}
          title={t('settings.modals.misc.fields.autoInstallUpdate')}
          description={t('settings.modals.misc.fields.autoInstallUpdateHint')}
        />
        <PreferenceAction
          title={t(`${p}.releaseNotes`)}
          action={t(`${p}.view`)}
          onClick={() =>
            openExternalUrl(
              'https://github.com/X1angyuLu/TunnelMaster/releases',
            )
          }
        />
      </PreferenceSection>
      <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>
        {t(`${p}.incrementalHint`)}
      </Typography>
    </>
  )
}
