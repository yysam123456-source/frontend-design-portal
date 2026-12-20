import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, ExternalLink, RotateCw, X as XIcon } from 'lucide-react'
import { CATEGORY_META_MAP } from './categoryMeta'
import { MONO, withAlpha } from './data'
import { LiveShowcaseStage, type LiveShowcase } from './LiveShowcases'

/**
 * Full-screen LIVE player: runs an interactive demo right after a LIVE card is clicked.
 * - Floating top bar: back to gallery / title / copy link / standalone page / close
 * - iframe demos show loading feedback (12s timeout + reload)
 * - Esc closes; focus returns to the card that opened it
 */
export default function LivePlayer({
  entry,
  onClose,
}: {
  entry: LiveShowcase
  onClose: () => void
}) {
  const [frameLoading, setFrameLoading] = useState(Boolean(entry.frame))
  const [reloadKey, setReloadKey] = useState(0)
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<number | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const entryRef = useRef(entry)
  entryRef.current = entry

  const meta = CATEGORY_META_MAP[entry.cat]
  const color = meta?.color ?? '#ff6a3d'

  /* reset loading when switching demos */
  useEffect(() => {
    setFrameLoading(Boolean(entry.frame))
    setReloadKey(0)
    const timer = entry.frame ? window.setTimeout(() => setFrameLoading(false), 12000) : null
    return () => {
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [entry])

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      document.body.style.overflow = previousOverflow
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      previousFocus?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  const copyLink = useCallback(async () => {
    const url = `${window.location.origin}/live/${entry.id}/`
    let ok = false
    try {
      await navigator.clipboard.writeText(url)
      ok = true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = url
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        ok = document.execCommand('copy')
        document.body.removeChild(ta)
      } catch {
        ok = false
      }
    }
    if (!ok) return
    setCopied(true)
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
  }, [entry.id])

  return (
    <div
      className="fixed inset-0 z-[170] bg-[#05070a] text-white"
      role="dialog"
      aria-modal="true"
      aria-label={`${entry.label} — interactive demo`}
      data-live-player={entry.id}
    >
      {/* stage */}
      <div key={reloadKey} className="absolute inset-0">
        <LiveShowcaseStage entry={entry} onReady={() => setFrameLoading(false)} />
      </div>

      {/* loading status for iframe demos */}
      {frameLoading && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-10 grid place-items-center bg-[#05070b]"
        >
          <div className="px-6 text-center">
            <div className="text-3xl leading-none" aria-hidden="true">
              {entry.icon}
            </div>
            <div
              className="mt-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-white/35"
              style={{ fontFamily: MONO }}
            >
              Loading live demo
            </div>
            <div className="mt-2 text-sm font-medium text-white/75">{entry.label}</div>
            <div className="mx-auto mt-5 h-px w-32 overflow-hidden bg-white/10">
              <div className="h-px w-1/3 animate-pulse bg-[#ff8a5c]" />
            </div>
            <p className="mt-4 text-[11px] text-white/30">Heavy 3D scenes may take a few seconds on first load</p>
          </div>
        </div>
      )}

      {/* floating top bar */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 bg-gradient-to-b from-black/80 via-black/45 to-transparent px-3 pb-8 sm:px-5"
        style={{ paddingTop: 'max(10px, env(safe-area-inset-top))' }}
      >
        <div className="pointer-events-auto flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-black/55 px-3 text-[12px] font-medium text-white/85 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70"
          >
            <ArrowLeft size={15} />
            <span>Back to gallery</span>
          </button>
          <div className="hidden min-w-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-black/45 px-3 py-1.5 backdrop-blur-md sm:flex">
            <span className="text-[16px] leading-none" aria-hidden="true">
              {entry.icon}
            </span>
            <span className="max-w-[260px] truncate text-[12.5px] font-semibold text-white/90">
              {entry.label}
            </span>
            <span
              className="shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.08em]"
              style={{
                borderColor: withAlpha(color, 0.4),
                background: withAlpha(color, 0.15),
                color: withAlpha(color, 0.95),
              }}
            >
              {meta?.label ?? entry.cat}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          {entry.frame && (
            <button
              type="button"
              onClick={() => {
                setFrameLoading(true)
                setReloadKey((k) => k + 1)
              }}
              aria-label="Reload demo"
              title="Reload"
              className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-black/55 text-white/75 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70"
            >
              <RotateCw size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={copyLink}
            className="hidden h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-black/55 px-3 text-[12px] font-medium text-white/80 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70 sm:flex"
          >
            {copied ? <Check size={14} className="text-[#7cf7b0]" /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <a
            href={`/live/${entry.id}/`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open this demo in a new tab"
            title="Open in new tab"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-black/55 text-white/75 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70"
          >
            <ExternalLink size={15} />
          </a>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close demo and return to gallery"
            title="Close (Esc)"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-black/55 text-white/80 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70"
          >
            <XIcon size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}