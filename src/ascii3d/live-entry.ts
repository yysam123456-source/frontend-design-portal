import { Ascii3DRenderer, type RenderMode } from './renderer'
import type { CharsetName } from './glyphs'
import type { PaletteName } from './palettes'
import type { SceneName } from './scenes'

const SCENE_VALUES: SceneName[] = [
  'torus-knot',
  'terrain',
  'dna-helix',
  'glyph-logo',
  'sphere-field',
  'nebula-volume',
]

function asScene(value: string | null | undefined): SceneName | undefined {
  return SCENE_VALUES.includes(value as SceneName) ? (value as SceneName) : undefined
}

function asCharset(value: string | null | undefined): CharsetName | undefined {
  return value === 'classic' || value === 'fine' || value === 'blocks' || value === 'binary' ? value : undefined
}

function asPalette(value: string | null | undefined): PaletteName | undefined {
  return value === 'phosphor' || value === 'amber' || value === 'ice' || value === 'spectrum' ? value : undefined
}

function asMode(value: string | null | undefined): RenderMode | undefined {
  return value === 'classic' || value === 'sculpture' ? value : undefined
}

function asBool(value: string | null | undefined): boolean | undefined {
  if (value === null || value === undefined) return undefined
  return !(value === '0' || value === 'false' || value === 'off')
}

class Ascii3DSceneElement extends HTMLElement {
  static observedAttributes = ['scene', 'charset', 'palette', 'mode', 'density', 'autorotate', 'scale']

  private canvas: HTMLCanvasElement | null = null
  private renderer: Ascii3DRenderer | null = null
  private fallback: HTMLElement | null = null

  connectedCallback(): void {
    this.style.display = 'block'
    this.style.position = 'relative'
    this.style.width = '100%'
    this.style.height = '100%'
    this.style.overflow = 'hidden'
    this.style.background = '#030509'

    const canvas = document.createElement('canvas')
    canvas.style.position = 'absolute'
    canvas.style.inset = '0'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.display = 'block'
    this.appendChild(canvas)
    this.canvas = canvas

    const query = new URLSearchParams(window.location.search)
    const scene = asScene(query.get('scene')) ?? asScene(this.getAttribute('scene')) ?? 'torus-knot'
    const charset = asCharset(query.get('charset')) ?? asCharset(this.getAttribute('charset')) ?? 'classic'
    const palette = asPalette(query.get('palette')) ?? asPalette(this.getAttribute('palette')) ?? 'phosphor'
    const mode = asMode(query.get('mode')) ?? asMode(this.getAttribute('mode')) ?? 'sculpture'
    const rawDensity = query.get('density') ?? this.getAttribute('density')
    const density = rawDensity === null ? 0.32 : Number(rawDensity) || 0.32
    const autoRotate = asBool(query.get('autorotate') ?? this.getAttribute('autorotate')) ?? true
    this.dataset.scene = scene

    try {
      this.renderer = new Ascii3DRenderer({
        canvas,
        scene,
        charset,
        palette,
        mode,
        density,
        autoRotate,
        scale: window.innerWidth < 720 ? 1.12 : 1,
        onStats: (stats) => {
          this.dataset.fps = String(stats.fps)
          this.dataset.chars = String(stats.chars)
        },
      })
      ;(window as unknown as { __ascii3d?: Ascii3DRenderer }).__ascii3d = this.renderer
    } catch (error) {
      console.error('[ascii-3d] renderer failed', error)
      const message = document.createElement('div')
      message.textContent = 'WebGL is unavailable in this browser.'
      message.style.cssText =
        'position:absolute;inset:0;display:grid;place-items:center;color:#6ee7a8;font:12px/1.6 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase'
      this.appendChild(message)
      this.fallback = message
    }
  }

  attributeChangedCallback(): void {
    if (!this.renderer) return
    const scene = asScene(this.getAttribute('scene'))
    const charset = asCharset(this.getAttribute('charset'))
    const palette = asPalette(this.getAttribute('palette'))
    const mode = asMode(this.getAttribute('mode'))
    const density = Number(this.getAttribute('density'))
    const autoRotate = asBool(this.getAttribute('autorotate'))
    if (scene) this.renderer.setScene(scene)
    if (charset) this.renderer.setCharset(charset)
    if (palette) this.renderer.setPalette(palette)
    if (mode) this.renderer.setMode(mode)
    if (autoRotate !== undefined) this.renderer.setAutoRotate(autoRotate)
    if (Number.isFinite(density) && density > 0) this.renderer.setDensity(density)
  }

  disconnectedCallback(): void {
    const live = (window as unknown as { __ascii3d?: Ascii3DRenderer }).__ascii3d
    if (live === this.renderer) {
      delete (window as unknown as { __ascii3d?: Ascii3DRenderer }).__ascii3d
    }
    this.renderer?.dispose()
    this.renderer = null
    this.fallback?.remove()
    this.fallback = null
    this.canvas?.remove()
    this.canvas = null
  }

  getRender(): Ascii3DRenderer | null {
    return this.renderer
  }
}

if (!customElements.get('ascii-3d-scene')) {
  customElements.define('ascii-3d-scene', Ascii3DSceneElement)
}

export { Ascii3DSceneElement }
