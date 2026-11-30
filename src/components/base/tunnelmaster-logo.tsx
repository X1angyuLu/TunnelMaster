import { SvgIcon, type SvgIconProps } from '@mui/material'

import Mark from '@/assets/image/tunnelmaster-mark.svg?react'

export function TunnelMasterLogo(props: SvgIconProps) {
  return <SvgIcon component={Mark} inheritViewBox {...props} />
}
