import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import WorkCard from './WorkCard'
import type { Work } from './data'

/**
 * Editor's Picks rail with explicit prev/next buttons, a visible progress bar,
 * keyboard support and native touch/trackpad scrolling. Nothing is clipped
 * without a control: every card is reachable by button, wheel, swipe or arrow keys.
 */
export default function FeaturedCarousel({
  works,
  accent,
  collectionLabel,
  canHover,
  animateLive,
  onOpen,
}: {
  works: Work[]
  accent: string
  collectionLabel: (work: Work) => string
  canHover: boolean
  animateLive: boolean
  onOpen: (work: Work) => void
}) {
  const railRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)
  const [index, setIndex] = useState(0)

  const measure = useCallback(() => {
    const el = railRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setCanPrev(el.scrollLeft > 4)
    setCanNext(el.scrollLeft < max - 4)
    const first = el.firstElementChild as HTMLElement | null
    if (first) {
      const cardWidth = first.getBoundingClientRect().width
      const gap = parseFloat(getComputedStyle(el).columnGap || '16') || 16
      const step = cardWidth + gap
      setIndex(Math.max(0, Math.min(works.length - 1, Math.round(el.scrollLeft / step))))
    }
  }, [works.length])

  useEffect(() => {
    const el = railRef.current
    if (!el) return
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      el.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  const scrollByPage = useCallback(
    (direction: 1 | -1) => {
      const el = railRef.current
      if (!el) return
      const first = el.firstElementChild as HTMLElement | null
      const gap = parseFloat(getComputedStyle(el).columnGap || '16') || 16
      const step = first ? first.getBoundingClientRect().width + gap : el.clientWidth * 0.8
      const cardsPerView = Math.max(1, Math.round(el.clientWidth / step))
      const distance = step * Math.max(1, cardsPerView - (direction > 0 ? 0 : 1))
      el.scrollBy({
        left: direction * distance,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    },
    []
  )

  const progress = works.length > 1 ? Math.min(1, (index + 1) / works.length) : 1

  if (works.length === 0) return null

  return (
    <section
      aria-label="Editor's Picks"
      aria-roledescription="carousel"
      className="relative mx-auto w-full max-w-[1640px] px-4 pt-10 sm:px-6 sm:pt-12"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div
            className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#ffb38a]"
            style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
          >
            <span className="h-px w-6 bg-[#ff8a5c]/70" />
            Curated by FXLab
          </div>
          <h2 className="mt-1.5 font-display text-[24px] font-semibold tracking-tight text-white sm:text-[30px]">
            Editor&apos;s Picks
          </h2>
          <p className="mt-1 max-w-xl text-[12px] leading-5 text-white/45 sm:text-[12.5px]">
            Hand-picked interactive demos and standout works — all {works.length} picks in one rail, with real previews.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-1.5 text-[11px] tabular-nums text-white/40 sm:flex"
            style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
            aria-live="polite"
          >
            <span className="text-white/80">{String(index + 1).padStart(2, '0')}</span>
            <span>/</span>
            <span>{String(works.length).padStart(2, '0')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={!canPrev}
              aria-label="Show previous Editor's Picks"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-all hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70 disabled:cursor-not-allowed disabled:border-white/[0.06] disabled:bg-transparent disabled:text-white/20 disabled:hover:border-white/[0.06] disabled:hover:bg-transparent"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={!canNext}
              aria-label="Show next Editor's Picks"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-all hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70 disabled:cursor-not-allowed disabled:border-white/[0.06] disabled:bg-transparent disabled:text-white/20 disabled:hover:border-white/[0.06] disabled:hover:bg-transparent"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={railRef}
        tabIndex={0}
        role="region"
        aria-label="Editor's Picks carousel — use left and right arrow keys to browse"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault()
            scrollByPage(1)
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault()
            scrollByPage(-1)
          }
        }}
        className="picker-rail -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/60 sm:mx-0 sm:px-0"
      >
        {works.map((item) => (
          <WorkCard
            key={item.key}
            work={item}
            accent={accent}
            collectionShort={collectionLabel(item)}
            canHover={canHover}
            animateLive={animateLive}
            onOpen={onOpen}
            className="w-[282px] shrink-0 snap-start sm:w-[332px] lg:w-[366px]"
          />
        ))}
      </div>

      <div className="mt-1 flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ff8a5c] to-[#ffb38a] transition-[width] duration-300"
            style={{ width: `${Math.max(8, progress * 100)}%` }}
          />
        </div>
        <span className="text-[10px] uppercase tracking-[0.14em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
          Scroll or use ← →
        </span>
      </div>
    </section>
  )
}