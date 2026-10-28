// Derives a full light and dark palette from the brand color, so every Wellbits app has its own
// look (backgrounds, cards, borders, text tints), not just a different accent.
// Usage: node tools/theme.mjs   (reads brand.json, writes src/lib/theme/palette.ts and src/global.css)
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const brand = JSON.parse(readFileSync(path.join(root, 'brand.json'), 'utf8'))

const toHsl = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h =
    max === r
      ? ((g - b) / d + (g < b ? 6 : 0)) / 6
      : max === g
        ? ((b - r) / d + 2) / 6
        : ((r - g) / d + 4) / 6
  return [h * 360, s, l]
}

/** "r g b" channels for a hue with saturation and lightness in 0-100 */
const rgb = (h, s, l) => {
  s /= 100
  l /= 100
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)).join(' ')
}

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')
const [hue] = toHsl(brand.color)
const brandRgb = hexRgb(brand.color)
const darkPrimary = hexRgb(brand.color)
  .split(' ')
  .map((v) => Math.round(Number(v) + (255 - Number(v)) * 0.15))
  .join(' ')

const palette = {
  light: {
    background: rgb(hue, 60, 97),
    foreground: rgb(hue, 40, 16),
    card: '255 255 255',
    'card-foreground': rgb(hue, 40, 16),
    muted: rgb(hue, 55, 93),
    'muted-foreground': rgb(hue, 18, 44),
    primary: brandRgb,
    'primary-foreground': '255 255 255',
    secondary: rgb(hue, 70, 91),
    'secondary-foreground': rgb(hue, 55, 30),
    destructive: '226 72 72',
    'destructive-foreground': '255 255 255',
    success: '48 168 112',
    warning: '236 156 40',
    border: rgb(hue, 45, 89),
    input: rgb(hue, 40, 84),
    ring: brandRgb,
    overlay: rgb(hue, 40, 16),
  },
  dark: {
    background: rgb(hue, 35, 9),
    foreground: rgb(hue, 40, 95),
    card: rgb(hue, 30, 14),
    'card-foreground': rgb(hue, 40, 95),
    muted: rgb(hue, 25, 18),
    'muted-foreground': rgb(hue, 20, 70),
    primary: darkPrimary,
    'primary-foreground': rgb(hue, 60, 12),
    secondary: rgb(hue, 30, 22),
    'secondary-foreground': rgb(hue, 70, 86),
    destructive: '255 110 110',
    'destructive-foreground': '45 10 10',
    success: '88 204 146',
    warning: '250 186 80',
    border: rgb(hue, 22, 22),
    input: rgb(hue, 20, 27),
    ring: darkPrimary,
    overlay: '0 0 0',
  },
}

const paletteFile = path.join(root, 'src/lib/theme/palette.ts')
const source = readFileSync(paletteFile, 'utf8')
const block = (scheme) =>
  `  ${scheme}: {\n${Object.entries(palette[scheme])
    .map(([token, value]) => `    ${token.includes('-') ? `'${token}'` : token}: '${value}',`)
    .join('\n')}\n  },`
const start = source.indexOf('export const palette')
const end = source.indexOf('\n}\n', start) + 3
writeFileSync(
  paletteFile,
  `${source.slice(0, start)}export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {\n${block('light')}\n${block('dark')}\n}\n${source.slice(end)}`,
)

const cssFile = path.join(root, 'src/global.css')
const css = readFileSync(cssFile, 'utf8')
const vars = (scheme) =>
  Object.entries(palette[scheme])
    .map(([token, value]) => `  --${token}: ${value};`)
    .join('\n')
writeFileSync(
  cssFile,
  css
    .replace(/:root \{[^}]*\}/, `:root {\n${vars('light')}\n}`)
    .replace(/\.dark:root \{[^}]*\}/, `.dark:root {\n${vars('dark')}\n}`),
)
console.info(`Palette for ${brand.name} from ${brand.color} (hue ${Math.round(hue)})`)
