import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Ascii3DRenderer, type RenderMode } from '../../ascii3d/renderer'
import { CHARSETS, nextCharset, type CharsetName } from '../../ascii3d/glyphs'
import { PALETTES, nextPalette, type PaletteName } from '../../ascii3d/palettes'
import { SCENES, SCENE_ORDER, type SceneName } from '../../ascii3d/scenes'

const DENSITIES = [0.22, 0.32, 0.45]

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

interface ControlProps {
  label: string
  value: string
  onClick: () => void
  active?: boolean
  title?: string
}

function Control({ label, value, onClick, active, title }: ControlProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title ?? `${label}: ${value}`}
      className={`pointer-events-auto shrink-0 rounded-full border px-2.5 py-1.5 text-[9px] uppercase tracking-[0.16em] transition-colors sm:px-3 sm:text-[10px] ${
        active
          ? 'border-[#7cf7b0] bg-[#7cf7b0] text-[#04120b]'
          : 'border-[#7cf7b0]/25 bg-black/55 text-[#c9ffe0]/75 hover:border-[#7cf7b0]/60 hover:text-white'
      }`}
      style={{ fontFamily: MONO }}
    >
      <span className="opacity-45">{label}</span>
      <span className="ml-1.5">{value}</span>
    </button>
  )
}

export default function Ascii3DShowcase() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<Ascii3DRenderer | null>(null)
  const [scene, setScene] = useState<SceneName>('torus-knot')
  const [charset, setCharset] = useState<CharsetName>('classic')
  const [palette, setPalette] = useState<PaletteName>('phosphor')
  const [mode, setMode] = useState<RenderMode>('sculpture')
  const [auto, setAuto] = useState(true)
  const [densityIndex, setDensityIndex] = useState(2)
  const [fps, setFps] = useState(60)
  const [chars, setChars] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)')
    const apply = () => setIsMobile(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const mobile = window.innerWidth < 720
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const initialDensity = mobile ? 0.22 : 0.32
    setDensityIndex(mobile ? 0 : 1)
    setAuto(!reduced)

    let renderer: Ascii3DRenderer
    try {
      renderer = new Ascii3DRenderer({
        canvas,
        scene,
        charset,
        palette,
        mode,
        density: initialDensity,
        autoRotate: !reduced,
        scale: mobile ? 1.12 : 1,
        onStats: (stats) => {
          setFps(stats.fps)
          setChars(stats.chars)
        },
        onReady: () => setReady(true),
      })
    } catch (err) {
      console.error('[ascii-3d] failed to initialise', err)
      setError('WebGL is unavailable in this browser.')
      return
    }
    rendererRef.current = renderer

    const hideLoader = window.setTimeout(() => setReady(true), 900)
    return () => {
      window.clearTimeout(hideLoader)
      renderer.dispose()
      rendererRef.current = null
    }
    // The renderer is created once; all later changes go through setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const applyScene = useCallback((name: SceneName) => {
    setScene(name)
    rendererRef.current?.setScene(name)
  }, [])

  const applyCharset = useCallback((name: CharsetName) => {
    setCharset(name)
    rendererRef.current?.setCharset(name)
  }, [])

  const applyPalette = useCallback((name: PaletteName) => {
    setPalette(name)
    rendererRef.current?.setPalette(name)
  }, [])

  const applyMode = useCallback((value: RenderMode) => {
    setMode(value)
    rendererRef.current?.setMode(value)
  }, [])

  const toggleAuto = useCallback(() => {
    setAuto((value) => {
      rendererRef.current?.setAutoRotate(!value)
      return !value
    })
  }, [])

  const cycleDensity = useCallback(() => {
    setDensityIndex((index) => {
      const next = (index + 1) % DENSITIES.length
      rendererRef.current?.setDensity(DENSITIES[next])
      return next
    })
  }, [])

  const exportText = useCallback(() => {
    const renderer = rendererRef.current
    if (!renderer) return
    const text = renderer.exportText()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ascii-3d-${scene}.txt`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }, [scene])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const key = event.key
      const digit = Number(key)
      if (digit >= 1 && digit <= SCENE_ORDER.length) {
        applyScene(SCENE_ORDER[digit - 1])
        return
      }
      switch (key.toLowerCase()) {
        case 'c':
          applyCharset(nextCharset(charset))
          break
        case 'g':
          applyPalette(nextPalette(palette))
          break
        case 't':
          applyMode(mode === 'sculpture' ? 'classic' : 'sculpture')
          break
        case ' ':
          event.preventDefault()
          toggleAuto()
          break
        case 'x':
          exportText()
          break
        case '?':
        case 'h':
          setHelp((value) => !value)
          break
        case 'escape':
          setHelp(false)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [applyCharset, applyMode, applyPalette, applyScene, charset, exportText, mode, palette, toggleAuto])

  const hint = useMemo(
    () => (isMobile ? 'drag to orbit · pinch to zoom · tap to burst' : 'drag to orbit · scroll to zoom · click to burst'),
    [isMobile],
  )

  if (error) {
    return (
      <div className="fixed inset-0 z-10 grid place-items-center bg-[#030509]" style={{ fontFamily: MONO }}>
        <div className="max-w-sm px-8 text-center">
          <div className="text-[11px] tracking-[0.45em] text-[#7cf7b0]/60">ASCII 3D</div>
          <p className="mt-4 text-[13px] leading-relaxed text-white/55">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-10 overflow-hidden bg-[#030509]" style={{ fontFamily: MONO }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label="Interactive 3D ASCII sculpture" />

      {/* Vignette + scanlines */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(circle at 50% 46%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.72) 100%)' }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          background: 'repeating-linear-gradient(0deg, rgba(160,255,200,0.10) 0 1px, transparent 1px 3px)',
          mixBlendMode: 'overlay',
        }}
      />

      <div className="pointer-events-none absolute left-5 top-[74px] z-20 select-none md:left-10 md:top-[88px]">
        <div className="text-[9px] tracking-[0.5em] text-[#7cf7b0]/55 sm:text-[10px]">ASCII 3D / GLYPH SCULPTURE</div>
        <h1 className="mt-2 text-[clamp(26px,5vw,58px)] font-semibold leading-[0.95] tracking-[-0.03em] text-[#eafff2]">
          {SCENES[scene].label}
        </h1>
        <p className="mt-3 max-w-[300px] text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/40 sm:text-[11px]">
          {SCENES[scene].hint}
        </p>
      </div>

      <div className="pointer-events-none absolute right-5 top-[74px] z-20 hidden text-right text-[10px] tracking-[0.2em] text-white/40 sm:block md:right-10 md:top-[88px]">
        <div className="text-[#7cf7b0]/70">{mode === 'sculpture' ? '3D / SCULPTURE' : '2D / CLASSIC'}</div>
        <div className="mt-1.5">{chars.toLocaleString()} GLYPHS</div>
        <div className="mt-1">{fps} FPS · 1 DRAW CALL</div>
        <div className="mt-1">
          {CHARSETS[charset].label} · {PALETTES[palette].label}
        </div>
      </div>

      {/* Scene rail */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-[#030509] via-[#030509]/85 to-transparent pb-4 pt-10 sm:pb-6">
        <div className="mx-auto flex max-w-[1020px] flex-col gap-3 px-3 sm:px-6">
          <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {SCENE_ORDER.map((name, index) => {
              const active = name === scene
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => applyScene(name)}
                  className={`pointer-events-auto shrink-0 rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] transition-colors sm:px-3.5 sm:py-1.5 sm:text-[10px] ${
                    active
                      ? 'border-[#7cf7b0] bg-[#7cf7b0] text-[#04120b]'
                      : 'border-white/12 bg-white/[0.03] text-white/45 hover:border-[#7cf7b0]/40 hover:text-white/80'
                  }`}
                >
                  <span className={active ? 'mr-1 opacity-60' : 'mr-1 opacity-40'}>{index + 1}</span>
                  {SCENES[name].label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Control label="CHAR" value={CHARSETS[charset].label} onClick={() => applyCharset(nextCharset(charset))} title="Cycle charset (C)" />
              <Control label="INK" value={PALETTES[palette].label} onClick={() => applyPalette(nextPalette(palette))} title="Cycle palette (G)" />
              <Control label="MODE" value={mode === 'sculpture' ? 'Sculpture' : 'Classic'} onClick={() => applyMode(mode === 'sculpture' ? 'classic' : 'sculpture')} title="Toggle classic ASCII mode (T)" />
              <Control label="DENSITY" value={`${Math.round(DENSITIES[densityIndex] * 100)}%`} onClick={cycleDensity} title="Cycle glyph density" />
              <Control label="SPIN" value={auto ? 'On' : 'Off'} onClick={toggleAuto} active={auto} title="Toggle auto-rotation (Space)" />
              <Control label="SAVE" value=".TXT" onClick={exportText} title="Export the current frame as ASCII text (X)" />
              <Control label="KEYS" value="?" onClick={() => setHelp((value) => !value)} title="Shortcut reference" />
            </div>
            <div className="hidden shrink-0 text-right text-[9px] uppercase tracking-[0.16em] text-white/30 lg:block">{hint}</div>
          </div>
        </div>
      </div>

      {!ready && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
          <div className="text-center">
            <div className="mx-auto h-px w-24 animate-pulse bg-[#7cf7b0]/70" />
            <div className="mt-4 text-[10px] tracking-[0.45em] text-[#7cf7b0]/70">ASSEMBLING GLYPHS</div>
          </div>
        </div>
      )}

      {help && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/80 px-6" onClick={() => setHelp(false)}>
          <div
            className="w-full max-w-md rounded-2xl border border-[#7cf7b0]/20 bg-[#060d0a]/95 p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-baseline justify-between">
              <div className="text-[10px] tracking-[0.42em] text-[#7cf7b0]/70">CONTROLS</div>
              <button className="text-[10px] tracking-[0.2em] text-white/40 hover:text-white" onClick={() => setHelp(false)} type="button">
                CLOSE
              </button>
            </div>
            <dl className="mt-5 grid grid-cols-[76px_1fr] gap-y-2.5 text-[11px] leading-relaxed">
              {[
                ['1 – 6', 'switch sculpture'],
                ['C', 'cycle charset'],
                ['G', 'cycle palette'],
                ['T', 'sculpture / classic'],
                ['SPACE', 'pause auto-rotation'],
                ['X', 'export ASCII .txt'],
                ['DRAG', 'orbit the camera'],
                ['SCROLL', 'dolly in / out'],
                ['CLICK', 'disperse glyphs'],
              ].map(([key, action]) => (
                <div key={key} className="contents">
                  <dt className="text-[#7cf7b0]/75">{key}</dt>
                  <dd className="text-white/55">{action}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 border-t border-white/10 pt-4 text-[10px] leading-relaxed text-white/30">
              Every visible character is an instanced quad in model space. Classic mode renders the same cloud at grid resolution,
              then maps luminance back to glyphs.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
