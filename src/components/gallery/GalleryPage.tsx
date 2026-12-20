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
  ArrowUp,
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
  FALLBACK_CATEGORIES,
  LIVE_ACCENT,
  loadGalleryData,
  normalizeText,
  PAGE_SIZE,
  withAlpha,
  type AstraCategory,
  type AstraMeta,
  type CollectionMeta,
  type GalleryData,
  type Work,
  type WorksIndex,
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

/* ═══════════════════════════════════════════════════════════════
   GALLERY PAGE — the home page is the gallery.
   3,043 outbound works (Astra / Aholo / Web3D / Golden Line / Fable)
   + 28 in-site interactive demos (FXLab LIVE) on one wall with one search and filter bar.
   ═══════════════════════════════════════════════════════════════ */

type TypeKey = 'all' | 'live' | 'work'
type SortKey = 'curated' | 'hot' | 'new' | 'likes'

const TYPE_OPTIONS: Array<{ id: TypeKey; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'LIVE' },
  { id: 'work', label: 'Works' },
]

const SORT_OPTIONS: Array<{ id: SortKey; label: string; title: string }> = [
  { id: 'curated', label: 'Featured', title: "Editor's Picks first, then each collection's curated order" },
  { id: 'hot', label: 'Hot', title: 'By ranking within each collection' },
  { id: 'new', label: 'Newest', title: 'By publish date (dated works first)' },
  { id: 'likes', label: 'Likes', title: 'By public like count' },
]

const FORM_KEYS = ['Live', 'Demo', 'Code', 'Prompt', 'Recipe', 'Notes', 'Social', 'Video']

/** Editor's Picks rail: LIVE demos interleaved with curated works */
const FEATURED_KEYS: string[] = [
  'live:ascii-3d',
  'golden-line',
  'live:nebula',
  'aholo-01',
  'live:sylva-bloom',
  'fable-001',
  'live:mecha',
  'aholo-02',
  'live:grand-atelier',
  'web3d-01',
  'live:phoenix',
  'aholo-22',
]

const FEATURED_INDEX = new Map(FEATURED_KEYS.map((key, i) => [key, i]))
const CURATED_COLLECTION_ORDER: Record<string, number> = {
  'golden-line': 1,
  aholo: 2,
  web3d: 3,
  fable: 4,
}

/** Curated sort: featured rail -> remaining LIVE -> curated collections (editor picks first) -> Astra ranking */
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

/* ───────────────────────────────────────────── filter atoms */

function FilterChip({
  active,
  onClick,
  color,
  title,
  children,
  block = false,
}: {
  active: boolean
  onClick: () => void
  color?: string
  title?: string
  children: ReactNode
  block?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={`${block ? 'inline-flex' : 'shrink-0 inline-flex'} items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
        active
          ? 'text-white'
          : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/25 hover:text-white/85'
      }`}
      style={
        active
          ? {
              borderColor: color ? withAlpha(color, 0.6) : 'rgba(255,255,255,0.45)',
              background: color ? withAlpha(color, 0.15) : 'rgba(255,255,255,0.1)',
            }
          : undefined
      }
    >
      {children}
    </button>
  )
}

function Count({ n }: { n: number }) {
  return (
    <span className="text-[10px] tabular-nums text-white/40" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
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
  return (
    <div
      className="flex shrink-0 items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
      role="group"
      aria-label="Content type"
    >
      {TYPE_OPTIONS.map((option) => {
        const active = value === option.id
        const count = option.id === 'all' ? counts.live + counts.work : counts[option.id]
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            data-type-filter={option.id}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
              active
                ? option.id === 'live'
                  ? 'bg-[#ff6a3d] text-[#120804]'
                  : 'bg-white/15 text-white'
                : 'text-white/50 hover:text-white/85'
            }`}
          >
            {option.id === 'live' && (
              <span
                className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[#120804]' : 'bg-[#ff6a3d]'}`}
              />
            )}
            {option.label}
            <span
              className={`text-[10px] tabular-nums font-medium ${
                active
                  ? option.id === 'live'
                    ? 'text-[#120804]/70'
                    : 'text-white/55'
                  : 'text-white/35'
              }`}
            >
              {count.toLocaleString()}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function SortTabs({
  value,
  onChange,
  wrap = false,
}: {
  value: SortKey
  onChange: (value: SortKey) => void
  wrap?: boolean
}) {
  return (
    <div
      className={`items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5 ${wrap ? 'flex flex-wrap' : 'inline-flex'}`}
      role="group"
      aria-label="Sort"
    >
      {SORT_OPTIONS.map((option) => {
        const active = value === option.id
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            title={option.title}
            data-sort={option.id}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 ${
              active ? 'bg-white/15 text-white' : 'text-white/45 hover:text-white/80'
            }`}
          >
            {option.label}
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
  wrap = false,
}: {
  categories: AstraCategory[]
  counts: Map<string, number>
  value: string
  total: number
  onChange: (value: string) => void
  wrap?: boolean
}) {
  return (
    <div className={wrap ? 'flex flex-wrap gap-1.5' : 'flex shrink-0 items-center gap-1.5'}>
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        All themes
        <Count n={total} />
      </FilterChip>
      {categories.map((cat) => {
        const count = counts.get(cat.id) ?? 0
        if (count === 0) return null
        return (
          <FilterChip
            key={cat.id}
            active={value === cat.id}
            color={cat.color}
            onClick={() => onChange(value === cat.id ? 'all' : cat.id)}
            title={cat.label === cat.labelEn ? cat.label : `${cat.label} · ${cat.labelEn}`}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: cat.color }} />
            {cat.label}
            <Count n={count} />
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
  wrap = false,
}: {
  collections: CollectionMeta[]
  liveCount: number
  value: string
  onChange: (value: string) => void
  wrap?: boolean
}) {
  return (
    <div className={wrap ? 'flex flex-wrap gap-1.5' : 'flex shrink-0 items-center gap-1.5'}>
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        All sources
      </FilterChip>
      <FilterChip active={value === 'live'} color={LIVE_ACCENT} onClick={() => onChange(value === 'live' ? 'all' : 'live')}>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: LIVE_ACCENT }} />
        FXLab LIVE
        <Count n={liveCount} />
      </FilterChip>
      {collections.map((col) => (
        <FilterChip
          key={col.id}
          active={value === col.id}
          color={col.accent}
          onClick={() => onChange(value === col.id ? 'all' : col.id)}
          title={col.name}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: col.accent }} />
          {col.short}
          <Count n={col.count} />
        </FilterChip>
      ))}
    </div>
  )
}

function FormChips({
  options,
  value,
  onChange,
  wrap = false,
}: {
  options: Array<{ id: string; count: number }>
  value: string
  onChange: (value: string) => void
  wrap?: boolean
}) {
  return (
    <div className={wrap ? 'flex flex-wrap gap-1.5' : 'flex shrink-0 items-center gap-1.5'}>
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        Any
      </FilterChip>
      {options.map((option) => (
        <FilterChip
          key={option.id}
          active={value === option.id}
          onClick={() => onChange(value === option.id ? 'all' : option.id)}
          title={`Form: ${option.id}`}
        >
          {option.id}
          <Count n={option.count} />
        </FilterChip>
      ))}
    </div>
  )
}

function StackChips({
  options,
  value,
  onChange,
  wrap = false,
}: {
  options: Array<{ id: string; label: string; count: number }>
  value: string
  onChange: (value: string) => void
  wrap?: boolean
}) {
  return (
    <div className={wrap ? 'flex flex-wrap gap-1.5' : 'flex shrink-0 items-center gap-1.5'}>
      <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
        Any
      </FilterChip>
      {options.map((option) => (
        <FilterChip
          key={option.id}
          active={value === option.id}
          onClick={() => onChange(value === option.id ? 'all' : option.id)}
          title={`Tech stack: ${option.label} · ${option.count} works`}
        >
          {option.label}
          <Count n={option.count} />
        </FilterChip>
      ))}
    </div>
  )
}

function RowLabel({ children }: { children: ReactNode }) {
  return (
    <span
      className="shrink-0 text-[9px] uppercase tracking-[0.2em] text-white/25"
      style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
    >
      {children}
    </span>
  )
}

function Divider() {
  return <span className="h-3.5 w-px shrink-0 bg-white/10" aria-hidden="true" />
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
  const [showTop, setShowTop] = useState(false)

  const searchRef = useRef<HTMLInputElement>(null)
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

  const works = useMemo<Work[]>(() => {
    if (!data) return []
    const stackLabels = new Map(data.astraMeta.stacks.map((s) => [s.id, s.label]))
    const live = LIVE_SHOWCASES.map((entry, i) => buildLiveWork(entry, i, stackLabels))
    return [...live, ...data.curated, ...data.astraWorks]
  }, [data])

  const index: WorksIndex | null = data?.index ?? null
  const astraMeta: AstraMeta | null = data?.astraMeta ?? null
  const categories = astraMeta?.categories ?? FALLBACK_CATEGORIES

  const liveCount = LIVE_SHOWCASES.length
  const workCount = Math.max(0, works.length - liveCount)
  const totalCount = works.length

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
  const collectionOptions = useMemo<CollectionMeta[]>(
    () => index?.collections ?? [],
    [index]
  )

  const collectionMap = useMemo(() => {
    const map = new Map<string, CollectionMeta>()
    for (const c of collectionOptions) map.set(c.id, c)
    return map
  }, [collectionOptions])

  const colMeta = collectionMap.get(col)
  const accent = col === 'live' ? LIVE_ACCENT : colMeta?.accent ?? '#7cf7b0'

  const featured = useMemo(() => {
    if (works.length === 0) return []
    const byKey = new Map(works.map((w) => [w.key, w]))
    const picked: Work[] = []
    for (const key of FEATURED_KEYS) {
      const hit = byKey.get(key)
      if (hit) picked.push(hit)
    }
    return picked
  }, [works])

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
            'A living gallery of 3,043 AI, Web3D and creative-coding works plus 28 runnable interactive frontend demos across 5 curated collections — searchable and filterable by theme, form and tech stack.',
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
      if (next !== 'all' || fromStrip) {
        window.requestAnimationFrame(() => {
          document.getElementById('gallery-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        })
      }
    },
    [col, patchParams]
  )

  const focusSearch = useCallback(() => {
    const el = searchRef.current
    if (!el) return
    el.focus({ preventScroll: true })
    el.select()
    const rect = el.getBoundingClientRect()
    if (rect.top < 56 || rect.top > window.innerHeight - 80) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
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

  /* ── render ── */
  return (
    <div
      className="min-h-screen bg-[#05070a] text-white"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      <Navigation active="gallery" onSearch={focusSearch} />

      <main className="pt-14">
        {/* hero */}
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              background:
                'radial-gradient(900px 340px at 10% -30%, rgba(124,247,176,0.13), transparent 70%), radial-gradient(760px 320px at 88% -50%, rgba(255,106,61,0.12), transparent 70%), radial-gradient(700px 300px at 60% 120%, rgba(56,189,248,0.07), transparent 70%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          <div className="relative mx-auto w-full max-w-[1640px] px-4 pb-5 pt-6 sm:px-6 sm:pb-6 sm:pt-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0">
                <div
                  className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-white/40"
                  style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: '#7cf7b0', boxShadow: '0 0 10px #7cf7b0' }}
                  />
                  Frontend Design Gallery · The Gallery
                </div>
                <h1 className="mt-2 font-display text-[26px] font-bold leading-[1.12] tracking-tight text-white sm:text-[34px] lg:text-[40px]">
                  See what the web
                  <span className="ml-1.5 bg-gradient-to-r from-[#7cf7b0] via-[#9af7ff] to-[#ffb38a] bg-clip-text text-transparent">
                    can really look like
                  </span>
                </h1>
                <p className="mt-1.5 font-display text-[11px] uppercase tracking-[0.2em] text-white/35 sm:text-[12px]">
                  A living gallery of AI works, Web3D worlds &amp; interactive experiments
                </p>
                <p className="mt-2.5 max-w-2xl text-[12px] leading-5 text-white/55 sm:text-[13px] sm:leading-6">
                  {loading
                    ? 'Loading the collection…'
                    : `${workCount.toLocaleString()} AI & Web3D works, ${liveCount} runnable interactive demos and ${collectionOptions.length} curated collections. Find inspiration, open it in one click.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ff8a5c]/35 bg-[#ff6a3d]/12 px-3 py-1.5 text-[11px] font-semibold text-[#ffd2bd]"
                >
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff8a5c] opacity-70" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff6a3d]" />
                  </span>
                  {liveCount} runnable LIVE demos
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-white/65">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7cf7b0]" />
                  {loading ? '…' : workCount.toLocaleString()} works
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-white/65">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
                  {collectionOptions.length} collections
                </span>
                <a
                  href="/components/"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-white/65 transition-colors hover:border-white/30 hover:text-white"
                >
                  Component Library ↗
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* collections strip */}
        <section aria-label="Curated collections" className="mx-auto w-full max-w-[1640px] px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2
              className="flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.22em] text-white/45"
              style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
            >
              COLLECTIONS
            </h2>
            <span className="hidden text-[10.5px] text-white/30 sm:inline">Pick a collection to filter by source</span>
          </div>

          {loading ? (
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[74px] w-[150px] shrink-0 animate-pulse rounded-xl border border-white/[0.06] bg-white/[0.03] sm:w-auto sm:flex-1"
                />
              ))}
            </div>
          ) : (
            <div
              className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-7"
              style={{ scrollbarWidth: 'none' }}
            >
              <button
                type="button"
                onClick={() => selectCollection('all', false)}
                aria-pressed={col === 'all'}
                className={`snap-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 min-w-[150px] shrink-0 sm:min-w-0 ${
                  col === 'all'
                    ? 'border-white/40 bg-white/[0.08]'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-white/90">All Works</span>
                  <span
                    className="text-[10.5px] tabular-nums text-white/50"
                    style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
                  >
                    {totalCount.toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-[10.5px] text-white/40">Works + runnable demos</p>
              </button>

              <button
                type="button"
                onClick={() => selectCollection('live', true)}
                aria-pressed={col === 'live'}
                className={`snap-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8a5c]/70 min-w-[170px] shrink-0 sm:min-w-0 ${
                  col === 'live'
                    ? 'border-[#ff8a5c]/60 bg-[#ff6a3d]/12'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-[#ff8a5c]/40 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white/90">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: LIVE_ACCENT }} />
                    FXLab LIVE
                  </span>
                  <span
                    className="text-[10.5px] tabular-nums text-white/50"
                    style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
                  >
                    {liveCount}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-[10.5px] text-white/40">Original interactive demos · click to run</p>
              </button>

              {collectionOptions.map((c) => {
                const active = col === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCollection(c.id, true)}
                    aria-pressed={active}
                    title={c.name}
                    data-collection-id={c.id}
                    className={`snap-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 min-w-[170px] shrink-0 sm:min-w-0 ${
                      active
                        ? 'text-white'
                        : 'border-white/[0.08] bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]'
                    }`}
                    style={
                      active
                        ? { borderColor: withAlpha(c.accent, 0.6), background: withAlpha(c.accent, 0.11) }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-white/90">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c.accent }} />
                        <span className="truncate">{c.short}</span>
                      </span>
                      <span
                        className="shrink-0 text-[10.5px] tabular-nums text-white/50"
                        style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
                      >
                        {c.count.toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[10.5px] text-white/40">{c.tagline}</p>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* featured rail */}
        {featured.length > 0 && (
          <section aria-label="Editor's Picks" className="mx-auto w-full max-w-[1640px] px-4 pt-5 sm:px-6 sm:pt-6">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2
                className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.22em] text-white/45"
                style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
              >
                <Sparkles size={12} className="text-[#ffb38a]" />
                EDITOR&apos;S PICKS
              </h2>
              <span className="hidden text-[10.5px] text-white/30 sm:inline">
                Interactive demos mixed with curated works · scroll sideways
              </span>
            </div>
            <div
              className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
              style={{ scrollbarWidth: 'none' }}
            >
              {featured.map((item) => (
                <WorkCard
                  key={item.key}
                  work={item}
                  accent={accent}
                  collectionShort={item.kind === 'live' ? 'FXLab LIVE' : collectionMap.get(item.collection)?.short ?? item.collection}
                  canHover={canHover}
                  onOpen={openItem}
                  className="w-[262px] shrink-0 snap-start sm:w-[318px]"
                />
              ))}
            </div>
          </section>
        )}

        {/* sticky filter bar */}
        <div className="sticky top-14 z-40 mt-4 border-y border-white/[0.07] bg-[#05070a]/92 backdrop-blur-xl">
          <div className="mx-auto w-full max-w-[1640px] px-4 py-2.5 sm:px-6">
            {/* row 1: search + sort + mobile filter */}
            <div className="flex items-center gap-2.5">
              <div className="relative min-w-0 flex-1">
                <SearchIcon
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={q}
                  onChange={(event) => patchParams({ q: event.target.value || null })}
                  placeholder="Search title, summary, author, tools, tech stack, prompt…"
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
                      style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
                    >
                      /
                    </kbd>
                  )}
                </div>
              </div>

              <div className="hidden md:block">
                <SortTabs value={sort} onChange={setSort} />
              </div>

              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-[12px] font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 lg:hidden"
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

            {/* row 2: type + categories */}
            <div
              className="mt-2 hidden items-center gap-2 overflow-x-auto pb-0.5 lg:flex"
              style={{ scrollbarWidth: 'none' }}
            >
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

            {/* row 3: collections + form + stack */}
            <div
              className="mt-2 hidden items-center gap-2 overflow-x-auto pb-0.5 lg:flex"
              style={{ scrollbarWidth: 'none' }}
            >
              <RowLabel>Source</RowLabel>
              <CollectionChips
                collections={collectionOptions}
                liveCount={liveCount}
                value={col}
                onChange={(value) => selectCollection(value, false)}
              />
              <Divider />
              <RowLabel>Form</RowLabel>
              <FormChips options={formOptions} value={form} onChange={setForm} />
              <Divider />
              <RowLabel>Stack</RowLabel>
              <StackChips options={stackOptions} value={stack} onChange={setStack} />
            </div>
          </div>
        </div>

        {/* results */}
        <section id="gallery-results" className="mx-auto w-full max-w-[1640px] scroll-mt-[150px] px-4 pb-24 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 pt-4 text-[11.5px] text-white/40">
            <span>
              {loading ? (
                'Loading the collection…'
              ) : error ? (
                'Failed to load gallery data'
              ) : (
                <>
                  <span className="font-semibold text-white/80">{filtered.length.toLocaleString()}</span> results
                  {colMeta ? ` · ${colMeta.short}` : col === 'live' ? ' · FXLab LIVE' : ''}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="ml-3 inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-white/60 transition-colors hover:border-white/30 hover:text-white"
                    >
                      <RotateCcw size={10} /> Clear filters
                    </button>
                  )}
                </>
              )}
            </span>
            <span className="hidden sm:block">
              Click a LIVE card to run it · click a work card for details and links · hover a work card for a muted preview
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
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                  <div className="aspect-video w-full animate-pulse bg-gradient-to-br from-white/[0.07] to-white/[0.02]" />
                  <div className="space-y-2 p-3.5">
                    <div className="h-2 w-20 animate-pulse rounded bg-white/[0.07]" />
                    <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.08]" />
                    <div className="h-2 w-full animate-pulse rounded bg-white/[0.04]" />
                    <div className="h-2 w-2/3 animate-pulse rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="grid place-items-center rounded-2xl border border-dashed border-white/10 px-6 py-20 text-center">
              <Sparkles size={20} className="text-white/25" />
              <div className="mt-3 text-[13px] font-medium text-white/70">No matching works</div>
              <div className="mt-1 text-[11.5px] text-white/35">Try another keyword, or clear the current filters</div>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {['Prompt', 'Three.js', 'ASCII', 'Agent', 'Glass'].map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() =>
                      patchParams({ q: word, type: null, cat: null, stack: null, form: null, col: null })
                    }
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
                  className="mt-4 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/10"
                >
                  <Filter size={12} className="mr-1.5 inline" />
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {visibleWorks.map((work) => (
                  <WorkCard
                    key={work.key}
                    work={work}
                    accent={accent}
                    collectionShort={
                      work.kind === 'live'
                        ? 'FXLab LIVE'
                        : collectionMap.get(work.collection)?.short ?? work.collection
                    }
                    canHover={canHover}
                    onOpen={openItem}
                  />
                ))}
              </div>

              {hasMore && (
                <div ref={sentinelRef} className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))}
                    className="rounded-full border border-white/12 bg-white/[0.03] px-5 py-2 text-[12px] font-medium text-white/60 transition-colors hover:border-white/30 hover:bg-white/[0.07] hover:text-white"
                  >
                    Load more · showing {visibleWorks.length.toLocaleString()} / {filtered.length.toLocaleString()}
                  </button>
                </div>
              )}
            </>
          )}

          {/* footer */}
          <footer className="mt-14 border-t border-white/[0.06] pt-5 text-[10.5px] leading-5 text-white/30">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <a href="/components/" className="text-white/45 underline decoration-white/15 underline-offset-2 hover:text-white">
                Component Library · 6,000+ copy-ready components
              </a>
              <a href="/works/" className="text-white/45 underline decoration-white/15 underline-offset-2 hover:text-white">
                Static works index /works/
              </a>
              <a
                href="https://github.com/yysam123456-source/frontend-design-portal"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/45 underline decoration-white/15 underline-offset-2 hover:text-white"
              >
                GitHub repository ↗
              </a>
            </div>
            <p className="mt-3">
              Sources: Awesome GPT-6.3 Astra (CC0 1.0) · Aholo Global 3D AI Hackathon Top 50 · Web3D Club Daily Top 20 · The
              Golden Line (MIT) · Claude Fable 5.2 (MiaAI-Lab) · FXLab LIVE original demos.
            </p>
            <p className="mt-1">
              Covers, videos, prompts and works remain the property of their original authors. This site only indexes and links out, and does not re-host any media. LIVE demos run directly inside the gallery.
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
          className="fixed bottom-5 right-4 z-30 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-black/70 text-white/75 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 sm:right-6"
        >
          <ArrowUp size={16} />
        </button>
      )}

      {/* mobile filter sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[150] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters & sort">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[86vh] flex-col rounded-t-3xl border-t border-white/10 bg-[#080b10] shadow-[0_-20px_80px_rgba(0,0,0,0.7)]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <span className="text-[13px] font-semibold text-white/90">Filters &amp; sort</span>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close filters"
                className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                  Sort
                </div>
                <SortTabs value={sort} onChange={setSort} wrap />
              </div>
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                  Type
                </div>
                <TypeTabs value={type} counts={{ live: liveCount, work: workCount }} onChange={setType} />
              </div>
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                  Theme
                </div>
                <CategoryChips
                  categories={categories}
                  counts={categoryCounts}
                  value={cat}
                  total={totalCount}
                  onChange={setCategory}
                  wrap
                />
              </div>
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                  Collection
                </div>
                <CollectionChips
                  collections={collectionOptions}
                  liveCount={liveCount}
                  value={col}
                  onChange={(value) => selectCollection(value, false)}
                  wrap
                />
              </div>
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                  Form
                </div>
                <FormChips options={formOptions} value={form} onChange={setForm} wrap />
              </div>
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>
                  Tech stack
                </div>
                <StackChips options={stackOptions} value={stack} onChange={setStack} wrap />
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
                className="flex h-11 flex-[1.4] items-center justify-center rounded-xl bg-[#7cf7b0] text-[12.5px] font-bold text-[#04120a] transition-colors hover:bg-[#9dffc8]"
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