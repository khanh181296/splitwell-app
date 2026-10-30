export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'muted',
  'muted-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'warning',
  'border',
  'input',
  'ring',
  'overlay',
  'navy',
  'mango',
  'coral',
  'stamp',
  'paper',
  'sky',
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]
export type ColorSchemeName = 'light' | 'dark'

/** RGB channels, mirrored as CSS variables in src/global.css */
export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {
  light: {
    background: '250 245 236',
    foreground: '28 38 64',
    card: '255 253 248',
    'card-foreground': '28 38 64',
    muted: '241 233 218',
    'muted-foreground': '110 112 128',
    primary: '26 122 140',
    'primary-foreground': '255 255 255',
    secondary: '225 240 238',
    'secondary-foreground': '14 84 98',
    destructive: '214 72 64',
    'destructive-foreground': '255 255 255',
    success: '40 150 100',
    warning: '236 150 40',
    border: '228 218 198',
    input: '214 202 180',
    ring: '26 122 140',
    overlay: '28 38 64',
    navy: '28 38 64',
    mango: '246 168 56',
    coral: '240 104 84',
    stamp: '196 52 60',
    paper: '255 252 244',
    sky: '120 190 220',
  },
  dark: {
    background: '18 22 36',
    foreground: '236 232 220',
    card: '28 34 52',
    'card-foreground': '236 232 220',
    muted: '36 44 64',
    'muted-foreground': '160 164 180',
    primary: '80 196 210',
    'primary-foreground': '10 30 40',
    secondary: '24 60 70',
    'secondary-foreground': '200 236 240',
    destructive: '255 120 110',
    'destructive-foreground': '40 10 10',
    success: '110 210 150',
    warning: '250 180 80',
    border: '48 56 80',
    input: '60 70 96',
    ring: '80 196 210',
    overlay: '0 0 0',
    navy: '12 16 30',
    mango: '250 186 90',
    coral: '255 130 110',
    stamp: '240 96 104',
    paper: '40 46 66',
    sky: '90 160 200',
  },
}

export function toRgb(channels: string, alpha = 1) {
  const [r, g, b] = channels.split(' ')
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function getColors(scheme: ColorSchemeName) {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [token, toRgb(palette[scheme][token])]),
  ) as Record<ColorToken, string>
}
