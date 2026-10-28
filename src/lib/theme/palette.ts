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
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]
export type ColorSchemeName = 'light' | 'dark'

/** RGB channels, mirrored as CSS variables in src/global.css */
export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {
  light: {
    background: '255 250 243',
    foreground: '64 44 32',
    card: '255 255 255',
    'card-foreground': '64 44 32',
    muted: '255 241 230',
    'muted-foreground': '146 116 98',
    primary: '43 182 115',
    'primary-foreground': '255 255 255',
    secondary: '255 232 218',
    'secondary-foreground': '128 64 34',
    destructive: '226 72 72',
    'destructive-foreground': '255 255 255',
    success: '48 168 112',
    warning: '236 156 40',
    border: '247 228 214',
    input: '240 220 205',
    ring: '43 182 115',
    overlay: '64 44 32',
  },
  dark: {
    background: '30 23 20',
    foreground: '255 241 232',
    card: '45 35 30',
    'card-foreground': '255 241 232',
    muted: '58 46 39',
    'muted-foreground': '200 172 154',
    primary: '75 193 136',
    'primary-foreground': '45 22 10',
    secondary: '72 52 42',
    'secondary-foreground': '255 222 202',
    destructive: '255 110 110',
    'destructive-foreground': '45 10 10',
    success: '88 204 146',
    warning: '250 186 80',
    border: '66 51 43',
    input: '84 65 55',
    ring: '75 193 136',
    overlay: '0 0 0',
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
