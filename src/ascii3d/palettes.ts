export type PaletteName = 'phosphor' | 'amber' | 'ice' | 'spectrum'

export interface Palette {
  label: string
  ink: string
  stops: string[]
}

export const PALETTES: Record<PaletteName, Palette> = {
  phosphor: {
    label: 'Phosphor',
    ink: '#b7ffcd',
    stops: ['#0b4a28', '#1c8f50', '#4ee08a', '#eafff0'],
  },
  amber: {
    label: 'Amber',
    ink: '#ffd7a0',
    stops: ['#4a2408', '#a35a12', '#f0a63c', '#fff0d8'],
  },
  ice: {
    label: 'Ice',
    ink: '#d8f2ff',
    stops: ['#0b3550', '#1c6f9e', '#63c8ef', '#eaf8ff'],
  },
  spectrum: {
    label: 'Spectrum',
    ink: '#f4ecff',
    stops: ['#3b1055', '#8b3ce8', '#3f9ef2', '#62f0c7', '#f4ecff'],
  },
}

const cache = new Map<string, [number, number, number]>()

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ]
}

export function paletteAt(name: PaletteName, t: number): [number, number, number] {
  if (name === 'spectrum') {
    // A cool-to-warm sweep that keeps every glyph readable on black.
    const hue = 190 + Math.max(0, Math.min(1, t)) * 150
    const sat = 0.72
    const light = 0.5 + t * 0.3
    return hslToRgb(hue, sat, light)
  }
  const key = `${name}:${Math.round(t * 12)}`
  const hit = cache.get(key)
  if (hit) return hit
  const stops = PALETTES[name].stops.map(hexToRgb)
  const pos = Math.max(0, Math.min(1, t)) * (stops.length - 1)
  const i = Math.floor(pos)
  const f = pos - i
  const a = stops[i]
  const b = stops[Math.min(stops.length - 1, i + 1)]
  const mixed: [number, number, number] = [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ]
  cache.set(key, mixed)
  return mixed
}

/** Minimal HSL -> RGB, kept local so the renderer does not pull in extra code. */
function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = ((hDeg % 360) + 360) % 360 / 360
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const channel = (t: number) => {
    let x = t
    if (x < 0) x += 1
    if (x > 1) x -= 1
    if (x < 1 / 6) return p + (q - p) * 6 * x
    if (x < 1 / 2) return q
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6
    return p
  }
  return [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)]
}

export function nextPalette(current: PaletteName): PaletteName {
  const order: PaletteName[] = ['phosphor', 'amber', 'ice', 'spectrum']
  return order[(order.indexOf(current) + 1) % order.length]
}
