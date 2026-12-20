import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Code2, ExternalLink, Eye, Heart, Play, Terminal } from 'lucide-react'
import {
  formatCompact,
  LIVE_ACCENT,
  MONO,
  relativeDate,
  withAlpha,
  type Work,
} from './data'

const FORM_STYLE: Record<string, string> = {
  Live: 'border-[#ff8a5c]/45 bg-[#ff6a3d]/18 text-[#ffd2bd]',
  Demo: 'border-emerald-300/35 bg-emerald-300/12 text-emerald-200',
  Code: 'border-sky-300/35 bg-sky-300/12 text-sky-200',
  Prompt: 'border-amber-300/35 bg-amber-300/12 text-amber-200',
  Recipe: 'border-fuchsia-300/35 bg-fuchsia-300/12 text-fuchsia-200',
  Notes: 'border-white/15 bg-white/[0.06] text-white/55',
  Social: 'border-rose-300/35 bg-rose-300/12 text-rose-200',
  Video: 'border-rose-300/35 bg-rose-300/12 text-rose-200',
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

/** Cover with graceful fallback: X's CDN can be unreachable on some networks,
 *  so a failed image is replaced by a deliberate generated art panel. */
export function CoverArt({
  work,
  color,
  large = false,
}: {
  work: Work
  color: string
  large?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const hasCover = Boolean(work.cover) && !failed
  return (
    <>
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          background: `radial-gradient(120% 130% at 12% 0%, ${withAlpha(color, 0.46)} 0%, ${withAlpha(color, 0.09)} 38%, #070b10 80%)`,
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage: `linear-gradient(${withAlpha('#ffffff', 0.22)} 1px, transparent 1px), linear-gradient(90deg, ${withAlpha('#ffffff', 0.22)} 1px, transparent 1px)`,
            backgroundSize: large ? '46px 46px' : '26px 26px',
          }}
        />
        <div
          className="pointer-events-none absolute -right-4 -top-8 select-none font-black leading-none tracking-tighter"
          style={{
            color: withAlpha(color, 0.18),
            fontSize: large ? 'clamp(140px, 24vw, 320px)' : 'clamp(72px, 9vw, 128px)',
            fontFamily: MONO,
          }}
        >
          {String(work.rank).padStart(2, '0')}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3">
          <span
            className="rounded-md border border-white/10 bg-black/45 px-2 py-1 text-[10px] tracking-[0.18em] backdrop-blur-md"
            style={{ color: withAlpha(color, 0.95), fontFamily: MONO }}
          >
            {work.categoryLabel ?? work.collection.toUpperCase()}
          </span>
          {!large && (
            <span className="hidden truncate text-[10px] text-white/35 sm:block">
              {work.author}
            </span>
          )}
        </div>
      </div>
      {hasCover && (
        <img
          src={work.cover}
          alt=""
          loading={large ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full ${large ? 'object-contain' : 'object-cover'} transition duration-700`}
          style={{ opacity: loaded ? 1 : 0 }}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </>
  )
}

/** Generative poster for LIVE demos: category-colour gradient + grid + large glyph icon */
export function LivePoster({ work, large = false }: { work: Work; large?: boolean }) {
  const color = work.categoryColor ?? LIVE_ACCENT
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: `radial-gradient(120% 130% at 24% 0%, ${withAlpha(color, 0.5)} 0%, ${withAlpha(color, 0.14)} 42%, #070b10 84%)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage: `linear-gradient(${withAlpha('#ffffff', 0.22)} 1px, transparent 1px), linear-gradient(90deg, ${withAlpha('#ffffff', 0.22)} 1px, transparent 1px)`,
          backgroundSize: large ? '46px 46px' : '28px 28px',
        }}
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none leading-none"
        style={{
          fontSize: large ? 'clamp(120px, 16vw, 240px)' : 'clamp(56px, 6.5vw, 104px)',
          filter: `drop-shadow(0 0 28px ${withAlpha(color, 0.55)})`,
        }}
        aria-hidden="true"
      >
        {work.icon ?? '▶'}
      </div>
      <div
        className="pointer-events-none absolute -bottom-6 -right-3 select-none font-black leading-none tracking-tighter"
        style={{
          color: withAlpha(color, 0.16),
          fontSize: large ? 'clamp(140px, 24vw, 300px)' : 'clamp(64px, 8vw, 110px)',
          fontFamily: MONO,
        }}
        aria-hidden="true"
      >
        {String(work.rank).padStart(2, '0')}
      </div>
    </div>
  )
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
  onOpen,
  className = '',
}: {
  work: Work
  accent: string
  collectionShort: string
  canHover: boolean
  onOpen: (work: Work) => void
  className?: string
}) {
  const [armed, setArmed] = useState(false)
  const [hovered, setHovered] = useState(false)
  const color = work.categoryColor ?? accent
  const isLive = work.kind === 'live'
  const badges = [...work.forms].sort((a, b) => FORM_ORDER.indexOf(a) - FORM_ORDER.indexOf(b))
  const visibleBadges = isLive ? [] : badges.slice(0, 3)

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
      className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
        isLive
          ? 'border-[#ff8a5c]/25 bg-[#100c0a]/85 hover:border-[#ff8a5c]/55 hover:bg-[#15100c]'
          : 'border-white/[0.08] bg-[#0a0e13]/80 hover:border-white/25 hover:bg-[#0c1218]'
      } ${className}`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#0b1016]">
        {isLive ? <LivePoster work={work} /> : <CoverArt work={work} color={color} />}
        {armed && work.video && !isLive && <HoverVideo src={work.video} playing={hovered} />}

        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          {isLive ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ff9c72]/50 bg-black/60 px-2 py-1 text-[10px] font-bold tracking-[0.14em] text-[#ffd2bd] backdrop-blur-md"
              style={{ fontFamily: MONO }}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff8a5c] opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff6a3d]" />
              </span>
              LIVE
            </span>
          ) : (
            <>
              <span
                className="rounded-md border border-white/10 bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-white/80 backdrop-blur-md"
                style={{ fontFamily: MONO }}
              >
                #{work.rank}
              </span>
              {work.editorPick && (
                <span className="rounded-md border border-amber-200/40 bg-amber-300/20 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.1em] text-amber-100 backdrop-blur-md">
                  Editor's Pick
                </span>
              )}
            </>
          )}
        </div>

        {isLive ? (
          <span
            className="absolute right-2.5 top-2.5 rounded-md border px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.06em] backdrop-blur-md"
            style={{
              borderColor: withAlpha(color, 0.4),
              background: withAlpha(color, 0.16),
              color: withAlpha(color, 0.95),
            }}
          >
            {work.categoryLabel} · Interactive
          </span>
        ) : (
          visibleBadges.length > 0 && (
            <div className="absolute right-2.5 top-2.5 flex max-w-[72%] flex-wrap justify-end gap-1">
              {visibleBadges.map((badge) => (
                <FormBadge key={badge} form={badge} />
              ))}
              {badges.length > visibleBadges.length && (
                <span className="rounded-md border border-white/15 bg-black/50 px-1.5 py-0.5 text-[9px] text-white/60 backdrop-blur-md">
                  +{badges.length - visibleBadges.length}
                </span>
              )}
            </div>
          )
        )}

        {isLive ? (
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full border border-[#ff9c72]/40 bg-black/65 px-2.5 py-1 text-[10px] font-semibold tracking-[0.06em] text-[#ffd2bd] backdrop-blur-md transition-colors group-hover:bg-[#ff6a3d] group-hover:text-black">
            <Play size={10} fill="currentColor" /> Run now
          </div>
        ) : (
          work.video &&
          canHover && (
            <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2 py-1 text-[9px] uppercase tracking-[0.14em] text-white/70 opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100">
              <Play size={9} /> Hover to preview
            </div>
          )
        )}
      </div>

      <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
        <div className="flex items-center gap-1.5 text-[10px] tracking-[0.06em] text-white/35">
          <span style={{ color: withAlpha(color, 0.95) }}>{isLive ? 'FXLab LIVE' : collectionShort}</span>
          {work.categoryLabel && work.collection === 'astra' && (
            <>
              <span className="text-white/20">/</span>
              <span>{work.categoryLabel}</span>
            </>
          )}
          {work.posted && (
            <>
              <span className="text-white/20">·</span>
              <span>{relativeDate(work.posted)}</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[12.5px] font-semibold leading-snug text-white/[0.92] sm:text-[13.5px]">
          {work.title}
        </h3>
        {work.titleAlt && (
          <p className="mt-0.5 line-clamp-1 text-[10.5px] text-white/[0.34]">{work.titleAlt}</p>
        )}
        <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-[1.55] text-white/[0.5] sm:text-[11.5px] sm:leading-[1.6]">
          {work.summary}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[10px] text-white/40 sm:text-[10.5px]">
          <span className="min-w-0 truncate">
            {work.author || 'Anonymous'}
            {work.handle ? ` · ${work.handle}` : ''}
          </span>
          <span className="flex shrink-0 items-center gap-2.5">
            {work.views != null && (
              <span className="flex items-center gap-1">
                <Eye size={11} /> {formatCompact(work.views)}
              </span>
            )}
            {work.likes != null && (
              <span className="flex items-center gap-1">
                <Heart size={11} /> {formatCompact(work.likes)}
              </span>
            )}
            {isLive && (
              <span className="flex items-center gap-1 font-semibold" style={{ color: withAlpha(color, 0.95) }}>
                <Play size={10} fill="currentColor" /> Run
              </span>
            )}
          </span>
        </div>
      </div>
    </button>
  )
}