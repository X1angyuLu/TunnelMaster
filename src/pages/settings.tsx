import {
  AutoAwesomeOutlined,
  InfoOutlined,
  LanguageOutlined,
  SearchRounded,
  SettingsOutlined,
  SystemUpdateAltRounded,
  TuneRounded,
} from '@mui/icons-material'
import {
  Box,
  Button,
  Chip,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { BasePage } from '@/components/base'
import { TunnelMasterLogo } from '@/components/base/tunnelmaster-logo'
import { AdvancedPreferences } from '@/components/setting/preferences/advanced'
import {
  PreferenceAction,
  PreferenceRow,
  PreferenceSection,
} from '@/components/setting/preferences/common'
import { ConnectionPreferences } from '@/components/setting/preferences/connection'
import { GeneralPreferences } from '@/components/setting/preferences/general'
import { StatisticsPreferences } from '@/components/setting/preferences/statistics'
import { UpdatePreferences } from '@/components/setting/preferences/updates'
import { openExternalUrl } from '@/utils/open-external-url'
import { version } from '@root/package.json'

const categories = [
  { id: 'general', icon: SettingsOutlined },
  { id: 'connection', icon: LanguageOutlined },
  { id: 'statistics', icon: AutoAwesomeOutlined },
  { id: 'updates', icon: SystemUpdateAltRounded },
  { id: 'advanced', icon: TuneRounded },
  { id: 'about', icon: InfoOutlined },
] as const

export default function SettingPage() {
  const { t } = useTranslation()
  const p = 'settings.preferences'
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const selected = params.get('tab') ?? 'general'
  const terms = query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean)
  const matches = categories.filter(({ id }) => {
    const text =
      `${t(`${p}.categories.${id}.title`)} ${t(`${p}.categories.${id}.description`)} ${t(`${p}.categories.${id}.keywords`)}`.toLocaleLowerCase()
    return terms.every((term) => text.includes(term))
  })
  const active = matches.find(({ id }) => id === selected)?.id ?? matches[0]?.id
  const select = (tab: string) => setParams({ tab }, { replace: true })
  const open = (url: string) => () => openExternalUrl(url)
  return (
    <BasePage
      title={t('settings.page.title')}
      header={
        <Button
          size="small"
          startIcon={<SystemUpdateAltRounded />}
          onClick={() => {
            setQuery('')
            select('updates')
          }}
          sx={{ textTransform: 'none' }}
        >
          {t(`${p}.categories.updates.title`)}
        </Button>
      }
      contentStyle={{ maxWidth: 1040, margin: '0 auto', padding: 24 }}
    >
      <Stack spacing={3} data-tunnelmaster-preferences>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 48,
              height: 48,
              borderRadius: 2.5,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <TunnelMasterLogo sx={{ fontSize: 30, color: 'text.primary' }} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-.4px' }}
            >
              TunnelMaster
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t(`${p}.subtitle`)}
            </Typography>
          </Box>
          <Chip
            size="small"
            variant="outlined"
            label={`v${version}`}
            sx={{ color: 'text.secondary', fontSize: 11 }}
          />
        </Stack>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0,1fr)',
              md: '176px minmax(0,1fr)',
            },
            gap: { xs: 2, md: 3 },
            alignItems: 'start',
          }}
        >
          <Stack
            spacing={1.5}
            sx={{ position: { md: 'sticky' }, top: 0, minWidth: 0 }}
          >
            <TextField
              size="small"
              placeholder={t(`${p}.search`)}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              slotProps={{
                htmlInput: { 'aria-label': t(`${p}.search`) },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded sx={{ fontSize: 17 }} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                '& .MuiInputBase-root': {
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                  fontSize: 12,
                },
              }}
            />
            <List
              component="nav"
              aria-label={t(`${p}.navigation`)}
              disablePadding
              sx={{
                display: { xs: 'flex', md: 'block' },
                overflowX: { xs: 'auto', md: 'visible' },
                gap: 0.5,
              }}
            >
              {matches.map(({ id, icon: Icon }) => (
                <ListItemButton
                  key={id}
                  selected={active === id}
                  onClick={() => select(id)}
                  aria-current={active === id ? 'page' : undefined}
                  sx={{
                    borderRadius: 2,
                    px: 1.2,
                    py: 0.9,
                    flexShrink: 0,
                    mb: { md: 0.5 },
                    '&.Mui-selected': { bgcolor: 'action.selected' },
                    '&.Mui-selected:hover': { bgcolor: 'action.selected' },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 29,
                      color: active === id ? 'text.primary' : 'text.secondary',
                    }}
                  >
                    <Icon sx={{ fontSize: 18 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={t(`${p}.categories.${id}.title`)}
                    slotProps={{
                      primary: {
                        sx: {
                          fontSize: 12,
                          fontWeight: active === id ? 650 : 450,
                          whiteSpace: 'nowrap',
                        },
                      },
                    }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Stack>
          <Stack
            spacing={2.5}
            sx={{ minWidth: 0 }}
            role="region"
            aria-label={
              active
                ? t(`${p}.categories.${active}.title`)
                : t(`${p}.noResults`)
            }
          >
            {active ? (
              <Box>
                <Typography
                  sx={{ fontSize: 20, fontWeight: 650, letterSpacing: '-.3px' }}
                >
                  {t(`${p}.categories.${active}.title`)}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.5, fontSize: 12, lineHeight: 1.7 }}
                >
                  {t(`${p}.categories.${active}.description`)}
                </Typography>
              </Box>
            ) : (
              <Typography color="text.secondary">
                {t(`${p}.noResults`)}
              </Typography>
            )}
            {active === 'general' && <GeneralPreferences />}
            {active === 'connection' && <ConnectionPreferences />}
            {active === 'statistics' && <StatisticsPreferences />}
            {active === 'updates' && <UpdatePreferences />}
            {active === 'advanced' && <AdvancedPreferences />}
            {active === 'about' && (
              <>
                <PreferenceSection title="TunnelMaster">
                  <PreferenceRow title={t(`${p}.version`)}>
                    {version}
                  </PreferenceRow>
                  <PreferenceRow
                    title={t(`${p}.engine`)}
                    description={t(`${p}.engineHint`)}
                  />
                  <PreferenceRow
                    title={t(`${p}.privacy`)}
                    description={t(`${p}.privacyHint`)}
                  />
                </PreferenceSection>
                <PreferenceSection title={t(`${p}.project`)}>
                  <PreferenceAction
                    title={t(`${p}.source`)}
                    action="GitHub"
                    onClick={open('https://github.com/X1angyuLu/TunnelMaster')}
                  />
                  <PreferenceAction
                    title={t(`${p}.help`)}
                    action={t(`${p}.view`)}
                    onClick={open(
                      'https://github.com/X1angyuLu/TunnelMaster#readme',
                    )}
                  />
                  <PreferenceAction
                    title={t(`${p}.license`)}
                    action="GPL-3.0"
                    onClick={open(
                      'https://github.com/X1angyuLu/TunnelMaster/blob/main/LICENSE',
                    )}
                  />
                </PreferenceSection>
              </>
            )}
          </Stack>
        </Box>
      </Stack>
    </BasePage>
  )
}
