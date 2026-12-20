import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Code2,
  ExternalLink,
  Eye,
  Heart,
  ImageOff,
  Play,
  Terminal,
} from 'lucide-react'
import {
  formatCompact,
  MONO,
  relativeDate,
  withAlpha,
  type Work,
} from './data'

const FORM_STYLE: Record<string, string> = {
  Live: 'border-[#ff8a5c]/45 bg-[#ff6a3d]/20 text-[#ffd2bd]',
  Demo: 'border-emerald-300/35 bg-emerald-300/14 text-emerald-200',
  Code: 'border-sky-300/35 bg-sky-300/14 text-sky-200',
  Prompt: 'border-amber-300/35 bg-amber-300/14 text-amber-200',
  Recipe: 'border-fuchsia-300/35 bg-fuchsia-300/14 text-fuchsia-200',
  Notes: 'border-white/15 bg-white/[0.08] text-white/60',
  Social: 'border-rose-300/35 bg-rose-300/14 text-rose-200',
  Video: 'border-rose-300/35 bg-rose-300/14 text-rose-200',
}

export const FORM_ORDER = ['Live', 'Demo', 'Code', 'Prompt', 'Recipe', 'Social', 'Video', 'Notes']

export function FormBadge({ form }: { form: string }) {
  return (
    <span
      className={`rounded-md border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] backdrop-blur-md ${
        FORM_STYLE[form] ?? 'border-white/15 bg-black/45 text-white/60'
      }`}
      style={{ fontFamily: MONO }}
    >
      {form}
    </span>
  )
}

export function LinkIcon({ label, size = 14 }: { label: string; size?: number }) {
  const key = label.toLowerCase()
  if (key.includes('demo') || key.includes('play') || key.includes('youtube') || key.includes('video')) {
    return <Play size={size} />
  }
  if (key.includes('code') || key.includes('github')) return <Code2 size={size} />
  if (key.includes('prompt')) return <Terminal size={size} />
  if (key.includes('recipe')) return <BookOpen size={size} />
  if (key.includes('x') || key.includes('social')) return <ExternalLink size={size} />
  return <ArrowUpRight size={size} />
}

/**
 * Real media preview.
 * - LIVE demos render their captured animated WebP (actual running scene).
 * - Indexed works render their locally cached original cover / screenshot.
 * - If a work has no usable real preview, show a quiet factual "No preview" panel
 *   instead of generated decorative artwork.
 */
export function CoverArt({
  work,
  color,
  large = false,
  animate = true,
}: {
  work: Work
  color: string
  large?: boolean
  animate?: boolean
}) {
  const isLive = work.kind === 'live'
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [posterFallback, setPosterFallback] = useState(false)

  const hasAnimated = Boolean(work.preview)
  const primarySrc = animate && hasAnimated ? work.preview : work.poster || work.cover
  const fallbackPoster = animate && hasAnimated ? work.poster || (isLive ? work.cover : undefined) : undefined
  const src = posterFallback ? fallbackPoster : primarySrc
  const hasMedia = Boolean(src) && !failed

  /* Reset only when the work or motion preference changes; never on src swap,
     otherwise a failed animated preview would loop back to itself. */
  useEffect(() => {
    setLoaded(false)
    setFailed(false)
    setPosterFallback(false)
  }, [work.key, animate])

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#0a0f15]"
      style={{
        background: `radial-gradient(120% 120% at 20% 0%, ${withAlpha(color, 0.16)} 0%, #0a0f15 55%)`,
      }}
    >
      {hasMedia ? (
        <>
          {!loaded && (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-transparent" />
          )}
          <img
            key={src}
            src={src}
            alt=""
            loading={large ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            className={`absolute inset-0 h-full w-full transition-[opacity,transform] duration-500 ${
              large ? 'object-contain' : 'object-cover'
            } ${loaded ? 'opacity-100' : 'opacity-0'}`}
            onLoad={() => setLoaded(true)}
            onError={() => {
              if (!posterFallback && fallbackPoster) setPosterFallback(true)
              else setFailed(true)
            }}
          />
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0a0f15] px-4 text-center">
          <div
            className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/35"
            aria-hidden="true"
          >
            <ImageOff size={18} />
          </div>
          <span
            className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/35"
            style={{ fontFamily: MONO }}
          >
            No preview available
          </span>
          <span className="line-clamp-2 max-w-[220px] text-[10.5px] leading-4 text-white/30">
            {work.kind === 'live' ? 'Open the demo to see it live' : 'Visit the original post for media'}
          </span>
        </div>
      )}

      {!large && hasMedia && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-70" />
      )}
    </div>
  )
}

/** Kept for backward compatibility with older surfaces; renders the real captured poster */
export function LivePoster({ work, large = false }: { work: Work; large?: boolean }) {
  return <CoverArt work={work} color={work.categoryColor ?? '#ff6a3d'} large={large} />
}

export function HoverVideo({ src, playing }: { src: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (playing) {
      const attempt = el.play()
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {})
    } else {
      el.pause()
    }
  }, [playing])

  if (failed) return null
  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
        playing ? 'opacity-100' : 'opacity-0'
      }`}
      onError={() => setFailed(true)}
    />
  )
}

export default function WorkCard({
  work,
  accent,
  collectionShort,
  canHover,
  animateLive = true,
  onOpen,
  className = '',
}: {
  work: Work
  accent: string
  collectionShort: string
  canHover: boolean
  animateLive?: boolean
  onOpen: (work: Work) => void
  className?: string
}) {
  const [armed, setArmed] = useState(false)
  const [hovered, setHovered] = useState(false)
  const color = work.categoryColor ?? accent
  const isLive = work.kind === 'live'
  const badges = [...work.forms].sort((a, b) => FORM_ORDER.indexOf(a) - FORM_ORDER.indexOf(b))
  const visibleBadges = isLive ? [] : badges.slice(0, 2)
  const hasAnimatedLive = isLive && Boolean(work.preview)
  const hasAnimatedWork = !isLive && Boolean(work.preview)

  return (
    <button
      type="button"
      onClick={() => onOpen(work)}
      onPointerEnter={() => {
        setHovered(true)
        if (work.video && canHover) setArmed(true)
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => {
        if (work.video && canHover) setArmed(true)
      }}
      aria-label={isLive ? `Run demo: ${work.title}` : `View work: ${work.title}`}
      data-work-id={work.key}
      data-live-id={work.liveId}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-[transform,border-color,background-color,box-shadow] duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/70 ${
        isLive
          ? 'border-[#ff8a5c]/25 bg-[#100c0a]/90 hover:border-[#ff8a5c]/60 hover:shadow-[0_22px_60px_-24px_rgba(255,106,61,0.45)]'
          : 'border-white/[0.08] bg-[#0a0e13]/90 hover:border-white/25 hover:shadow-[0_22px_60px_-28px_rgba(124,247,176,0.35)]'
      } ${className}`}
    >
      {/* media */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0b1016]">
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.035]">
          <CoverArt work={work} color={color} animate={animateLive} />
        </div>
        {armed && work.video && !isLive && <HoverVideo src={work.video} playing={hovered} />}

        {/* top badges */}
        <div className="absolute left-2.5 top-2.5 flex max-w-[70%] flex-wrap items-center gap-1.5">
          {isLive ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ff9c72]/50 bg-black/70 px-2 py-1 text-[9.5px] font-bold tracking-[0.14em] text-[#ffd2bd] backdrop-blur-md"
              style={{ fontFamily: MONO }}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff8a5c] opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff6a3d]" />
              </span>
              LIVE
              {hasAnimatedLive && animateLive && (
                <span className="ml-0.5 rounded-sm bg-[#ff6a3d]/25 px-1 py-px text-[8px] tracking-[0.08em] text-[#ffd2bd]">
                  ANIMATED
                </span>
              )}
            </span>
          ) : (
            <>
              <span
                className="rounded-md border border-white/10 bg-black/65 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-[0.08em] text-white/85 backdrop-blur-md"
                style={{ fontFamily: MONO }}
              >
                #{work.rank}
              </span>
              {work.editorPick && (
                <span className="rounded-md border border-amber-200/40 bg-amber-300/25 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.08em] text-amber-50 backdrop-blur-md">
                  Editor&apos;s Pick
                </span>
              )}
              {hasAnimatedWork && animateLive && (
                <span
                  className="rounded-md border border-[#9af7ff]/40 bg-[#9af7ff]/15 px-1.5 py-0.5 text-[8.5px] font-bold tracking-[0.1em] text-[#c9fbff] backdrop-blur-md"
                  style={{ fontFamily: MONO }}
                >
                  ANIMATED
                </span>
              )}
            </>
          )}
        </div>

        {/* top-right meta */}
        {isLive ? (
          <span
            className="absolute right-2.5 top-2.5 max-w-[50%] truncate rounded-md border px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.05em] backdrop-blur-md"
            style={{
              borderColor: withAlpha(color, 0.4),
              background: 'rgba(0,0,0,0.55)',
              color: withAlpha(color, 0.98),
            }}
          >
            {work.categoryLabel}
          </span>
        ) : (
          visibleBadges.length > 0 && (
            <div className="absolute right-2.5 top-2.5 flex max-w-[58%] flex-wrap justify-end gap-1">
              {visibleBadges.map((badge) => (
                <FormBadge key={badge} form={badge} />
              ))}
              {badges.length > visibleBadges.length && (
                <span className="rounded-md border border-white/15 bg-black/55 px-1.5 py-0.5 text-[9px] text-white/65 backdrop-blur-md">
                  +{badges.length - visibleBadges.length}
                </span>
              )}
            </div>
          )
        )}

        {/* hover action */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-bold tracking-[0.04em] shadow-lg backdrop-blur-md ${
              isLive ? 'bg-[#ff6a3d] text-[#160703]' : 'bg-white text-[#05070a]'
            }`}
          >
            {isLive ? (
              <>
                <Play size={10} fill="currentColor" /> Run live demo
              </>
            ) : (
              <>
                View details <ArrowUpRight size={11} />
              </>
            )}
          </span>
          {work.video && canHover && !isLive && (
            <span className="hidden items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-white/70 backdrop-blur-md sm:inline-flex">
              <Play size={8} /> Motion preview
            </span>
          )}
        </div>
        {/* touch devices have no hover: keep a persistent affordance */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/92 text-[#05070a] shadow-lg [@media(hover:hover)]:hidden"
        >
          {isLive ? <Play size={12} fill="currentColor" /> : <ArrowUpRight size={14} />}
        </span>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center gap-1.5 text-[10px] tracking-[0.04em] text-white/40">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
          <span className="truncate" style={{ color: withAlpha(color, 0.95) }}>
            {isLive ? 'FXLab LIVE' : collectionShort}
          </span>
          {work.categoryLabel && work.collection === 'astra' && (
            <>
              <span className="text-white/20">/</span>
              <span className="truncate">{work.categoryLabel}</span>
            </>
          )}
          {work.posted && (
            <>
              <span className="text-white/20">·</span>
              <span className="shrink-0">{relativeDate(work.posted)}</span>
            </>
          )}
        </div>

        <h3 className="mt-2 line-clamp-2 text-[14px] font-semibold leading-[1.35] text-white/[0.94] sm:text-[15px]">
          {work.title}
        </h3>
        {work.titleAlt && (
          <p className="mt-0.5 line-clamp-1 text-[11px] text-white/[0.38]">{work.titleAlt}</p>
        )}
        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[1.6] text-white/[0.52] sm:text-[12px]">
          {work.summary}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-[10.5px] text-white/42">
          <span className="min-w-0 truncate">
            {work.author || 'Anonymous'}
            {work.handle ? ` · ${work.handle}` : ''}
          </span>
          <span className="flex shrink-0 items-center gap-2.5">
            {work.views != null && work.views > 0 && (
              <span className="flex items-center gap-1">
                <Eye size={11} /> {formatCompact(work.views)}
              </span>
            )}
            {work.likes != null && work.likes > 0 && (
              <span className="flex items-center gap-1">
                <Heart size={11} /> {formatCompact(work.likes)}
              </span>
            )}
            {isLive && (
              <span
                className="flex items-center gap-1 font-semibold"
                style={{ color: withAlpha(color, 0.98) }}
              >
                <Play size={10} fill="currentColor" /> Run
              </span>
            )}
          </span>
        </div>
      </div>
    </button>
  )
}