import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Code2,
  Compass,
  Heart,
  Palette,
  Play,
  Search as SearchIcon,
  Sparkles,
  Star,
  TrendingUp,
  Wrench,
  X as XIcon,
} from 'lucide-react'
import Navigation from '../Navigation'
import { SITE_ORIGIN, useDocumentMeta } from '../../hooks/useDocumentMeta'
import {
  formatCompact,
  MONO,
  relativeDate,
  withAlpha,
  type Work,
} from './data'
import { useGallery, usePersonalization, LENS_IDS, type LensId } from './useGallery'
import { useWorkModal } from './useWorkModal'
import { CoverArt } from './WorkCard'
import WorkCard from './WorkCard'
import WorkDetail from './WorkDetail'
import LivePlayer from './LivePlayer'
import FeaturedCarousel from './FeaturedCarousel'

const LENS_META: Record<LensId, { label: string; short: string; sub: string; icon: typeof Compass; color: string }> = {
  explore: {
    label: 'Explore',
    short: 'Explore',
    sub: 'A daily cross-section of the best work on the web',
    icon: Compass,
    color: '#7cf7b0',
  },
  designer: {
    label: 'Design',
    short: 'Design',
    sub: 'Visual craft, motion and interaction to study and steal from',
    icon: Palette,
    color: '#f59e0b',
  },
  builder: {
    label: 'Build',
    short: 'Build',
    sub: 'Prompts, recipes and reproducible ideas you can rebuild today',
    icon: Wrench,
    color: '#a78bfa',
  },
  code: {
    label: 'Code',
    short: 'Code',
    sub: 'Runnable demos, Web3D and source code that works in the browser',
    icon: Code2,
    color: '#38bdf8',
  },
}

const TRENDING_TERMS = ['ASCII', 'Three.js', 'Agent', 'Game', 'Glass', 'Prompt'] as const

function collectionLabelFor(work: Work): string {
  if (work.kind === 'live') return 'FXLab LIVE'
  const labels: Record<string, string> = {
    astra: 'Astra',
    aholo: 'Aholo Top 50',
    web3d: 'Web3D Daily',
    fable: 'Fable 76',
    'golden-line': 'Golden Line',
    'facade-crafter': 'Facade Crafter',
    openpixel: 'OpenPixel',
  }
  return labels[work.collection] ?? work.collection
}

export default function HomePage({ initialLive }: { initialLive?: string }) {
  const navigate = useNavigate()
  const {
    data,
    error,
    loading,
    retry,
    works,
    weeklyPicks,
    newRising,
    deepCuts,
    mediumStats,
    liveWorks,
    totalCount,
  } = useGallery()
  const {
    lens,
    setLens,
    favoriteKeys,
    toggleFavorite,
    recentKeys,
    recordRecent,
    forYou,
  } = usePersonalization(works, weeklyPicks)
  const [query, setQuery] = useState('')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [canHover, setCanHover] = useState(false)

  const workCount = works.filter((w) => w.kind === 'work').length

  const modal = useWorkModal({
    works,
    list: works.filter((w) => w.kind === 'work'),
    initialLive,
    recordRecent,
    onFavoriteToggle: (key) => toggleFavorite(key),
  })

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    setCanHover(window.matchMedia('(hover: hover) and (pointer: fine)').matches)
  }, [])

  const animateLive = !reducedMotion

  useDocumentMeta(
    modal.liveEntry
      ? {
          title: `${modal.liveEntry.label} — Interactive Demo · Frontend Design Gallery`,
          description: modal.liveEntry.descEn,
          canonical: `${SITE_ORIGIN}/live/${modal.liveEntry.id}/`,
        }
      : {
          title: 'Frontend Design Gallery — Editor’s Picks, Web3D & Runnable Demos',
          description:
            'An editor-led visual gallery of 3,000+ AI, Web3D and creative-coding works plus 28 runnable interactive demos — organized by medium, goal and real previews.',
          canonical: `${SITE_ORIGIN}/`,
        }
  )

  const lensedPicks = useMemo(() => {
    const list = weeklyPicks.length > 0 ? weeklyPicks : []
    if (lens === 'explore') return list
    return list
      .map((w, i) => ({ w, i, match: (w.pickLens === lens ? 0 : 1) + (w.lenses?.includes(lens) ? 0 : 0.5) }))
      .sort((a, b) => a.match - b.match || a.i - b.i)
      .map((x) => x.w)
  }, [weeklyPicks, lens])

  const lensedRising = useMemo(() => {
    if (lens === 'explore') return newRising.slice(0, 8)
    return newRising
      .map((w, i) => ({ w, i, match: w.lenses?.includes(lens) ? 0 : 1 }))
      .sort((a, b) => a.match - b.match || a.i - b.i)
      .slice(0, 8)
      .map((x) => x.w)
  }, [newRising, lens])

  const heroMain = lensedPicks[0] ?? null
  const heroSide = lensedPicks.slice(1, 3)

  const lensCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const w of works) {
      for (const l of w.lenses ?? []) map.set(l, (map.get(l) ?? 0) + 1)
    }
    return map
  }, [works])

  const openSearch = useCallback(
    (value: string) => {
      const q = value.trim()
      navigate(q ? `/explore/?q=${encodeURIComponent(q)}` : '/explore/')
    },
    [navigate]
  )

  const focusSearch = useCallback(() => {
    const el = document.getElementById('home-search') as HTMLInputElement | null
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (modal.detailWork || modal.liveEntry) return
      const target = event.target as HTMLElement | null
      const typing = target?.closest('input, textarea, select, [contenteditable="true"]')
      const isSlash = event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey
      const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
      if (!isSlash && !isCmdK) return
      event.preventDefault()
      focusSearch()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modal.detailWork, modal.liveEntry, focusSearch])

  const lensMeta = LENS_META[lens]
  const hasSignals = favoriteKeys.length > 0 || recentKeys.length > 0

  return (
    <div
      className="min-h-screen overflow-x-clip bg-[#05070a] text-white"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      <Navigation active="gallery" onSearch={focusSearch} />

      <main className="pt-14">
        {/* ══════════ HERO ══════════ */}
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(1100px 460px at 8% -20%, rgba(124,247,176,0.14), transparent 68%), radial-gradient(900px 420px at 92% -10%, rgba(255,106,61,0.13), transparent 70%), radial-gradient(700px 300px at 55% 120%, rgba(56,189,248,0.07), transparent 70%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div className="relative mx-auto grid w-full max-w-[1640px] gap-8 px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:gap-12">
            <div className="min-w-0">
              <div
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50"
                style={{ fontFamily: MONO }}
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7cf7b0] opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#7cf7b0]" />
                </span>
                FXLab Gallery · Editor-led visual index
              </div>

              <h1 className="mt-5 font-display text-[40px] font-bold leading-[0.98] tracking-[-0.035em] text-white min-[420px]:text-[46px] sm:text-[58px] lg:text-[64px]">
                See what the web
                <br />
                <span className="bg-gradient-to-r from-[#7cf7b0] via-[#9af7ff] to-[#ffb38a] bg-clip-text text-transparent">
                  can really look like.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-[13.5px] leading-6 text-white/55 sm:text-[15px] sm:leading-7">
                <strong className="font-semibold text-white/85">
                  {loading ? '3,000+' : workCount.toLocaleString()} AI &amp; Web3D works
                </strong>{' '}
                and{' '}
                <strong className="font-semibold text-[#ffd2bd]">
                  {liveWorks.length} runnable live demos
                </strong>
                , filtered by real previews and edited for people who make things.
              </p>

              {/* Search goes to Explore */}
              <form
                className="relative mt-6 max-w-xl"
                onSubmit={(event) => {
                  event.preventDefault()
                  openSearch(query)
                }}
              >
                <SearchIcon
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35"
                />
                <input
                  id="home-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by idea, tool or medium — try “ASCII”, “Three.js”, “game”…"
                  aria-label="Search the gallery"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-2xl border border-white/12 bg-black/45 pl-11 pr-28 text-[13.5px] text-white shadow-[0_20px_60px_-30px_rgba(124,247,176,0.45)] backdrop-blur-xl transition-colors placeholder:text-white/30 focus:border-[#7cf7b0]/55 focus:bg-black/60 focus:outline-none focus:ring-4 focus:ring-[#7cf7b0]/10 [&::-webkit-search-cancel-button]:hidden"
                  style={{ height: 52 }}
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="grid h-7 w-7 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <XIcon size={14} />
                    </button>
                  ) : (
                    <kbd
                      className="hidden rounded-md border border-white/12 bg-white/[0.04] px-2 py-1 text-[10px] text-white/40 sm:inline"
                      style={{ fontFamily: MONO }}
                    >
                      Ctrl K
                    </kbd>
                  )}
                  <button
                    type="submit"
                    aria-label="Search in Explore"
                    className="grid h-9 w-9 place-items-center rounded-xl bg-[#7cf7b0] text-[#04120a] transition-colors hover:bg-[#a5ffd0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/70"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
              </form>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="mr-1 text-white/30">Trending:</span>
                {TRENDING_TERMS.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => openSearch(word)}
                    className="rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-white/55 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
                  >
                    {word}
                  </button>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <a
                  href="/explore/"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#7cf7b0] px-5 text-[12.5px] font-bold text-[#04120a] shadow-[0_14px_40px_-16px_rgba(124,247,176,0.7)] transition-colors hover:bg-[#a5ffd0]"
                >
                  Browse all {loading ? '3,000+' : totalCount.toLocaleString()} works <ArrowRight size={13} />
                </a>
                <a
                  href="/collections/"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-[12.5px] font-semibold text-white/80 transition-colors hover:border-white/35 hover:bg-white/[0.08] hover:text-white"
                >
                  Collections
                </a>
                <a
                  href="#live"
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[12px] font-medium text-white/50 transition-colors hover:text-white"
                >
                  <Play size={12} fill="currentColor" /> {liveWorks.length} live demos
                </a>
              </div>

              <dl className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/[0.07] pt-5">
                {[
                  { label: 'Total entries', value: loading ? '—' : totalCount.toLocaleString(), color: '#7cf7b0' },
                  { label: 'Runnable live', value: String(liveWorks.length), color: '#ff8a5c' },
                  { label: 'Animated captures', value: loading ? '—' : works.filter((w) => w.animated).length.toLocaleString(), color: '#9af7ff' },
                  { label: 'Curated sources', value: '6', color: '#f59e0b' },
                ].map((stat) => (
                  <div key={stat.label}>
                    <dt className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.16em] text-white/35" style={{ fontFamily: MONO }}>
                      <span className="h-1 w-1 rounded-full" style={{ background: stat.color }} />
                      {stat.label}
                    </dt>
                    <dd className="mt-1 font-display text-[22px] font-semibold leading-none tracking-tight text-white">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* hero feature — one main pick + two supporting picks */}
            <div className="min-w-0">
              {loading || !heroMain ? (
                <div className="aspect-[16/11] w-full animate-pulse rounded-3xl border border-white/[0.06] bg-white/[0.025]" />
              ) : (
                <div className="relative">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span
                      className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ffd2bd]"
                      style={{ fontFamily: MONO }}
                    >
                      <Star size={11} className="text-amber-300" fill="currentColor" /> Editor&apos;s Pick · This Week
                    </span>
                    <a href="/explore/?sort=picks" className="inline-flex items-center gap-1 text-[11px] font-medium text-white/45 transition-colors hover:text-white">
                      All picks <ArrowRight size={11} />
                    </a>
                  </div>

                  <article className="group relative overflow-hidden rounded-3xl border border-white/12 bg-[#0a0e13] shadow-[0_30px_90px_-40px_rgba(0,0,0,0.95)]">
                    <button
                      type="button"
                      onClick={() => modal.openItem(heroMain)}
                      className="block w-full text-left"
                      aria-label={`Open ${heroMain.title}`}
                    >
                      <div className="relative aspect-[16/9.4] w-full overflow-hidden">
                        <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]">
                          <CoverArt work={heroMain} color={heroMain.cat8Color ?? '#7cf7b0'} animate={animateLive} eager />
                        </div>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                        <div className="absolute left-3 top-3 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200/50 bg-amber-300/25 px-2 py-1 text-[9.5px] font-semibold text-amber-50 backdrop-blur-md">
                            ★ Editor&apos;s Pick
                          </span>
                          {heroMain.kind === 'live' && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#ff9c72]/45 bg-black/65 px-2 py-1 text-[9px] font-bold tracking-[0.12em] text-[#ffd2bd] backdrop-blur-md" style={{ fontFamily: MONO }}>
                              <span className="h-1.5 w-1.5 rounded-full bg-[#ff6a3d]" /> LIVE
                            </span>
                          )}
                        </div>
                        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: heroMain.cat8Color, fontFamily: MONO }}>
                            {heroMain.cat8Label} · {collectionLabelFor(heroMain)}
                          </div>
                          <h2 className="mt-1.5 font-display text-[22px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
                            {heroMain.title}
                          </h2>
                          <p className="mt-1.5 line-clamp-2 max-w-2xl text-[12px] leading-5 text-white/70 sm:text-[13px]">
                            {heroMain.editorNote || heroMain.summary}
                          </p>
                        </div>
                      </div>
                    </button>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3 sm:px-5">
                      <span className="text-[11px] text-white/45">
                        {heroMain.author || 'FXLab'} · {heroMain.animated ? 'Animated capture' : 'Real screenshot'} · {relativeDate(heroMain.posted) || 'Curated'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => modal.openItem(heroMain)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[11.5px] font-bold ${
                            heroMain.kind === 'live' ? 'bg-[#ff6a3d] text-[#190803]' : 'bg-white text-[#05070a]'
                          }`}
                        >
                          {heroMain.kind === 'live' ? <Play size={11} fill="currentColor" /> : <ArrowUpRight size={12} />}
                          {heroMain.kind === 'live' ? 'Run live demo' : 'Open details'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(heroMain.key)}
                          aria-pressed={favoriteKeys.includes(heroMain.key)}
                          aria-label="Save this pick"
                          className={`grid h-9 w-9 place-items-center rounded-full border transition-colors ${
                            favoriteKeys.includes(heroMain.key)
                              ? 'border-amber-300/50 bg-amber-300/20 text-amber-200'
                              : 'border-white/12 bg-white/[0.04] text-white/55 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <Heart size={13} fill={favoriteKeys.includes(heroMain.key) ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>
                  </article>

                  {heroSide.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {heroSide.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => modal.openItem(item)}
                          className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b1016] text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-white/30"
                        >
                          <div className="relative aspect-[16/8.5] w-full overflow-hidden">
                            <CoverArt work={item} color={item.cat8Color ?? '#7cf7b0'} animate={animateLive} eager />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                          </div>
                          <div className="absolute inset-x-0 bottom-0 p-2.5">
                            <div className="text-[9px] font-semibold uppercase tracking-[0.12em]" style={{ color: item.cat8Color, fontFamily: MONO }}>
                              {item.cat8Label}
                            </div>
                            <div className="mt-0.5 truncate font-display text-[12.5px] font-semibold text-white">{item.title}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ══════════ START WITH YOUR GOAL · LENS SWITCHER ══════════ */}
        <section aria-label="Start with your goal" className="mx-auto w-full max-w-[1640px] px-4 pt-10 sm:px-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.26em] text-white/45" style={{ fontFamily: MONO }}>
                Start with your goal
              </h2>
              <p className="mt-1 text-[12.5px] text-white/40">
                Pick a lens to tune this page — nothing is hidden, everything is re-ranked for how you want to browse.
              </p>
            </div>
            <span className="text-[10.5px] text-white/35">
              Active view · <span className="font-semibold" style={{ color: lensMeta.color }}>{lensMeta.label}</span>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {LENS_IDS.map((id) => {
              const meta = LENS_META[id]
              const Icon = meta.icon
              const active = lens === id
              const count = lensCounts.get(id) ?? 0
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLens(id)}
                  aria-pressed={active}
                  className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
                    active ? 'bg-white/[0.07]' : 'border-white/[0.08] bg-white/[0.025] hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.05]'
                  }`}
                  style={{
                    borderColor: active ? withAlpha(meta.color, 0.65) : undefined,
                    boxShadow: active ? `0 18px 50px -30px ${withAlpha(meta.color, 0.65)}` : undefined,
                  }}
                >
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border"
                    style={{
                      borderColor: withAlpha(meta.color, 0.32),
                      background: withAlpha(meta.color, active ? 0.18 : 0.09),
                      color: meta.color,
                    }}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-white/95">{meta.label}</span>
                      <span className="text-[10.5px] tabular-nums text-white/40" style={{ fontFamily: MONO }}>
                        {count.toLocaleString()}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-white/45">{meta.sub}</span>
                  </span>
                  {active && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: meta.color }} />}
                </button>
              )
            })}
          </div>
        </section>

        {/* ══════════ EDITOR'S PICKS 2.0 ══════════ */}
        <FeaturedCarousel
          id="picks"
          works={lensedPicks}
          accent="#ffb38a"
          collectionLabel={collectionLabelFor}
          canHover={canHover}
          animateLive={animateLive}
          onOpen={modal.openItem}
          eyebrow={`Editor's Picks · ${data?.editorial.week ?? 'This Week'}`}
          title="Editor's Picks"
          description={`Twelve picks re-scored this week across craft (30), originality (20), usefulness (20), reproducibility (15), freshness (10) and traction (5) — every one backed by a real preview.`}
          viewAllHref="/explore/?sort=picks"
          viewAllLabel="See all picks"
          favoriteKeys={new Set(favoriteKeys)}
          onToggleFavorite={(w) => toggleFavorite(w.key)}
          lens={lens}
          eagerCount={2}
        />

        {/* ══════════ NEW & RISING ══════════ */}
        <section className="mx-auto w-full max-w-[1640px] px-4 pt-10 sm:px-6 sm:pt-12" aria-label="New and Rising">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#7cf7b0]" style={{ fontFamily: MONO }}>
                <span className="h-px w-6 bg-[#7cf7b0]/70" /> Fresh this week
              </div>
              <h2 className="mt-1.5 flex items-center gap-2 font-display text-[24px] font-semibold tracking-tight text-white sm:text-[30px]">
                New &amp; Rising <TrendingUp size={20} className="text-[#7cf7b0]" />
              </h2>
              <p className="mt-1 max-w-2xl text-[12px] leading-5 text-white/45 sm:text-[12.5px]">
                Recently posted work with real previews and fast-rising traction — what the community is looking at right now.
              </p>
            </div>
            <a href="/explore/?sort=new" className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-white/65 transition-colors hover:border-white/30 hover:text-white">
              See all new <ArrowRight size={11} />
            </a>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[16/13] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4">
              {lensedRising.map((work, i) => (
                <WorkCard
                  key={work.key}
                  work={work}
                  accent="#7cf7b0"
                  collectionShort={collectionLabelFor(work)}
                  canHover={canHover}
                  animateLive={animateLive}
                  onOpen={modal.openItem}
                  lens={lens}
                  eager={i < 2}
                  favorited={favoriteKeys.includes(work.key)}
                  onToggleFavorite={(w) => toggleFavorite(w.key)}
                />
              ))}
            </div>
          )}
        </section>

        {/* ══════════ EXPLORE BY MEDIUM ══════════ */}
        <section className="mx-auto w-full max-w-[1640px] px-4 pt-10 sm:px-6 sm:pt-12" aria-label="Explore by medium">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9af7ff]" style={{ fontFamily: MONO }}>
                <span className="h-px w-6 bg-[#9af7ff]/70" /> Eight media
              </div>
              <h2 className="mt-1.5 font-display text-[24px] font-semibold tracking-tight text-white sm:text-[30px]">
                Explore by Medium
              </h2>
              <p className="mt-1 max-w-2xl text-[12px] leading-5 text-white/45 sm:text-[12.5px]">
                From 3D worlds to agents and audio — every medium gets a real collage pulled from its highest-scoring previews.
              </p>
            </div>
            <a href="/explore/" className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-white/65 transition-colors hover:border-white/30 hover:text-white">
              Open Explore <ArrowRight size={11} />
            </a>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {mediumStats.map((cat) => (
                <a
                  key={cat.id}
                  href={`/explore/?cat=${cat.id}`}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0e13] transition-all duration-300 hover:-translate-y-1 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
                >
                  <div className="grid h-[134px] grid-cols-3 gap-px overflow-hidden bg-black/40">
                    {cat.covers.map((w, i) => (
                      <div key={w.key} className="relative overflow-hidden bg-[#0b1016]">
                        <div className={`absolute inset-0 transition-transform duration-500 group-hover:scale-110 ${i === 0 ? 'delay-0' : 'delay-75'}`}>
                          <CoverArt work={w} color={w.cat8Color ?? cat.color} animate={false} />
                        </div>
                      </div>
                    ))}
                    {cat.covers.length === 0 && (
                      <div className="col-span-3 grid place-items-center text-[11px] text-white/30">No preview yet</div>
                    )}
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 p-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-white/95">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: cat.color }} />
                        <span className="truncate">{cat.label}</span>
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-white/40">
                        {cat.count.toLocaleString()} works
                      </div>
                    </div>
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-colors group-hover:bg-white group-hover:text-[#05070a]"
                      style={{ borderColor: withAlpha(cat.color, 0.4), color: cat.color }}
                    >
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>

        {/* ══════════ RUNNABLE LIVE ══════════ */}
        {liveWorks.length > 0 && (
          <FeaturedCarousel
            id="live"
            works={liveWorks}
            accent="#ff6a3d"
            collectionLabel={() => 'FXLab LIVE'}
            canHover={canHover}
            animateLive={animateLive}
            onOpen={modal.openItem}
            eyebrow={`${liveWorks.length} demos you can run right now`}
            title="Runnable LIVE"
            description="Original FXLab interactive demos — no download, no plugin. Open any card and it runs full-screen in the gallery."
            viewAllHref="/explore/?type=live"
            viewAllLabel="See all live demos"
            favoriteKeys={new Set(favoriteKeys)}
            onToggleFavorite={(w) => toggleFavorite(w.key)}
            lens={lens}
            eagerCount={1}
          />
        )}

        {/* ══════════ DEEP CUTS ══════════ */}
        <section className="mx-auto w-full max-w-[1640px] px-4 pt-10 sm:px-6 sm:pt-12" aria-label="Deep Cuts">
          <div className="mb-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#a78bfa]" style={{ fontFamily: MONO }}>
              <span className="h-px w-6 bg-[#a78bfa]/70" /> Hidden gems
            </div>
            <h2 className="mt-1.5 font-display text-[24px] font-semibold tracking-tight text-white sm:text-[30px]">
              Deep Cuts
            </h2>
            <p className="mt-1 max-w-2xl text-[12px] leading-5 text-white/45 sm:text-[12.5px]">
              High-scoring preview-ready works that sit below the top ranks of their collections. Less seen, worth the click.
            </p>
          </div>
          {!loading && deepCuts.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <WorkCard
                work={deepCuts[0]}
                accent="#a78bfa"
                collectionShort={collectionLabelFor(deepCuts[0])}
                canHover={canHover}
                animateLive={animateLive}
                onOpen={modal.openItem}
                lens={lens}
                favorited={favoriteKeys.includes(deepCuts[0].key)}
                onToggleFavorite={(w) => toggleFavorite(w.key)}
              />
              <div className="flex flex-col divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
                {deepCuts.slice(1, 6).map((work) => (
                  <button
                    key={work.key}
                    type="button"
                    onClick={() => modal.openItem(work)}
                    className="group flex items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7cf7b0]/50"
                  >
                    <span className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0b1016]">
                      <CoverArt work={work} color={work.cat8Color ?? '#a78bfa'} animate={false} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-white/90">{work.title}</span>
                      <span className="mt-0.5 block truncate text-[10.5px]" style={{ color: work.cat8Color }}>
                        {work.cat8Label} · {collectionLabelFor(work)}
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-[11px] text-white/42">{work.editorNote || work.summary}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 text-[10px] text-white/35">
                      <ArrowUpRight size={13} className="opacity-50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      {work.likes != null && work.likes > 0 && <span>{formatCompact(work.likes)} ♥</span>}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ══════════ FOR YOU ══════════ */}
        <section className="mx-auto w-full max-w-[1640px] px-4 pt-10 sm:px-6 sm:pt-12" aria-label="For You">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#f59e0b]" style={{ fontFamily: MONO }}>
                <span className="h-px w-6 bg-[#f59e0b]/70" /> Personalised · not editor picks
              </div>
              <h2 className="mt-1.5 flex items-center gap-2 font-display text-[24px] font-semibold tracking-tight text-white sm:text-[30px]">
                For You <Sparkles size={19} className="text-[#f59e0b]" />
              </h2>
              <p className="mt-1 max-w-2xl text-[12px] leading-5 text-white/45 sm:text-[12.5px]">
                {hasSignals
                  ? `Tuned locally from ${favoriteKeys.length} saved and ${recentKeys.length} recently viewed works — never mixed with the editor picks.`
                  : `A starter feed for the ${lensMeta.label} lens. Save or open any work and this row learns what you like.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-white/35">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.025] px-2.5 py-1">
                <Heart size={10} /> {favoriteKeys.length} saved
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.025] px-2.5 py-1">
                <Clock size={10} /> {recentKeys.length} recent
              </span>
              <span>stored on this device</span>
            </div>
          </div>
          {!loading && (
            <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4">
              {forYou.map((work) => (
                <WorkCard
                  key={work.key}
                  work={work}
                  accent="#f59e0b"
                  collectionShort={collectionLabelFor(work)}
                  canHover={canHover}
                  animateLive={animateLive}
                  onOpen={modal.openItem}
                  lens={lens}
                  favorited={favoriteKeys.includes(work.key)}
                  onToggleFavorite={(w) => toggleFavorite(w.key)}
                />
              ))}
            </div>
          )}
        </section>

        {/* ══════════ BROWSE ALL CTA ══════════ */}
        <section className="mx-auto w-full max-w-[1640px] px-4 pb-20 pt-12 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0d1a16] via-[#0a0e13] to-[#170f0b] px-6 py-9 sm:px-10">
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#7cf7b0]/10 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="font-display text-[24px] font-bold tracking-tight text-white sm:text-[30px]">
                  Looking for something specific?
                </h2>
                <p className="mt-2 text-[13px] leading-6 text-white/55">
                  Explore lets you filter all {loading ? '3,000+' : totalCount.toLocaleString()} works by medium, theme, format, source and stack — with synonym search, preview-ready defaults and URL-shareable filters.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a href="/explore/" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[12.5px] font-bold text-[#05070a] transition-colors hover:bg-[#d7ffe9]">
                  Open Explore <ArrowRight size={13} />
                </a>
                <a href="/collections/" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-[12.5px] font-semibold text-white/80 transition-colors hover:border-white/35 hover:text-white">
                  Browse collections
                </a>
              </div>
            </div>
          </div>

          {/* footer */}
          <footer className="mt-12 border-t border-white/[0.06] pt-6 text-[11px] leading-5 text-white/32">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href="/components/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">
                Component Library · 6,000+ copy-ready components
              </a>
              <a href="/explore/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">
                Explore all works
              </a>
              <a href="https://github.com/yysam123456-source/frontend-design-portal" target="_blank" rel="noopener noreferrer" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">
                GitHub repository ↗
              </a>
            </div>
            <p className="mt-3 max-w-4xl">
              Sources: Awesome GPT-6.3 Astra (CC0 1.0) · Aholo Global 3D AI Hackathon Top 50 · Web3D Club Daily Top 20 · The Golden Line (MIT) · Claude Fable 5.2 (MiaAI-Lab) · FXLab LIVE original demos.
            </p>
            <p className="mt-1 max-w-4xl">
              Preview thumbnails and animated captures are cached locally so the gallery loads reliably and quickly. Works, videos, prompts and all other media remain the property of their original authors; every card links back to the source. LIVE demos run directly inside the gallery.
            </p>
          </footer>
        </section>
      </main>

      {error && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-rose-400/30 bg-[#1b0b0d] px-4 py-3 text-[12px] text-rose-100 shadow-2xl">
          Failed to load gallery data: {error}{' '}
          <button type="button" onClick={retry} className="ml-2 font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {modal.detailWork && (
        <WorkDetail
          key={modal.detailWork.key}
          work={modal.detailWork}
          collection={data?.index.collections.find((c) => c.id === modal.detailWork?.collection)}
          accent={modal.detailWork.cat8Color ?? '#7cf7b0'}
          position={modal.detailIndex}
          total={works.filter((w) => w.kind === 'work').length}
          copied={modal.copiedKey === modal.detailWork.key}
          onCopy={modal.copyPrompt}
          onClose={modal.closeDetail}
          onPrev={() => modal.stepDetail(-1)}
          onNext={() => modal.stepDetail(1)}
          similar={modal.similar}
          favorite={favoriteKeys.includes(modal.detailWork.key)}
          onToggleFavorite={(w) => toggleFavorite(w.key)}
          onOpenWork={modal.openItem}
          onRunLive={modal.openItem}
        />
      )}

      {modal.liveEntry && <LivePlayer entry={modal.liveEntry} onClose={modal.closeLive} />}
    </div>
  )
}
