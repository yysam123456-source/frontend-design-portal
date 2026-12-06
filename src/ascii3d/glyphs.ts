import * as THREE from 'three'

export type CharsetName = 'classic' | 'fine' | 'blocks' | 'binary'

export const CHARSETS: Record<CharsetName, { label: string; chars: string }> = {
  classic: { label: 'Classic', chars: ' .:-=+*#%@' },
  fine: { label: 'Fine', chars: ' .,:;+*' },
  blocks: { label: 'Blocks', chars: ' \u2591\u2592\u2593\u2588' },
  binary: { label: 'Binary', chars: ' 01' },
}

export interface GlyphAtlas {
  texture: THREE.CanvasTexture
  cols: number
  rows: number
  count: number
  chars: string
}

/**
 * One canvas holds every glyph of a charset, drawn white on transparent.
 * The instanced quads sample this atlas, so switching a charset only swaps
 * one texture and one attribute — no geometry rebuild of the scene.
 */
export function buildGlyphAtlas(name: CharsetName): GlyphAtlas {
  const chars = CHARSETS[name].chars
  const cols = 8
  const rows = Math.max(1, Math.ceil(chars.length / cols))
  const cell = 64
  const canvas = document.createElement('canvas')
  canvas.width = cols * cell
  canvas.height = rows * cell
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas is unavailable for the glyph atlas')

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `900 ${Math.round(cell * 0.9)}px ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`

  for (let i = 0; i < chars.length; i += 1) {
    const col = i % cols
    const row = Math.floor(i / cols)
    const ch = chars[i]
    if (ch === ' ') continue
    ctx.fillText(ch, (col + 0.5) * cell, (row + 0.52) * cell)
  }

    const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.NearestFilter
  texture.magFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = THREE.NoColorSpace
  texture.needsUpdate = true

  return { texture, cols, rows, count: chars.length, chars }
}

export function toneToGlyph(tone: number, count: number): number {
  const last = count - 1
  if (last <= 0) return 0
  return Math.max(0, Math.min(last, Math.round(Math.max(0, Math.min(1, tone)) * last)))
}

export function nextCharset(current: CharsetName): CharsetName {
  const order: CharsetName[] = ['classic', 'fine', 'blocks', 'binary']
  return order[(order.indexOf(current) + 1) % order.length]
}
