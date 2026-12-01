import {
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useState } from 'react'

import { useVerge } from '@/hooks/use-verge'
import { showNotice } from '@/services/notice-service'

export function PreferenceSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Stack spacing={1} data-preference-section>
      <Box sx={{ px: 0.5 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 650 }}>{title}</Typography>
        {description && (
          <Typography variant="caption" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      <Paper
        variant="outlined"
        sx={{
          borderRadius: 2.5,
          overflow: 'hidden',
          bgcolor: 'background.paper',
          borderColor: 'divider',
          boxShadow: '0 2px 8px rgba(0,0,0,.025)',
        }}
      >
        {children}
      </Paper>
    </Stack>
  )
}

export function PreferenceRow({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <Stack
      direction="row"
      spacing={2}
      data-preference-row
      sx={{
        px: 2.25,
        py: 1.6,
        alignItems: 'center',
        justifyContent: 'space-between',
        '& + [data-preference-row]': {
          borderTop: '1px solid',
          borderColor: 'divider',
        },
      }}
    >
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{title}</Typography>
        {description && (
          <Typography
            sx={{
              fontSize: 12,
              lineHeight: 1.6,
              mt: 0.35,
              color: 'text.secondary',
            }}
          >
            {description}
          </Typography>
        )}
      </Box>
      <Box sx={{ flexShrink: 0 }}>{children}</Box>
    </Stack>
  )
}

type BooleanPreference =
  | 'enable_auto_launch'
  | 'enable_silent_start'
  | 'enable_tray_speed'
  | 'traffic_graph'
  | 'auto_check_update'
  | 'auto_install_update'
  | 'auto_close_connection'
export function PreferenceToggle({
  field,
  title,
  description,
  fallback = false,
  disabled = false,
}: {
  field: BooleanPreference
  title: string
  description?: string
  fallback?: boolean
  disabled?: boolean
}) {
  const { verge, patchVerge } = useVerge()
  const [busy, setBusy] = useState(false)
  return (
    <PreferenceRow title={title} description={description}>
      <Switch
        size="small"
        slotProps={{ input: { 'aria-label': title } }}
        checked={verge?.[field] ?? fallback}
        disabled={disabled || busy || !verge}
        onChange={async (_, checked) => {
          setBusy(true)
          try {
            await patchVerge({ [field]: checked })
          } catch (error) {
            showNotice.error(error)
          } finally {
            setBusy(false)
          }
        }}
      />
    </PreferenceRow>
  )
}

export function PreferenceSelect({
  field,
  title,
  description,
  fallback,
  options,
}: {
  field: 'language' | 'theme_mode' | 'tray_event' | 'start_page'
  title: string
  description?: string
  fallback: string
  options: { value: string; label: string }[]
}) {
  const { verge, patchVerge } = useVerge()
  const [busy, setBusy] = useState(false)
  return (
    <PreferenceRow title={title} description={description}>
      <TextField
        select
        size="small"
        value={verge?.[field] ?? fallback}
        disabled={busy || !verge}
        slotProps={{ select: { inputProps: { 'aria-label': title } } }}
        sx={{
          minWidth: 140,
          maxWidth: 190,
          '& .MuiInputBase-input': { fontSize: 12 },
        }}
        onChange={async (event) => {
          setBusy(true)
          try {
            await patchVerge({ [field]: event.target.value })
          } catch (error) {
            showNotice.error(error)
          } finally {
            setBusy(false)
          }
        }}
      >
        {options.map(({ value, label }) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </TextField>
    </PreferenceRow>
  )
}

export function PreferenceAction({
  title,
  description,
  action,
  onClick,
}: {
  title: string
  description?: string
  action: string
  onClick: () => void | Promise<unknown>
}) {
  const [busy, setBusy] = useState(false)
  return (
    <PreferenceRow title={title} description={description}>
      <Button
        size="small"
        variant="outlined"
        disabled={busy}
        sx={{
          borderColor: 'divider',
          color: 'text.primary',
          textTransform: 'none',
          fontSize: 12,
        }}
        onClick={async () => {
          setBusy(true)
          try {
            await onClick()
          } catch (error) {
            showNotice.error(error)
          } finally {
            setBusy(false)
          }
        }}
      >
        {action}
      </Button>
    </PreferenceRow>
  )
}
