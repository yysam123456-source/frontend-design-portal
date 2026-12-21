import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowUp,
  Check,
  ChevronDown,
  Filter,
  RotateCcw,
  Search as SearchIcon,
  SlidersHorizontal,
  Sparkles,
  X as XIcon,
} from 'lucide-react'
import Navigation from '../Navigation'
import { SITE_ORIGIN, useDocumentMeta } from '../../hooks/useDocumentMeta'
import {
  hasPreviewImage,
  matchesTerms,
  MONO,
  PAGE_SIZE,
  queryTermGroups,
  type Work,
} from './data'
import { useGallery, usePersonalization, THEMATIC_COLLECTIONS } from './useGallery'
import { useWorkModal } from './useWorkModal'
import WorkCard from './WorkCard'
import WorkDetail from './WorkDetail'
import LivePlayer from './LivePlayer'

type TypeKey = 'all' | 'live' | 'work' | 'tools'
type SortKey = 'picks' | 'new' | 'rising' | 'likes' | 'az'

const SORT_OPTIONS: Array<{ id: SortKey; label: string }> = [
  { id: 'picks', label: "Editor's Picks" },
  { id: 'new', label: 'New' },
  { id: 'rising', label: 'Rising' },
  { id: 'likes', label: 'Most Liked' },
  { id: 'az', label: 'A–Z' },
]

const TYPE_OPTIONS: Array<{ id: TypeKey; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'work', label: 'Works' },
  { id: 'tools', label: 'Code & Prompts' },
]

const FORMS = ['Live', 'Demo', 'Code', 'Prompt', 'Recipe', 'Notes', 'Social', 'Video']
const TIME_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Any time' },
  { id: 'late', label: 'Latest drop · Dec 10–13' },
  { id: 'week', label: 'This week · Dec 7–13' },
  { id: 'curated', label: 'Collections only' },
]
const LENS_OPTIONS = [
  { id: 'all', label: 'Any view' },
  { id: 'explore', label: 'Explore' },
  { id: 'designer', label: 'Design' },
  { id: 'builder', label: 'Build' },
  { id: 'code', label: 'Code' },
]

function collectionLabelOf(work: Work): string {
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

function FilterGroup({
  title,
  children,
  defaultOpen = true,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-white/[0.06] py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45" style={{ fontFamily: MONO }}>
          {title}
        </span>
        <ChevronDown size={13} className={`text-white/30 transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && <div className="mt-2.5 space-y-1">{children}</div>}
    </div>
  )
}

function FilterOption({
  active,
  label,
  count,
  color,
  onClick,
}: {
  active: boolean
  label: string
  count?: number
  color?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/50 ${
        active ? 'bg-white/[0.09] font-semibold text-white' : 'text-white/58 hover:bg-white/[0.04] hover:text-white'
      }`}
    >
      <span className="flex min-w-0 items-center gap-2">
        {color ? (
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
        ) : (
          <span
            className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded border text-[8px] ${
              active ? 'border-[#7cf7b0] bg-[#7cf7b0] text-[#04120a]' : 'border-white/20'
            }`}
          >
            {active && <Check size={9} strokeWidth={4} />}
          </span>
        )}
        <span className="truncate">{label}</span>
      </span>
      {count != null && (
        <span className="shrink-0 text-[10px] tabular-nums text-white/32" style={{ fontFamily: MONO }}>
          {count.toLocaleString()}
        </span>
      )}
    </button>
  )
}

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    data,
    error,
    loading,
    retry,
    works,
    weeklyPicks,
    newRising,
    liveWorks,
    totalCount,
  } = useGallery()
  const {
    lens: savedLens,
    setLens: setSavedLens,
    favoriteKeys,
    toggleFavorite,
    recordRecent,
  } = usePersonalization(works, weeklyPicks)

  const [visible, setVisible] = useState(PAGE_SIZE)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [localQuery, setLocalQuery] = useState(searchParams.get('q') ?? '')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [canHover, setCanHover] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const copyRef = useRef<number | null>(null)

  const q = searchParams.get('q') ?? ''
  const typeRaw = searchParams.get('type') ?? 'all'
  const type: TypeKey = ['live', 'work', 'tools'].includes(typeRaw) ? (typeRaw as TypeKey) : 'all'
  const cat = searchParams.get('cat') ?? 'all'
  const theme = searchParams.get('theme') ?? 'all'
  const form = searchParams.get('form') ?? 'all'
  const stack = searchParams.get('stack') ?? 'all'
  const source = searchParams.get('source') ?? 'all'
  const time = searchParams.get('time') ?? 'all'
  const lensParam = searchParams.get('lens') ?? 'all'
  const previewMode = searchParams.get('preview') ?? 'ready'
  const savedOnly = searchParams.get('saved') === '1'
  const collectionId = searchParams.get('collection') ?? 'all'
  const sortRaw = searchParams.get('sort') ?? 'picks'
  const sort: SortKey = ['new', 'rising', 'likes', 'az'].includes(sortRaw) ? (sortRaw as SortKey) : 'picks'

  const patch = useCallback(
    (values: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams)
      for (const [k, v] of Object.entries(values)) {
        if (v == null || v === '' || v === 'all') next.delete(k)
        else next.set(k, v)
      }
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams]
  )

  useEffect(() => {
    setLocalQuery(q)
  }, [q])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    setCanHover(window.matchMedia('(hover: hover) and (pointer: fine)').matches)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(
    () => () => {
      if (copyRef.current !== null) window.clearTimeout(copyRef.current)
    },
    []
  )

  const animateLive = !reducedMotion

  useDocumentMeta({
    title: "Explore 3,000+ Works — Filter by Medium, Theme, Stack & Format · FXLab",
    description:
      'Search and filter 3,000+ AI, Web3D and creative-coding works by medium, theme, format, stack and source. Preview-ready by default, with synonym search and shareable filters.',
    canonical: `${SITE_ORIGIN}/explore/`,
  })

  /* counts for filter options */
  const counts = useMemo(() => {
    const catMap = new Map<string, number>()
    const themeMap = new Map<string, number>()
    const formMap = new Map<string, number>()
    const sourceMap = new Map<string, number>()
    const stackMap = new Map<string, number>()
    for (const w of works) {
      catMap.set(w.cat8 ?? '', (catMap.get(w.cat8 ?? '') ?? 0) + 1)
      for (const t of w.themes ?? []) themeMap.set(t, (themeMap.get(t) ?? 0) + 1)
      for (const f of w.forms) formMap.set(f, (formMap.get(f) ?? 0) + 1)
      const s = w.collection
      sourceMap.set(s, (sourceMap.get(s) ?? 0) + 1)
      for (const st of w.stackIds ?? []) stackMap.set(st, (stackMap.get(st) ?? 0) + 1)
    }
    return { catMap, themeMap, formMap, sourceMap, stackMap }
  }, [works])

  const stackOptions = useMemo(() => {
    const stacks = data?.astraMeta.stacks ?? []
    return stacks
      .map((s) => ({ id: s.id, label: s.label, count: counts.stackMap.get(s.id) ?? 0 }))
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 18)
  }, [data, counts])

  const sourceOptions = useMemo(() => {
    const meta = data?.index.collections ?? []
    const list = [
      { id: 'live', label: 'FXLab LIVE', color: '#ff6a3d', count: counts.sourceMap.get('live') ?? 0 },
      ...meta.map((c) => ({ id: c.id, label: c.short, color: c.accent, count: counts.sourceMap.get(c.id) ?? 0 })),
    ]
    return list
  }, [data, counts])

  const activeCollection = useMemo(() => {
    if (collectionId === 'all') return null
    return THEMATIC_COLLECTIONS.find((c) => c.id === collectionId) ?? null
  }, [collectionId])

  /* filter + sort */
  const filtered = useMemo<Work[]>(() => {
    if (works.length === 0) return []
    const groups = queryTermGroups(q)
    const out = works.filter((w) => {
      if (previewMode !== 'include' && !hasPreviewImage(w)) return false
      if (savedOnly && !favoriteKeys.includes(w.key)) return false
      if (type === 'live' && w.kind !== 'live') return false
      if (type === 'work' && w.kind !== 'work') return false
      if (
        type === 'tools' &&
        !(
          w.forms.some((f) => ['Code', 'Prompt', 'Recipe', 'Demo'].includes(f)) ||
          w.prompt ||
          w.recipe ||
          w.lenses?.includes('builder') ||
          w.lenses?.includes('code')
        )
      )
        return false
      if (source !== 'all' && w.collection !== source) return false
      if (cat !== 'all' && w.cat8 !== cat) return false
      if (theme !== 'all' && !(w.themes ?? []).includes(theme)) return false
      if (form !== 'all' && !w.forms.includes(form)) return false
      if (stack !== 'all') {
        const label = stackOptions.find((s) => s.id === stack)?.label ?? stack
        if (!(w.stackIds ?? []).includes(stack) && !w.stacks.includes(label)) return false
      }
      if (lensParam !== 'all' && !(w.lenses ?? []).includes(lensParam)) return false
      if (time === 'late' && (w.posted ?? '') < '2026-12-10') return false
      if (time === 'week' && (w.posted ?? '') < '2026-12-07') return false
      if (time === 'curated' && w.kind !== 'live' && w.collection === 'astra') return false
      if (activeCollection && !activeCollection.match(w)) return false
      if (!matchesTerms(w, groups)) return false
      return true
    })

    const risingSet = new Set(newRising.map((w) => w.key))
    const pickOrder = new Map(weeklyPicks.map((w, i) => [w.key, i]))

    if (sort === 'new') {
      out.sort((a, b) => {
        const da = a.posted ?? ''
        const db = b.posted ?? ''
        if (da && db) return db.localeCompare(da) || (b.likes ?? 0) - (a.likes ?? 0)
        if (da) return -1
        if (db) return 1
        return a.rank - b.rank
      })
    } else if (sort === 'rising') {
      out.sort((a, b) => {
        const ar = risingSet.has(a.key) ? 1 : 0
        const br = risingSet.has(b.key) ? 1 : 0
        if (ar !== br) return br - ar
        return (b.qualityScore ?? 0) - (a.qualityScore ?? 0) || (b.likes ?? 0) - (a.likes ?? 0)
      })
    } else if (sort === 'likes') {
      out.sort((a, b) => (b.likes ?? -1) - (a.likes ?? -1) || a.rank - b.rank)
    } else if (sort === 'az') {
      out.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }))
    } else {
      // Editor's Picks first (in weekly order), then quality score and preview quality.
      out.sort((a, b) => {
        const pa = pickOrder.get(a.key)
        const pb = pickOrder.get(b.key)
        if (pa != null && pb != null) return pa - pb
        if (pa != null) return -1
        if (pb != null) return 1
        if (a.animated !== b.animated) return a.animated ? -1 : 1
        return (b.qualityScore ?? 0) - (a.qualityScore ?? 0) || a.rank - b.rank
      })
    }
    return out
  }, [
    works,
    q,
    previewMode,
    savedOnly,
    favoriteKeys,
    type,
    source,
    cat,
    theme,
    form,
    stack,
    stackOptions,
    lensParam,
    time,
    activeCollection,
    sort,
    newRising,
    weeklyPicks,
  ])

  useEffect(() => {
    setVisible(PAGE_SIZE)
  }, [q, previewMode, savedOnly, type, source, cat, theme, form, stack, lensParam, time, collectionId, sort])

  const visibleWorks = filtered.slice(0, visible)
  const hasMore = visible < filtered.length

  const modal = useWorkModal({
    works,
    list: filtered,
    recordRecent,
    onFavoriteToggle: (key) => toggleFavorite(key),
  })

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; remove: () => void }> = []
    if (q.trim()) chips.push({ key: 'q', label: `“${q.trim()}”`, remove: () => patch({ q: null }) })
    if (type !== 'all') chips.push({ key: 'type', label: TYPE_OPTIONS.find((t) => t.id === type)?.label ?? type, remove: () => patch({ type: null }) })
    if (source !== 'all') chips.push({ key: 'source', label: sourceOptions.find((s) => s.id === source)?.label ?? source, remove: () => patch({ source: null }) })
    if (cat !== 'all') chips.push({ key: 'cat', label: data?.categoryMap.get(cat)?.label ?? cat, remove: () => patch({ cat: null }) })
    if (theme !== 'all') chips.push({ key: 'theme', label: `Theme: ${theme}`, remove: () => patch({ theme: null }) })
    if (form !== 'all') chips.push({ key: 'form', label: `Format: ${form}`, remove: () => patch({ form: null }) })
    if (stack !== 'all') chips.push({ key: 'stack', label: `Stack: ${stackOptions.find((s) => s.id === stack)?.label ?? stack}`, remove: () => patch({ stack: null }) })
    if (lensParam !== 'all') chips.push({ key: 'lens', label: `View: ${LENS_OPTIONS.find((l) => l.id === lensParam)?.label ?? lensParam}`, remove: () => patch({ lens: null }) })
    if (time !== 'all') chips.push({ key: 'time', label: TIME_OPTIONS.find((t) => t.id === time)?.label ?? time, remove: () => patch({ time: null }) })
    if (previewMode !== 'ready') chips.push({ key: 'preview', label: 'Including no-preview works', remove: () => patch({ preview: null }) })
    if (savedOnly) chips.push({ key: 'saved', label: 'Saved only', remove: () => patch({ saved: null }) })
    if (activeCollection) chips.push({ key: 'collection', label: activeCollection.title, remove: () => patch({ collection: null }) })
    return chips
  }, [q, type, source, cat, theme, form, stack, lensParam, time, previewMode, savedOnly, activeCollection, data, sourceOptions, stackOptions, patch])

  const activeFilterCount = activeChips.length
  const hasActiveFilters = activeFilterCount > 0 || sort !== 'picks'

  const resetFilters = useCallback(() => {
    const next = new URLSearchParams()
    if (sort !== 'picks') next.set('sort', sort)
    setSearchParams(next, { replace: true })
  }, [setSearchParams, sort])

  const focusSearch = useCallback(() => {
    searchRef.current?.focus({ preventScroll: true })
    searchRef.current?.select()
    const rect = searchRef.current?.getBoundingClientRect()
    if (rect && rect.top < 56) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (modal.detailWork || modal.liveEntry || drawerOpen) return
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
  }, [modal.detailWork, modal.liveEntry, drawerOpen, focusSearch])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previous
    }
  }, [drawerOpen])

  /* shared filter sidebar content */
  const filterPanel = (
    <div>
      <FilterGroup title="Medium">
        <FilterOption active={cat === 'all'} label="All media" count={totalCount} onClick={() => patch({ cat: null })} />
        {(data?.taxonomy.categories ?? []).map((c) => (
          <FilterOption
            key={c.id}
            active={cat === c.id}
            label={c.label}
            count={counts.catMap.get(c.id) ?? 0}
            color={c.color}
            onClick={() => patch({ cat: cat === c.id ? null : c.id })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="Theme">
        <FilterOption active={theme === 'all'} label="Any theme" onClick={() => patch({ theme: null })} />
        {(data?.taxonomy.themes ?? []).map((t) => (
          <FilterOption
            key={t}
            active={theme === t}
            label={t}
            count={counts.themeMap.get(t) ?? 0}
            onClick={() => patch({ theme: theme === t ? null : t })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="Format">
        <FilterOption active={form === 'all'} label="Any format" onClick={() => patch({ form: null })} />
        {FORMS.map((f) => (
          <FilterOption
            key={f}
            active={form === f}
            label={f}
            count={counts.formMap.get(f) ?? 0}
            onClick={() => patch({ form: form === f ? null : f })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="Source">
        <FilterOption active={source === 'all'} label="All sources" onClick={() => patch({ source: null })} />
        {sourceOptions.map((s) => (
          <FilterOption
            key={s.id}
            active={source === s.id}
            label={s.label}
            count={s.count}
            color={s.color}
            onClick={() => patch({ source: source === s.id ? null : s.id })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="Stack" defaultOpen={false}>
        <FilterOption active={stack === 'all'} label="Any stack" onClick={() => patch({ stack: null })} />
        {stackOptions.map((s) => (
          <FilterOption
            key={s.id}
            active={stack === s.id}
            label={s.label}
            count={s.count}
            onClick={() => patch({ stack: stack === s.id ? null : s.id })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="When">
        {TIME_OPTIONS.map((t) => (
          <FilterOption
            key={t.id}
            active={time === t.id}
            label={t.label}
            onClick={() => patch({ time: t.id === 'all' ? null : t.id })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="View lens" defaultOpen={false}>
        {LENS_OPTIONS.map((l) => (
          <FilterOption
            key={l.id}
            active={lensParam === l.id}
            label={l.label}
            onClick={() => patch({ lens: l.id === 'all' ? null : l.id })}
          />
        ))}
      </FilterGroup>
      <FilterGroup title="Preview & library">
        <FilterOption
          active={previewMode === 'ready'}
          label="Preview-ready only"
          count={works.filter((w) => hasPreviewImage(w)).length}
          onClick={() => patch({ preview: previewMode === 'ready' ? 'include' : null })}
        />
        <FilterOption
          active={savedOnly}
          label="Saved only"
          count={favoriteKeys.length}
          onClick={() => patch({ saved: savedOnly ? null : '1' })}
        />
        {savedLens !== 'explore' && (
          <button
            type="button"
            onClick={() => {
              patch({ lens: savedLens })
              setSavedLens('explore')
            }}
            className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[11px] text-white/55 hover:border-white/25 hover:text-white"
          >
            Use my home lens · {savedLens}
          </button>
        )}
      </FilterGroup>
      {THEMATIC_COLLECTIONS.length > 0 && (
        <FilterGroup title="Collections" defaultOpen={false}>
          <FilterOption active={collectionId === 'all'} label="All collections" onClick={() => patch({ collection: null })} />
          {THEMATIC_COLLECTIONS.map((c) => (
            <FilterOption
              key={c.id}
              active={collectionId === c.id}
              label={c.title}
              color={c.color}
              onClick={() => patch({ collection: collectionId === c.id ? null : c.id })}
            />
          ))}
        </FilterGroup>
      )}
    </div>
  )

  return (
    <div
      className="min-h-screen overflow-x-clip bg-[#05070a] text-white"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      <Navigation active="explore" />

      <main className="pt-14">
        {/* header */}
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(900px 360px at 10% -30%, rgba(124,247,176,0.13), transparent 70%), radial-gradient(700px 320px at 90% -20%, rgba(56,189,248,0.10), transparent 72%)',
            }}
          />
          <div className="relative mx-auto w-full max-w-[1640px] px-4 pb-7 pt-8 sm:px-6 sm:pb-8 sm:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#7cf7b0]" style={{ fontFamily: MONO }}>
                  <span className="h-px w-6 bg-[#7cf7b0]/70" /> Full catalogue
                </div>
                <h1 className="mt-2 font-display text-[32px] font-bold leading-none tracking-[-0.03em] text-white sm:text-[44px]">
                  Explore
                </h1>
                <p className="mt-2 max-w-2xl text-[12.5px] leading-5 text-white/50 sm:text-[13.5px]">
                  Search and filter all {loading ? '3,000+' : totalCount.toLocaleString()} works across medium, theme, format, stack and source.
                  Preview-ready works are shown by default; every URL is shareable.
                </p>
              </div>
              <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-white/40">
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO }}>Preview-ready</dt>
                  <dd className="mt-0.5 font-display text-[18px] font-semibold text-white">{loading ? '—' : works.filter((w) => hasPreviewImage(w)).length.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO }}>Live demos</dt>
                  <dd className="mt-0.5 font-display text-[18px] font-semibold text-[#ff9c72]">{liveWorks.length}</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO }}>Saved</dt>
                  <dd className="mt-0.5 font-display text-[18px] font-semibold text-amber-200">{favoriteKeys.length}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* sticky toolbar */}
        <div className="sticky top-14 z-40 border-b border-white/[0.07] bg-[#05070a]/92 backdrop-blur-xl">
          <div className="mx-auto w-full max-w-[1640px] px-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 py-2.5 lg:flex-nowrap">
              <form
                className="relative min-w-0 flex-1 basis-full sm:basis-auto"
                onSubmit={(event) => {
                  event.preventDefault()
                  const term = localQuery.trim()
                  if (term) {
                    // A new query searches the whole catalogue; narrow filters can be re-applied afterwards.
                    patch({ q: term, cat: null, theme: null, form: null, stack: null, source: null, time: null, collection: null })
                  } else {
                    patch({ q: null })
                  }
                }}
              >
                <SearchIcon size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  ref={searchRef}
                  type="search"
                  value={localQuery}
                  onChange={(event) => {
                    setLocalQuery(event.target.value)
                    if (event.target.value === '') patch({ q: null })
                  }}
                  placeholder="Search title, author, tools, stack, prompt… (try “3D”, “agent”, “game”)"
                  aria-label="Search all works"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-20 text-[13px] text-white placeholder:text-white/30 transition-colors focus:border-[#7cf7b0]/50 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-[#7cf7b0]/15 [&::-webkit-search-cancel-button]:hidden"
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                  {localQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLocalQuery('')
                        patch({ q: null })
                      }}
                      aria-label="Clear search"
                      className="grid h-6 w-6 place-items-center rounded-full text-white/40 hover:bg-white/10 hover:text-white"
                    >
                      <XIcon size={13} />
                    </button>
                  ) : (
                    <kbd className="hidden rounded border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9.5px] text-white/40 sm:inline" style={{ fontFamily: MONO }}>
                      Ctrl K
                    </kbd>
                  )}
                  <button
                    type="submit"
                    className="hidden h-7 items-center rounded-lg bg-white/10 px-2.5 text-[11px] font-semibold text-white/75 hover:bg-white/20 hover:text-white sm:inline-flex"
                  >
                    Search
                  </button>
                </div>
              </form>

              <div className="hidden items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] p-1 xl:flex" role="group" aria-label="Sort results">
                {SORT_OPTIONS.map((opt) => {
                  const active = sort === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => patch({ sort: opt.id === 'picks' ? null : opt.id })}
                      aria-pressed={active}
                      className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
                        active ? 'bg-white text-[#05070a]' : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-[12px] font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white lg:hidden"
              >
                <SlidersHorizontal size={14} />
                Filters
                {activeFilterCount > 0 && (
                  <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[#7cf7b0] px-1 text-[9.5px] font-bold text-[#04120a]">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* type + sort (mobile/tablet) */}
            <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.05] py-2.5 xl:hidden">
              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Content type">
                {TYPE_OPTIONS.map((t) => {
                  const active = type === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => patch({ type: t.id === 'all' ? null : t.id })}
                      aria-pressed={active}
                      className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                        active ? (t.id === 'live' ? 'bg-[#ff6a3d] text-[#190803]' : 'bg-white text-[#05070a]') : 'text-white/55 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
              <select
                aria-label="Sort results"
                value={sort}
                onChange={(event) => patch({ sort: event.target.value === 'picks' ? null : event.target.value })}
                className="h-9 rounded-xl border border-white/10 bg-[#0b1016] px-2.5 text-[11.5px] text-white/75 focus:border-[#7cf7b0]/50 focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* type tabs desktop */}
            <div className="hidden items-center gap-3 border-t border-white/[0.05] py-2.5 xl:flex">
              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Content type">
                {TYPE_OPTIONS.map((t) => {
                  const active = type === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => patch({ type: t.id === 'all' ? null : t.id })}
                      aria-pressed={active}
                      className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
                        active ? (t.id === 'live' ? 'bg-[#ff6a3d] text-[#190803]' : 'bg-white text-[#05070a]') : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
              <span className="text-[10.5px] text-white/30">
                {loading ? 'Loading…' : `${filtered.length.toLocaleString()} matching works`}
              </span>
            </div>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.05] py-2">
                <span className="text-[10px] uppercase tracking-[0.16em] text-white/30" style={{ fontFamily: MONO }}>
                  Active
                </span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.remove}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/80 transition-colors hover:border-white/35 hover:text-white"
                  >
                    {chip.label}
                    <XIcon size={10} className="text-white/45" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-1 inline-flex items-center gap-1 text-[11px] font-medium text-white/45 transition-colors hover:text-white"
                >
                  <RotateCcw size={10} /> Clear all
                </button>
              </div>
            )}
          </div>
        </div>

        {/* content */}
        <div className="mx-auto flex w-full max-w-[1640px] gap-6 px-4 py-6 sm:px-6">
          {/* sidebar */}
          <aside className="hidden w-[232px] shrink-0 lg:block">
            <div className="sticky top-[132px] max-h-[calc(100vh-150px)] overflow-y-auto rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
              <div className="flex items-center justify-between pb-2">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white/85">
                  <Filter size={13} /> Filters
                  {activeFilterCount > 0 && (
                    <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[#7cf7b0] px-1 text-[9.5px] font-bold text-[#04120a]">
                      {activeFilterCount}
                    </span>
                  )}
                </span>
                {hasActiveFilters && (
                  <button type="button" onClick={resetFilters} className="text-[10.5px] text-white/40 hover:text-white">
                    Reset
                  </button>
                )}
              </div>
              {filterPanel}
            </div>
          </aside>

          {/* results */}
          <section id="explore-results" className="min-w-0 flex-1 scroll-mt-[170px]" aria-label="Explore results">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-white/42">
              <span>
                {loading ? (
                  'Loading the catalogue…'
                ) : error ? (
                  'Failed to load gallery data'
                ) : (
                  <>
                    <span className="font-semibold text-white/85">{filtered.length.toLocaleString()}</span> results
                    {activeCollection ? ` · ${activeCollection.title}` : ''}
                    {q.trim() && <span className="text-white/35"> for “{q.trim()}”</span>}
                    {previewMode === 'ready' && <span className="text-white/30"> · preview-ready</span>}
                  </>
                )}
              </span>
              <span className="hidden sm:inline">
                Showing {Math.min(visible, filtered.length).toLocaleString()} · {PAGE_SIZE} per page
              </span>
            </div>

            {error ? (
              <div className="grid place-items-center rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] px-6 py-16 text-center">
                <div className="text-[13px] font-medium text-rose-200/90">Failed to load gallery data</div>
                <div className="mt-1.5 max-w-md text-[11.5px] leading-5 text-white/40">{error}</div>
                <button type="button" onClick={retry} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 hover:bg-white/10">
                  <RotateCcw size={12} /> Try again
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                    <div className="aspect-[16/10] w-full animate-pulse bg-gradient-to-br from-white/[0.08] to-white/[0.02]" />
                    <div className="space-y-2 p-4">
                      <div className="h-2 w-24 animate-pulse rounded bg-white/[0.07]" />
                      <div className="h-3.5 w-4/5 animate-pulse rounded bg-white/[0.09]" />
                      <div className="h-2.5 w-2/3 animate-pulse rounded bg-white/[0.05]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="grid place-items-center rounded-3xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-20 text-center">
                <Sparkles size={22} className="text-white/25" />
                <div className="mt-3 text-[14px] font-medium text-white/75">No matching works</div>
                <div className="mt-1 max-w-md text-[12px] leading-5 text-white/38">
                  Try a broader keyword, clear a filter, or include works without a local preview.
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {['ASCII', 'Three.js', 'Game', 'Agent', 'Prompt', 'Glass'].map((word) => {
                    const next = new URLSearchParams()
                    next.set('q', word)
                    return (
                      <a
                        key={word}
                        href={`/explore/?${next.toString()}`}
                        className="rounded-full border border-white/12 bg-white/[0.03] px-3 py-1 text-[11px] text-white/60 transition-colors hover:border-white/30 hover:text-white"
                      >
                        {word}
                      </a>
                    )
                  })}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/10"
                  >
                    <Filter size={12} /> Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {visibleWorks.map((work, i) => (
                    <WorkCard
                      key={work.key}
                      work={work}
                      accent="#7cf7b0"
                      collectionShort={collectionLabelOf(work)}
                      canHover={canHover}
                      animateLive={animateLive}
                      onOpen={modal.openItem}
                      eager={i < 4}
                      lens={lensParam !== 'all' ? lensParam : savedLens}
                      favorited={favoriteKeys.includes(work.key)}
                      onToggleFavorite={(w) => toggleFavorite(w.key)}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-10 flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVisible((count) => Math.min(count + PAGE_SIZE, filtered.length))}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 text-[12px] font-semibold text-white/75 transition-colors hover:border-white/35 hover:bg-white/[0.08] hover:text-white"
                    >
                      Load more · {Math.min(visible + PAGE_SIZE, filtered.length).toLocaleString()} / {filtered.length.toLocaleString()}
                    </button>
                    <span className="text-[10.5px] text-white/25">
                      {PAGE_SIZE} per page · filters stay in the URL so you can share this view
                    </span>
                  </div>
                )}
              </>
            )}

            <footer className="mt-14 border-t border-white/[0.06] pt-5 text-[11px] leading-5 text-white/32">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a href="/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">← Home</a>
                <a href="/collections/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">Collections</a>
                <a href="/components/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">Component Library</a>
              </div>
              <p className="mt-3 max-w-4xl">
                Preview screenshots and animated captures are cached locally. Works, videos and prompts remain the property of their original authors.
              </p>
            </footer>
          </section>
        </div>
      </main>

      {/* mobile filter drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[150] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters and sort">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl border-t border-white/10 bg-[#080b10] shadow-[0_-20px_80px_rgba(0,0,0,0.7)]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-4 py-3.5">
              <span className="text-[14px] font-semibold text-white/92">Filters &amp; sort</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters"
                className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <XIcon size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
              <div className="border-b border-white/[0.06] py-3">
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45" style={{ fontFamily: MONO }}>Sort</div>
                <div className="flex flex-wrap gap-1.5">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => patch({ sort: opt.id === 'picks' ? null : opt.id })}
                      className={`rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${
                        sort === opt.id ? 'border-transparent bg-white text-[#05070a]' : 'border-white/12 bg-white/[0.03] text-white/65'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="border-b border-white/[0.06] py-3">
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45" style={{ fontFamily: MONO }}>Type</div>
                <div className="flex flex-wrap gap-1.5">
                  {TYPE_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => patch({ type: t.id === 'all' ? null : t.id })}
                      className={`rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${
                        type === t.id
                          ? t.id === 'live'
                            ? 'border-transparent bg-[#ff6a3d] text-[#190803]'
                            : 'border-transparent bg-white text-[#05070a]'
                          : 'border-white/12 bg-white/[0.03] text-white/65'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="[&_button]:py-2">{filterPanel}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2 border-t border-white/[0.07] px-4 py-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
              <button
                type="button"
                onClick={resetFilters}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] text-[12.5px] font-medium text-white/70"
              >
                <RotateCcw size={13} /> Clear all
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-11 flex-[1.4] items-center justify-center rounded-xl bg-[#7cf7b0] text-[12.5px] font-bold text-[#04120a]"
              >
                View {filtered.length.toLocaleString()} results
              </button>
            </div>
          </div>
        </div>
      )}

      {showTop && !modal.detailWork && !modal.liveEntry && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-5 right-4 z-30 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/75 text-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:border-white/35 hover:text-white sm:right-6"
        >
          <ArrowUp size={16} />
        </button>
      )}

      {modal.detailWork && (
        <WorkDetail
          key={modal.detailWork.key}
          work={modal.detailWork}
          collection={data?.index.collections.find((c) => c.id === modal.detailWork?.collection)}
          accent={modal.detailWork.cat8Color ?? '#7cf7b0'}
          position={modal.detailIndex}
          total={filtered.length}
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
