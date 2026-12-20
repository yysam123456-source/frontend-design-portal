import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUp,
  Check,
  Filter,
  Play,
  RotateCcw,
  Search as SearchIcon,
  SlidersHorizontal,
  Sparkles,
  X as XIcon,
} from 'lucide-react'
import Navigation from '../Navigation'
import { SITE_ORIGIN, useDocumentMeta } from '../../hooks/useDocumentMeta'
import {
  FALLBACK_CATEGORIES,
  LIVE_ACCENT,
  loadGalleryData,
  MONO,
  normalizeText,
  PAGE_SIZE,
  withAlpha,
  type AstraCategory,
  type AstraMeta,
  type CollectionMeta,
  type GalleryData,
  type Work,
} from './data'
import {
  buildLiveWork,
  isLiveShowcaseId,
  LIVE_MAP,
  LIVE_SHOWCASES,
} from './LiveShowcases'
import WorkCard from './WorkCard'
import WorkDetail from './WorkDetail'
import LivePlayer from './LivePlayer'
import FeaturedCarousel from './FeaturedCarousel'

/* ═══════════════════════════════════════════════════════════════
   GALLERY PAGE — the home page is the gallery.
   3,043 outbound works + 28 in-site interactive demos, unified by one
   visual-first browsing experience: real previews, strong discovery rails,
   explicit carousel controls and URL-backed search / filters / detail deep links.
   ═══════════════════════════════════════════════════════════════ */

type TypeKey = 'all' | 'live' | 'work'
type SortKey = 'curated' | 'hot' | 'new' | 'likes'

const SORT_OPTIONS: Array<{ id: SortKey; label: string; title: string }> = [
  { id: 'curated', label: 'Featured', title: "Editor's Picks first, then each collection's curated order" },
  { id: 'hot', label: 'Hot', title: 'By ranking within each collection' },
  { id: 'new', label: 'Newest', title: 'By publish date (dated works first)' },
  { id: 'likes', label: 'Likes', title: 'By public like count' },
]

const FORM_KEYS = ['Live', 'Demo', 'Code', 'Prompt', 'Recipe', 'Notes', 'Social', 'Video']

/** Editor's Picks carousel keys — mixed LIVE demos and curated works with real previews */
const FEATURED_KEYS: string[] = [
  'live:starfall',
  'golden-line',
  'live:phoenix',
  'fable-001',
  'live:nebula',
  'aholo-16',
  'live:mecha',
  'fable-012',
  'live:sylva-bloom',
  'web3d-10',
  'live:ascii-3d',
  'web3d-01',
]

const FEATURED_INDEX = new Map(FEATURED_KEYS.map((key, i) => [key, i]))
const CURATED_COLLECTION_ORDER: Record<string, number> = {
  'golden-line': 1,
  aholo: 2,
  web3d: 3,
  fable: 4,
}

function curatedScore(work: Work): number {
  const featured = FEATURED_INDEX.get(work.key)
  if (featured != null) return featured
  if (work.kind === 'live') return 100 + work.rank
  if (work.collection !== 'astra') {
    const colOrder = CURATED_COLLECTION_ORDER[work.collection] ?? 9
    return 200 + colOrder * 100 + (work.editorPick ? 0 : 50) + work.rank
  }
  return 1000 + work.rank
}

function kindTie(work: Work): number {
  return work.kind === 'live' ? 0 : 1
}

const HERO_LIVE_IDS = ['starfall', 'nebula', 'mecha'] as const
const TRENDING_TERMS = ['ASCII', 'Three.js', 'Agent', 'Game', 'Glass', 'Prompt'] as const

/* ───────────────────────────────────────────── small controls */

function Divider() {
  return <span aria-hidden="true" className="h-4 w-px shrink-0 bg-white/10" />
}

function RowLabel({ children }: { children: ReactNode }) {
  return (
    <span
      className="shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/35"
      style={{ fontFamily: MONO }}
    >
      {children}
    </span>
  )
}

function FilterChip({
  active,
  onClick,
  color,
  title,
  children,
}: {
  active: boolean
  onClick: () => void
  color?: string
  title?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
        active
          ? 'border-transparent text-[#05070a]'
          : 'border-white/[0.09] bg-white/[0.03] text-white/60 hover:border-white/25 hover:bg-white/[0.06] hover:text-white'
      }`}
      style={active ? { background: color ?? '#7cf7b0' } : undefined}
    >
      {color && !active && (
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      )}
      {children}
    </button>
  )
}

function Count({ n }: { n: number }) {
  return (
    <span className="text-[10px] tabular-nums opacity-55" style={{ fontFamily: MONO }}>
      {n.toLocaleString()}
    </span>
  )
}

function TypeTabs({
  value,
  counts,
  onChange,
}: {
  value: TypeKey
  counts: { live: number; work: number }
  onChange: (value: TypeKey) => void
}) {
  const options: Array<{ id: TypeKey; label: string; count?: number; dot?: string }> = [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live demos', count: counts.live, dot: LIVE_ACCENT },
    { id: 'work', label: 'Works', count: counts.work },
  ]
  return (
    <div
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1"
      role="group"
      aria-label="Content type"
    >
      {options.map((opt) => {
        const active = value === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
              active
                ? opt.id === 'live'
                  ? 'bg-[#ff6a3d] text-[#190803]'
                  : 'bg-white text-[#05070a]'
                : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            {opt.dot && (
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: active ? '#190803' : opt.dot }}
              />
            )}
            {opt.label}
            {opt.count != null && (
              <span className={`text-[9.5px] tabular-nums ${active ? 'opacity-60' : 'opacity-45'}`}>
                {opt.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function SortTabs({
  value,
  onChange,
}: {
  value: SortKey
  onChange: (value: SortKey) => void
}) {
  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] p-1"
      role="group"
      aria-label="Sort results"
    >
      {SORT_OPTIONS.map((opt) => {
        const active = value === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            title={opt.title}
            className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
              active ? 'bg-white text-[#05070a]' : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

function CategoryChips({
  categories,
  counts,
  value,
  total,
  onChange,
}: {
  categories: AstraCategory[]
  counts: Map<string, number>
  value: string
  total: number
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <FilterChip active={value === 'all'} onClick={() => onChange('all')} color="#7cf7b0">
        All themes <Count n={total} />
      </FilterChip>
      {categories.map((cat) => {
        const n = counts.get(cat.id) ?? 0
        if (n === 0) return null
        const active = value === cat.id
        return (
          <FilterChip
            key={cat.id}
            active={active}
            onClick={() => onChange(cat.id)}
            color={cat.color}
            title={cat.label === cat.labelEn ? cat.label : `${cat.label} · ${cat.labelEn}`}
          >
            {cat.label} <Count n={n} />
          </FilterChip>
        )
      })}
    </div>
  )
}

function CollectionChips({
  collections,
  liveCount,
  value,
  onChange,
}: {
  collections: CollectionMeta[]
  liveCount: number
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        All sources
      </FilterChip>
      <FilterChip active={value === 'live'} onClick={() => onChange('live')} color="#2a120b">
        FXLab LIVE <Count n={liveCount} />
      </FilterChip>
      {collections.map((c) => (
        <FilterChip key={c.id} active={value === c.id} onClick={() => onChange(c.id)} color={c.accent}>
          {c.short} <Count n={c.count} />
        </FilterChip>
      ))}
    </div>
  )
}

function FormChips({
  options,
  value,
  onChange,
}: {
  options: Array<{ id: string; count: number }>
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        Any
      </FilterChip>
      {options.map((opt) => (
        <FilterChip key={opt.id} active={value === opt.id} onClick={() => onChange(opt.id)}>
          {opt.id} <Count n={opt.count} />
        </FilterChip>
      ))}
    </div>
  )
}

function StackChips({
  options,
  value,
  onChange,
}: {
  options: Array<{ id: string; label: string; count: number }>
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        Any
      </FilterChip>
      {options.map((opt) => (
        <FilterChip key={opt.id} active={value === opt.id} onClick={() => onChange(opt.id)} color="#7cf7b0">
          {opt.label} <Count n={opt.count} />
        </FilterChip>
      ))}
    </div>
  )
}

/* ───────────────────────────────────────────── page */

export default function GalleryPage({ initialLive }: { initialLive?: string }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [data, setData] = useState<GalleryData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  const searchRef = useRef<HTMLInputElement>(null)
  const heroSearchRef = useRef<HTMLInputElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  /* ── URL-backed filter state ── */
  const q = searchParams.get('q') ?? ''
  const typeRaw = searchParams.get('type') ?? 'all'
  const type: TypeKey = typeRaw === 'live' || typeRaw === 'work' ? typeRaw : 'all'
  const cat = searchParams.get('cat') ?? 'all'
  const stack = searchParams.get('stack') ?? 'all'
  const form = searchParams.get('form') ?? 'all'
  const col = searchParams.get('col') ?? 'all'
  const sortRaw = searchParams.get('sort') ?? 'curated'
  const sort: SortKey =
    sortRaw === 'hot' || sortRaw === 'new' || sortRaw === 'likes' ? sortRaw : 'curated'
  const workKey = searchParams.get('work')
  const legacyShowcase = searchParams.get('showcase')

  const liveId = useMemo(() => {
    const fromLive = searchParams.get('live')
    if (isLiveShowcaseId(fromLive)) return fromLive
    if (isLiveShowcaseId(legacyShowcase)) return legacyShowcase
    if (workKey?.startsWith('live:') && isLiveShowcaseId(workKey.slice(5))) return workKey.slice(5)
    if (initialLive && isLiveShowcaseId(initialLive)) return initialLive
    return null
  }, [searchParams, legacyShowcase, workKey, initialLive])

  /* legacy /showcases/ URLs fold into the gallery root */
  useEffect(() => {
    if (location.pathname === '/showcases' || location.pathname === '/showcases/') {
      const next = new URLSearchParams(searchParams)
      const sc = next.get('showcase')
      next.delete('showcase')
      if (isLiveShowcaseId(sc)) next.set('live', sc)
      const search = next.toString()
      navigate({ pathname: '/', search: search ? `?${search}` : '' }, { replace: true })
    }
  }, [location.pathname, searchParams, navigate])

  const patchParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams)
      for (const [key, value] of Object.entries(patch)) {
        if (value == null || value === '' || value === 'all') next.delete(key)
        else next.set(key, value)
      }
      if ('live' in patch || 'work' in patch) next.delete('showcase')
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams]
  )

  /* ── load all sources once ── */
  useEffect(() => {
    let alive = true
    setError(null)
    ;(async () => {
      try {
        const result = await loadGalleryData()
        if (alive) setData(result)
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : String(err))
      }
    })()
    return () => {
      alive = false
    }
  }, [reloadTick])

  const loading = !data && !error

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const works = useMemo<Work[]>(() => {
    if (!data) return []
    const stackLabels = new Map(data.astraMeta.stacks.map((s) => [s.id, s.label]))
    const live = LIVE_SHOWCASES.map((entry, i) => buildLiveWork(entry, i, stackLabels))
    return [...live, ...data.curated, ...data.astraWorks]
  }, [data])

  const index = data?.index ?? null
  const astraMeta: AstraMeta | null = data?.astraMeta ?? null
  const categories = astraMeta?.categories ?? FALLBACK_CATEGORIES

  const liveCount = LIVE_SHOWCASES.length
  const workCount = Math.max(0, works.length - liveCount)
  const totalCount = works.length
  const animateLive = !reducedMotion

  /* ── option counts ── */
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const work of works) {
      if (work.category) map.set(work.category, (map.get(work.category) ?? 0) + 1)
    }
    return map
  }, [works])

  const formOptions = useMemo(() => {
    const map = new Map<string, number>()
    for (const work of works) {
      for (const f of work.forms) map.set(f, (map.get(f) ?? 0) + 1)
    }
    return FORM_KEYS.filter((k) => map.has(k)).map((id) => ({ id, count: map.get(id) ?? 0 }))
  }, [works])

  const stackOptions = useMemo(() => {
    const liveCounts = new Map<string, number>()
    for (const work of works) {
      if (work.kind !== 'live') continue
      for (const id of work.stackIds ?? []) liveCounts.set(id, (liveCounts.get(id) ?? 0) + 1)
    }
    const base = (astraMeta?.stacks ?? []).map((s) => ({
      id: s.id,
      label: s.label,
      count: s.count + (liveCounts.get(s.id) ?? 0),
    }))
    if (base.length > 0) return base
    return Array.from(liveCounts.entries()).map(([id, count]) => ({ id, label: id, count }))
  }, [astraMeta, works])

  /* ── filter + sort ── */
  const filtered = useMemo<Work[]>(() => {
    if (works.length === 0) return []
    const terms = q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map(normalizeText)
      .filter(Boolean)
    const out = works.filter((item) => {
      if (type === 'live' && item.kind !== 'live') return false
      if (type === 'work' && item.kind !== 'work') return false
      if (col !== 'all') {
        if (col === 'live') {
          if (item.kind !== 'live') return false
        } else if (item.kind !== 'work' || item.collection !== col) {
          return false
        }
      }
      if (cat !== 'all' && item.category !== cat) return false
      if (stack !== 'all' && !(item.stackIds ?? []).includes(stack)) return false
      if (form !== 'all' && !item.forms.includes(form)) return false
      if (terms.length > 0 && !terms.every((term) => item.searchBlob.includes(term))) return false
      return true
    })

    if (sort === 'hot') {
      out.sort((a, b) => a.rank - b.rank || kindTie(a) - kindTie(b))
    } else if (sort === 'new') {
      out.sort((a, b) => {
        const da = a.posted ?? ''
        const db = b.posted ?? ''
        if (da && db) return db.localeCompare(da) || a.rank - b.rank
        if (da) return -1
        if (db) return 1
        return curatedScore(a) - curatedScore(b)
      })
    } else if (sort === 'likes') {
      out.sort((a, b) => (b.likes ?? -1) - (a.likes ?? -1) || a.rank - b.rank)
    } else {
      out.sort((a, b) => curatedScore(a) - curatedScore(b))
    }
    return out
  }, [works, q, type, col, cat, stack, form, sort])

  const workList = useMemo(() => filtered.filter((w) => w.kind === 'work'), [filtered])
  const visibleWorks = filtered.slice(0, visibleCount)
  const hasMore = visibleCount < filtered.length

  const detailWork = useMemo(() => {
    if (!workKey || !data) return null
    return data.curated.concat(data.astraWorks).find((w) => w.key === workKey) ?? null
  }, [workKey, data])

  const liveEntry = liveId ? LIVE_MAP[liveId] : null

  /* ── misc derived ── */
  const collectionOptions = useMemo<CollectionMeta[]>(() => index?.collections ?? [], [index])

  const collectionMap = useMemo(() => {
    const map = new Map<string, CollectionMeta>()
    for (const c of collectionOptions) map.set(c.id, c)
    return map
  }, [collectionOptions])

  const colMeta = collectionMap.get(col)
  const accent = col === 'live' ? LIVE_ACCENT : colMeta?.accent ?? '#7cf7b0'

  const byKey = useMemo(() => new Map(works.map((w) => [w.key, w])), [works])

  const featured = useMemo(() => {
    if (works.length === 0) return []
    return FEATURED_KEYS.map((key) => byKey.get(key)).filter((w): w is Work => Boolean(w))
  }, [works, byKey])

  const heroLive = useMemo(() => {
    if (works.length === 0) return []
    return HERO_LIVE_IDS.map((id) => byKey.get(`live:${id}`)).filter((w): w is Work => Boolean(w))
  }, [works, byKey])

  const collectionCovers = useMemo(() => {
    const map = new Map<string, Work[]>()
    const withCover = works.filter((w) => w.cover)
    const liveWithPreview = works.filter((w) => w.kind === 'live' && w.preview)
    map.set('live', liveWithPreview.slice(0, 3))
    map.set(
      'all',
      [
        byKey.get('live:starfall'),
        byKey.get('golden-line'),
        byKey.get('fable-001'),
      ].filter((w): w is Work => Boolean(w && w.cover))
    )
    for (const c of collectionOptions) {
      map.set(
        c.id,
        withCover.filter((w) => w.collection === c.id).slice(0, 3)
      )
    }
    return map
  }, [works, byKey, collectionOptions])

  const canHover = useMemo(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  }, [])

  const activeFilterCount = [
    q.trim(),
    type !== 'all',
    cat !== 'all',
    stack !== 'all',
    form !== 'all',
    col !== 'all',
  ].filter(Boolean).length

  const hasActiveFilters = activeFilterCount > 0 || sort !== 'curated'

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = []
    if (q.trim()) chips.push({ key: 'q', label: `“${q.trim()}”`, onRemove: () => patchParams({ q: null }) })
    if (type !== 'all') {
      chips.push({
        key: 'type',
        label: type === 'live' ? 'Live demos' : 'Works',
        onRemove: () => patchParams({ type: null }),
      })
    }
    if (col !== 'all') {
      const label = col === 'live' ? 'FXLab LIVE' : collectionMap.get(col)?.short ?? col
      chips.push({ key: 'col', label, onRemove: () => patchParams({ col: null }) })
    }
    if (cat !== 'all') {
      const label = categories.find((c) => c.id === cat)?.label ?? cat
      chips.push({ key: 'cat', label, onRemove: () => patchParams({ cat: null }) })
    }
    if (form !== 'all') chips.push({ key: 'form', label: `Form: ${form}`, onRemove: () => patchParams({ form: null }) })
    if (stack !== 'all') {
      const label = stackOptions.find((s) => s.id === stack)?.label ?? stack
      chips.push({ key: 'stack', label: `Stack: ${label}`, onRemove: () => patchParams({ stack: null }) })
    }
    return chips
  }, [q, type, col, cat, form, stack, categories, collectionMap, stackOptions, patchParams])

  /* ── URL/document meta ── */
  useDocumentMeta(
    liveEntry
      ? {
          title: `${liveEntry.label} — Interactive Demo · Frontend Design Gallery`,
          description: liveEntry.descEn,
          canonical: `${SITE_ORIGIN}/live/${liveEntry.id}/`,
        }
      : {
          title: 'Frontend Design Gallery — 3,000+ AI Works, Web3D & Interactive Demos',
          description:
            'A visual gallery of 3,043 AI, Web3D and creative-coding works plus 28 runnable interactive frontend demos across 5 curated collections — every card backed by a real preview screenshot or animated capture.',
          canonical: `${SITE_ORIGIN}/`,
        }
  )

  /* ── actions ── */
  const openItem = useCallback(
    (work: Work) => {
      if (work.kind === 'live' && work.liveId) {
        setCopiedKey(null)
        patchParams({ live: work.liveId, work: null })
      } else {
        setCopiedKey(null)
        patchParams({ work: work.key, live: null })
      }
    },
    [patchParams]
  )

  const closeLive = useCallback(() => {
    if (location.pathname !== '/') {
      navigate('/', { replace: true })
      return
    }
    patchParams({ live: null, showcase: null })
  }, [location.pathname, navigate, patchParams])

  const closeDetail = useCallback(() => {
    setCopiedKey(null)
    patchParams({ work: null })
  }, [patchParams])

  const stepDetail = useCallback(
    (delta: number) => {
      if (!detailWork || workList.length === 0) return
      const current = workList.findIndex((w) => w.key === detailWork.key)
      const base = current < 0 ? 0 : current
      const next = workList[(base + delta + workList.length) % workList.length]
      if (next) {
        setCopiedKey(null)
        patchParams({ work: next.key })
      }
    },
    [detailWork, workList, patchParams]
  )

  const copyPrompt = useCallback(async (text: string, key: string) => {
    if (!text) return
    let ok = false
    try {
      await navigator.clipboard.writeText(text)
      ok = true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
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
    setCopiedKey(key)
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 2000)
  }, [])

  const resetFilters = useCallback(() => {
    patchParams({ q: null, type: null, cat: null, stack: null, form: null, col: null, sort: null })
  }, [patchParams])

  const setType = useCallback(
    (value: TypeKey) => {
      let nextCol: string | null = col
      if (value === 'work' && col === 'live') nextCol = null
      if (value === 'live' && col !== 'all' && col !== 'live') nextCol = null
      patchParams({ type: value === 'all' ? null : value, col: nextCol === 'all' ? null : nextCol })
    },
    [col, patchParams]
  )

  const setCategory = useCallback(
    (value: string) => {
      let nextCol: string | null = col
      if (value !== 'all' && col !== 'all' && col !== 'live' && col !== 'astra') nextCol = null
      patchParams({ cat: value === 'all' ? null : value, col: nextCol === 'all' ? null : nextCol })
    },
    [col, patchParams]
  )

  const setForm = useCallback(
    (value: string) => patchParams({ form: value === 'all' ? null : value }),
    [patchParams]
  )
  const setStack = useCallback(
    (value: string) => patchParams({ stack: value === 'all' ? null : value }),
    [patchParams]
  )
  const setSort = useCallback(
    (value: SortKey) => patchParams({ sort: value === 'curated' ? null : value }),
    [patchParams]
  )

  const scrollToResults = useCallback(() => {
    window.requestAnimationFrame(() => {
      document.getElementById('gallery-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [])

  const selectCollection = useCallback(
    (id: string, fromStrip: boolean) => {
      const next = id === 'all' ? 'all' : col === id ? 'all' : id
      patchParams({
        col: next === 'all' ? null : next,
        cat: null,
        type: null,
        stack: null,
        form: null,
      })
      if (next !== 'all' || fromStrip) scrollToResults()
    },
    [col, patchParams, scrollToResults]
  )

  const applySearch = useCallback(
    (word: string) => {
      patchParams({ q: word || null, type: null, cat: null, stack: null, form: null, col: null, sort: null })
      scrollToResults()
    },
    [patchParams, scrollToResults]
  )

  const showLiveDemos = useCallback(() => {
    patchParams({ type: 'live', col: null, cat: null, form: null, stack: null, q: null, sort: null })
    scrollToResults()
  }, [patchParams, scrollToResults])

  const focusSearch = useCallback(() => {
    const hero = heroSearchRef.current
    const sticky = searchRef.current
    const heroVisible = Boolean(hero && hero.getBoundingClientRect().bottom > 64)
    const el = heroVisible ? hero : sticky
    if (!el) return
    el.focus({ preventScroll: true })
    el.select()
    const rect = el.getBoundingClientRect()
    if (rect.top < 56 || rect.top > window.innerHeight - 80) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [])

  const openFilters = useCallback(() => {
    if (window.matchMedia('(min-width: 1024px)').matches) setPanelOpen((v) => !v)
    else setSheetOpen(true)
  }, [])

  /* reset paging on filter change */
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [q, type, cat, stack, form, col, sort])

  /* clean timers on unmount */
  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    },
    []
  )

  /* keyboard: "/" or ⌘/Ctrl+K focuses search */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (liveEntry || detailWork || sheetOpen) return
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
  }, [liveEntry, detailWork, sheetOpen, focusSearch])

  /* work detail modal keyboard (Esc / ← / →) */
  useEffect(() => {
    if (!detailWork) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDetail()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepDetail(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepDetail(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [detailWork, closeDetail, stepDetail])

  /* mobile filter sheet: Esc closes */
  useEffect(() => {
    if (!sheetOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setSheetOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sheetOpen])

  /* body scroll lock for detail modal & mobile filter sheet */
  useEffect(() => {
    if (!detailWork && !sheetOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [detailWork, sheetOpen])

  /* infinite scroll */
  useEffect(() => {
    if (!hasMore || loading) return
    const node = sentinelRef.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))
        }
      },
      { rootMargin: '900px 0px' }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [hasMore, loading, filtered.length, visibleCount])

  /* back-to-top visibility */
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* close mobile sheet when switching to desktop layout */
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => {
      if (mq.matches) setSheetOpen(false)
      else setPanelOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const retry = useCallback(() => {
    setError(null)
    setReloadTick((tick) => tick + 1)
  }, [])

  const detailIndex = detailWork ? workList.findIndex((w) => w.key === detailWork.key) : -1
  const detailCollection = detailWork ? collectionMap.get(detailWork.collection) : undefined
  const activeCollectionLabel = colMeta
    ? colMeta.short
    : col === 'live'
      ? 'FXLab LIVE'
      : type === 'live'
        ? 'Live demos'
        : null

  const collectionLabel = useCallback(
    (work: Work) =>
      work.kind === 'live' ? 'FXLab LIVE' : collectionMap.get(work.collection)?.short ?? work.collection,
    [collectionMap]
  )

  /* ── render ── */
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
                'radial-gradient(1100px 460px at 8% -20%, rgba(124,247,176,0.14), transparent 68%), radial-gradient(900px 420px at 92% -10%, rgba(255,106,61,0.14), transparent 70%), radial-gradient(700px 300px at 55% 120%, rgba(56,189,248,0.07), transparent 70%)',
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

          <div className="relative mx-auto grid w-full max-w-[1640px] gap-8 px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:items-center lg:gap-12">
            {/* copy + search */}
            <div className="min-w-0">
              <div
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50"
                style={{ fontFamily: MONO }}
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7cf7b0] opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#7cf7b0]" />
                </span>
                FXLab Gallery · The visual index of the web
              </div>

              <h1 className="mt-5 font-display text-[40px] font-bold leading-[0.98] tracking-[-0.035em] text-white min-[420px]:text-[46px] sm:text-[58px] lg:text-[64px]">
                See what the web
                <br />
                <span className="bg-gradient-to-r from-[#7cf7b0] via-[#9af7ff] to-[#ffb38a] bg-clip-text text-transparent">
                  can really look like.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-[13.5px] leading-6 text-white/55 sm:text-[15px] sm:leading-7">
                Real screenshots and animated captures from{' '}
                <strong className="font-semibold text-white/85">
                  {loading ? '3,000+' : workCount.toLocaleString()} AI &amp; Web3D works
                </strong>{' '}
                and{' '}
                <strong className="font-semibold text-[#ffd2bd]">
                  {liveCount} runnable live demos
                </strong>
                . Look first, click once, open the source.
              </p>

              {/* hero search */}
              <div className="relative mt-6 max-w-xl">
                <SearchIcon
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35"
                />
                <input
                  ref={heroSearchRef}
                  type="search"
                  value={q}
                  onChange={(event) => patchParams({ q: event.target.value || null })}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') scrollToResults()
                  }}
                  placeholder="Search 3,000+ works — try “ASCII”, “Three.js”, “game”…"
                  aria-label="Search the gallery"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-13 w-full rounded-2xl border border-white/12 bg-black/45 pl-11 pr-24 text-[13.5px] text-white shadow-[0_20px_60px_-30px_rgba(124,247,176,0.45)] backdrop-blur-xl transition-colors placeholder:text-white/30 focus:border-[#7cf7b0]/55 focus:bg-black/60 focus:outline-none focus:ring-4 focus:ring-[#7cf7b0]/10 [&::-webkit-search-cancel-button]:hidden"
                  style={{ height: 52 }}
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                  {q ? (
                    <button
                      type="button"
                      onClick={() => patchParams({ q: null })}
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
                    type="button"
                    onClick={scrollToResults}
                    aria-label="Search and jump to results"
                    className="grid h-9 w-9 place-items-center rounded-xl bg-[#7cf7b0] text-[#04120a] transition-colors hover:bg-[#a5ffd0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/70"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              {/* trending */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="mr-1 text-white/30">Trending:</span>
                {TRENDING_TERMS.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => applySearch(word)}
                    className="rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-white/55 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
                  >
                    {word}
                  </button>
                ))}
              </div>

              {/* CTAs + stats */}
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={showLiveDemos}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#ff6a3d] px-5 text-[12.5px] font-bold text-[#190803] shadow-[0_14px_40px_-16px_rgba(255,106,61,0.8)] transition-colors hover:bg-[#ff8359] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70"
                >
                  <Play size={13} fill="currentColor" /> Run a live demo
                </button>
                <button
                  type="button"
                  onClick={scrollToResults}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-[12.5px] font-semibold text-white/80 transition-colors hover:border-white/35 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
                >
                  Browse the wall <ArrowRight size={13} />
                </button>
                <a
                  href="/components/"
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[12px] font-medium text-white/45 transition-colors hover:text-white"
                >
                  Component library ↗
                </a>
              </div>

              <dl className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/[0.07] pt-5">
                {[
                  { label: 'Total entries', value: loading ? '—' : totalCount.toLocaleString(), color: '#7cf7b0' },
                  { label: 'Runnable live', value: String(liveCount), color: '#ff8a5c' },
                  { label: 'Indexed works', value: loading ? '—' : workCount.toLocaleString(), color: '#38bdf8' },
                  { label: 'Curated sources', value: String(collectionOptions.length + 1), color: '#f59e0b' },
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

            {/* live preview mosaic */}
            <div className="min-w-0">
              {heroLive.length > 0 ? (
                <div className="relative">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span
                      className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ffd2bd]"
                      style={{ fontFamily: MONO }}
                    >
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff8a5c] opacity-70" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff6a3d]" />
                      </span>
                      Live now · real captures
                    </span>
                    <button
                      type="button"
                      onClick={showLiveDemos}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-white/45 transition-colors hover:text-white"
                    >
                      All {liveCount} demos <ArrowRight size={11} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {heroLive.map((work, i) => (
                      <button
                        key={work.key}
                        type="button"
                        onClick={() => openItem(work)}
                        aria-label={`Run demo: ${work.title}`}
                        className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b1016] text-left shadow-[0_30px_80px_-35px_rgba(0,0,0,0.9)] transition-all duration-300 hover:-translate-y-1 hover:border-[#ff8a5c]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70 ${
                          i === 0 ? 'col-span-2 aspect-[16/8.4]' : 'aspect-[16/10]'
                        }`}
                      >
                        <img
                          src={animateLive ? work.preview || work.poster : work.poster}
                          alt={`${work.title} live preview`}
                          loading="eager"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md border border-[#ff9c72]/45 bg-black/65 px-2 py-1 text-[9px] font-bold tracking-[0.14em] text-[#ffd2bd] backdrop-blur-md" style={{ fontFamily: MONO }}>
                          <span className="h-1.5 w-1.5 rounded-full bg-[#ff6a3d]" /> LIVE
                        </span>
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                          <div className="min-w-0">
                            <div className="truncate font-display text-[13px] font-semibold text-white sm:text-[15px]">
                              {work.title}
                            </div>
                            <div className="mt-0.5 truncate text-[10px] text-white/55">{work.categoryLabel}</div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-[#05070a] opacity-90 transition-opacity group-hover:opacity-100">
                            <Play size={9} fill="currentColor" /> Run
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="aspect-[16/10] w-full animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]" />
              )}
            </div>
          </div>
        </section>

        {/* ══════════ COLLECTIONS ══════════ */}
        <section aria-label="Curated collections" className="mx-auto w-full max-w-[1640px] px-4 pt-8 sm:px-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                className="text-[10px] font-semibold uppercase tracking-[0.26em] text-white/45"
                style={{ fontFamily: MONO }}
              >
                Collections
              </h2>
              <p className="mt-1 text-[12px] text-white/35">Pick a source to filter the wall — every collection shown at once.</p>
            </div>
            {col !== 'all' && (
              <button
                type="button"
                onClick={() => selectCollection('all', true)}
                className="text-[11px] font-medium text-[#7cf7b0] hover:text-white"
              >
                Reset to all works
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-7">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-[86px] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-7">
              {[
                {
                  id: 'all',
                  label: 'All Works',
                  count: totalCount,
                  sub: 'Works + live demos',
                  accent: '#7cf7b0',
                },
                {
                  id: 'live',
                  label: 'FXLab LIVE',
                  count: liveCount,
                  sub: 'Runnable demos',
                  accent: LIVE_ACCENT,
                },
                ...collectionOptions.map((c) => ({
                  id: c.id,
                  label: c.short,
                  count: c.count,
                  sub: c.tagline,
                  accent: c.accent,
                })),
              ].map((item) => {
                const active = col === item.id
                const covers = collectionCovers.get(item.id) ?? []
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectCollection(item.id, true)}
                    aria-pressed={active}
                    title={item.sub}
                    data-collection-id={item.id}
                    className={`group relative flex min-h-[86px] flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
                      active
                        ? 'bg-white/[0.08]'
                        : 'border-white/[0.08] bg-white/[0.025] hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.05]'
                    }`}
                    style={{
                      borderColor: active ? withAlpha(item.accent, 0.65) : undefined,
                      background: active ? withAlpha(item.accent, 0.1) : undefined,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold text-white/92">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: item.accent }} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-white/55" style={{ fontFamily: MONO }}>
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 pr-16 text-[10px] leading-[1.45] text-white/38">{item.sub}</p>
                    {covers.length > 0 && (
                      <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex -space-x-2">
                        {covers.slice(0, 2).map((w, idx) => (
                          <span
                            key={w.key}
                            className="relative h-7 w-9 overflow-hidden rounded-[5px] border border-white/20 bg-[#0b1016] shadow-lg"
                            style={{ zIndex: 3 - idx }}
                          >
                            <img src={w.poster || w.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* ══════════ EDITOR'S PICKS CAROUSEL ══════════ */}
        <FeaturedCarousel
          works={featured}
          accent="#7cf7b0"
          collectionLabel={collectionLabel}
          canHover={canHover}
          animateLive={animateLive}
          onOpen={openItem}
        />

        {/* ══════════ STICKY SEARCH + FILTER TOOLBAR ══════════ */}
        <div className="sticky top-14 z-40 mt-8 border-y border-white/[0.07] bg-[#05070a]/92 backdrop-blur-xl">
          <div className="mx-auto w-full max-w-[1640px] px-4 sm:px-6">
            {/* row 1: search + sort + filter toggle */}
            <div className="flex flex-wrap items-center gap-2 py-2.5 sm:flex-nowrap">
              <div className="relative min-w-0 flex-1 basis-full sm:basis-auto">
                <SearchIcon
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={q}
                  onChange={(event) => patchParams({ q: event.target.value || null })}
                  placeholder="Search title, summary, author, tools, stack, prompt…"
                  aria-label="Search the gallery"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-16 text-[13px] text-white placeholder:text-white/30 transition-colors focus:border-[#7cf7b0]/50 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-[#7cf7b0]/15 [&::-webkit-search-cancel-button]:hidden"
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                  {q ? (
                    <button
                      type="button"
                      onClick={() => patchParams({ q: null })}
                      aria-label="Clear search"
                      className="grid h-6 w-6 place-items-center rounded-full text-white/40 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <XIcon size={13} />
                    </button>
                  ) : (
                    <kbd
                      className="hidden rounded border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9.5px] text-white/40 sm:inline"
                      style={{ fontFamily: MONO }}
                    >
                      /
                    </kbd>
                  )}
                </div>
              </div>

              <div className="hidden lg:block">
                <SortTabs value={sort} onChange={setSort} />
              </div>

              <button
                type="button"
                onClick={openFilters}
                aria-expanded={sheetOpen || panelOpen}
                className={`flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
                  panelOpen || sheetOpen
                    ? 'border-[#7cf7b0]/50 bg-[#7cf7b0]/10 text-[#d7ffe9]'
                    : 'border-white/12 bg-white/[0.04] text-white/80 hover:border-white/30 hover:text-white'
                }`}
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

            {/* row 2: type + theme chips (desktop, wraps so all are visible) */}
            <div className="hidden flex-wrap items-center gap-2 border-t border-white/[0.05] py-2.5 lg:flex">
              <TypeTabs value={type} counts={{ live: liveCount, work: workCount }} onChange={setType} />
              <Divider />
              <CategoryChips
                categories={categories}
                counts={categoryCounts}
                value={cat}
                total={totalCount}
                onChange={setCategory}
              />
            </div>

            {/* active filter chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.05] py-2">
                <span className="text-[10px] uppercase tracking-[0.16em] text-white/30" style={{ fontFamily: MONO }}>
                  Active
                </span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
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

            {/* desktop expandable filters */}
            {panelOpen && (
              <div className="hidden border-t border-white/[0.07] py-4 lg:block">
                <div className="grid gap-3.5 xl:grid-cols-[1.3fr_1fr_1fr]">
                  <div>
                    <div className="mb-2"><RowLabel>Source</RowLabel></div>
                    <CollectionChips
                      collections={collectionOptions}
                      liveCount={liveCount}
                      value={col}
                      onChange={(value) => selectCollection(value, false)}
                    />
                  </div>
                  <div>
                    <div className="mb-2"><RowLabel>Form</RowLabel></div>
                    <FormChips options={formOptions} value={form} onChange={setForm} />
                  </div>
                  <div>
                    <div className="mb-2"><RowLabel>Tech stack</RowLabel></div>
                    <StackChips options={stackOptions} value={stack} onChange={setStack} />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/[0.05] pt-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 text-[11.5px] font-medium text-white/65 transition-colors hover:border-white/30 hover:text-white"
                  >
                    <RotateCcw size={12} /> Clear all
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(false)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#7cf7b0] px-4 text-[11.5px] font-bold text-[#04120a] transition-colors hover:bg-[#a5ffd0]"
                  >
                    <Check size={12} /> Done · {filtered.length.toLocaleString()} results
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ══════════ RESULTS ══════════ */}
        <section id="gallery-results" className="mx-auto w-full max-w-[1640px] scroll-mt-[150px] lg:scroll-mt-[290px] px-4 pb-24 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 pt-5 text-[11.5px] text-white/40">
            <span>
              {loading ? (
                'Loading the collection…'
              ) : error ? (
                'Failed to load gallery data'
              ) : (
                <>
                  <span className="font-semibold text-white/85">{filtered.length.toLocaleString()}</span> results
                  {activeCollectionLabel ? ` · ${activeCollectionLabel}` : ''}
                  {q.trim() && (
                    <span className="text-white/35"> for “{q.trim()}”</span>
                  )}
                </>
              )}
            </span>
            <span className="hidden sm:block">
              Live previews animate automatically · open a LIVE card to run it · open a work card for details
            </span>
          </div>

          {error ? (
            <div className="grid place-items-center rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] px-6 py-16 text-center">
              <div className="text-[13px] font-medium text-rose-200/90">Failed to load gallery data</div>
              <div className="mt-1.5 max-w-md text-[11.5px] leading-5 text-white/40">{error}</div>
              <button
                type="button"
                onClick={retry}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/10"
              >
                <RotateCcw size={12} /> Try again
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                  <div className="aspect-[16/10] w-full animate-pulse bg-gradient-to-br from-white/[0.08] to-white/[0.02]" />
                  <div className="space-y-2 p-4">
                    <div className="h-2 w-24 animate-pulse rounded bg-white/[0.07]" />
                    <div className="h-3.5 w-4/5 animate-pulse rounded bg-white/[0.09]" />
                    <div className="h-2.5 w-full animate-pulse rounded bg-white/[0.05]" />
                    <div className="h-2.5 w-2/3 animate-pulse rounded bg-white/[0.05]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="grid place-items-center rounded-3xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-20 text-center">
              <Sparkles size={22} className="text-white/25" />
              <div className="mt-3 text-[14px] font-medium text-white/75">No matching works</div>
              <div className="mt-1 text-[12px] text-white/35">Try another keyword, or clear the current filters</div>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {['Prompt', 'Three.js', 'ASCII', 'Agent', 'Glass'].map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => applySearch(word)}
                    className="rounded-full border border-white/12 bg-white/[0.03] px-3 py-1 text-[11px] text-white/60 transition-colors hover:border-white/30 hover:text-white"
                  >
                    {word}
                  </button>
                ))}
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
              <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleWorks.map((work) => (
                  <WorkCard
                    key={work.key}
                    work={work}
                    accent={accent}
                    collectionShort={collectionLabel(work)}
                    canHover={canHover}
                    animateLive={animateLive}
                    onOpen={openItem}
                  />
                ))}
              </div>

              {hasMore && (
                <div ref={sentinelRef} className="mt-10 flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 text-[12px] font-medium text-white/70 transition-colors hover:border-white/35 hover:bg-white/[0.08] hover:text-white"
                  >
                    Load more · {visibleWorks.length.toLocaleString()} / {filtered.length.toLocaleString()}
                  </button>
                  <span className="text-[10.5px] text-white/25">Scroll to load more automatically</span>
                </div>
              )}
            </>
          )}

          {/* footer */}
          <footer className="mt-16 border-t border-white/[0.06] pt-6 text-[11px] leading-5 text-white/32">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href="/components/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">
                Component Library · 6,000+ copy-ready components
              </a>
              <a href="/works/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">
                Static works index /works/
              </a>
              <a
                href="https://github.com/yysam123456-source/frontend-design-portal"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white"
              >
                GitHub repository ↗
              </a>
            </div>
            <p className="mt-3 max-w-4xl">
              Sources: Awesome GPT-6.3 Astra (CC0 1.0) · Aholo Global 3D AI Hackathon Top 50 · Web3D Club Daily Top 20 · The
              Golden Line (MIT) · Claude Fable 5.2 (MiaAI-Lab) · FXLab LIVE original demos.
            </p>
            <p className="mt-1 max-w-4xl">
              Preview thumbnails and animated captures are cached locally so the gallery loads reliably and quickly. Works,
              videos, prompts and all other media remain the property of their original authors; every card links back to
              the source. LIVE demos run directly inside the gallery.
            </p>
          </footer>
        </section>
      </main>

      {/* back to top */}
      {showTop && !liveEntry && !detailWork && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-5 right-4 z-30 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/75 text-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 sm:right-6"
        >
          <ArrowUp size={16} />
        </button>
      )}

      {/* mobile filter sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[150] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters and sort">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl border-t border-white/10 bg-[#080b10] shadow-[0_-20px_80px_rgba(0,0,0,0.7)]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-4 py-3.5">
              <span className="text-[14px] font-semibold text-white/92">Filters &amp; sort</span>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close filters"
                className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <div>
                <div className="mb-2"><RowLabel>Sort</RowLabel></div>
                <SortTabs value={sort} onChange={setSort} />
              </div>
              <div>
                <div className="mb-2"><RowLabel>Type</RowLabel></div>
                <TypeTabs value={type} counts={{ live: liveCount, work: workCount }} onChange={setType} />
              </div>
              <div>
                <div className="mb-2"><RowLabel>Theme</RowLabel></div>
                <CategoryChips
                  categories={categories}
                  counts={categoryCounts}
                  value={cat}
                  total={totalCount}
                  onChange={setCategory}
                />
              </div>
              <div>
                <div className="mb-2"><RowLabel>Collection</RowLabel></div>
                <CollectionChips
                  collections={collectionOptions}
                  liveCount={liveCount}
                  value={col}
                  onChange={(value) => selectCollection(value, false)}
                />
              </div>
              <div>
                <div className="mb-2"><RowLabel>Form</RowLabel></div>
                <FormChips options={formOptions} value={form} onChange={setForm} />
              </div>
              <div>
                <div className="mb-2"><RowLabel>Tech stack</RowLabel></div>
                <StackChips options={stackOptions} value={stack} onChange={setStack} />
              </div>
            </div>

            <div
              className="flex shrink-0 items-center gap-2 border-t border-white/[0.07] px-4 py-3"
              style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
            >
              <button
                type="button"
                onClick={resetFilters}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] text-[12.5px] font-medium text-white/70 transition-colors hover:border-white/30 hover:text-white"
              >
                <RotateCcw size={13} /> Clear all
              </button>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex h-11 flex-[1.4] items-center justify-center rounded-xl bg-[#7cf7b0] text-[12.5px] font-bold text-[#04120a] transition-colors hover:bg-[#a5ffd0]"
              >
                {loading ? 'View results' : `View ${filtered.length.toLocaleString()} results`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* work detail modal */}
      {detailWork && (
        <WorkDetail
          key={detailWork.key}
          work={detailWork}
          collection={detailCollection}
          accent={detailWork.categoryColor ?? detailCollection?.accent ?? '#7cf7b0'}
          position={detailIndex}
          total={workList.length}
          copied={copiedKey === detailWork.key}
          onCopy={copyPrompt}
          onClose={closeDetail}
          onPrev={() => stepDetail(-1)}
          onNext={() => stepDetail(1)}
        />
      )}

      {/* live player overlay */}
      {liveEntry && <LivePlayer entry={liveEntry} onClose={closeLive} />}
    </div>
  )
}