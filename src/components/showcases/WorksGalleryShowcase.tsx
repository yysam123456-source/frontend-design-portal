import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  Play,
  RotateCcw,
  Search as SearchIcon,
  Sparkles,
  Terminal,
  X as XIcon,
} from 'lucide-react'

/* ═══════════════════════════════════════════════════════════════
   WORKS GALLERY — 作品浏览
   一个外链画廊：索引 5 个来源的 3043 件作品，不转存任何媒体。
   - Awesome GPT-6.3 Astra（CC0，2896 条 X 作品元数据，按 12 分类拆包）
   - Aholo 全球 3D AI 黑客松 Top 50
   - Web3D 聚乐部 每日精选 Top 20（第 28 期）
   - The Golden Line（StarKnightt）
   - Claude Fable 5.2 · 76 HTML 作品（MiaAI-Lab）
   ═══════════════════════════════════════════════════════════════ */

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const ACCENT = '#7cf7b0'
const PAGE_SIZE = 48

const dataUrl = (path: string) =>
  `${(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')}/data/${path.replace(/^\/+/, '')}`

interface CollectionMeta {
  id: string
  name: string
  short: string
  tagline: string
  count: number
  source: string
  sourceUrl: string
  articleUrl?: string | null
  accent: string
}

interface WorksIndex {
  updatedAt: string
  collections: CollectionMeta[]
}

interface AstraCategory {
  id: string
  label: string
  labelEn: string
  color: string
  count: number
  file: string
}

interface AstraMeta {
  source: string
  sourceUrl: string
  license: string
  attribution: string
  commit: string
  syncedAt: string
  statsAt: string
  total: number
  forms: Record<string, number>
  categories: AstraCategory[]
  stacks: { id: string; label: string; count: number }[]
}

interface RawLink {
  label: string
  url: string
}

interface RawAstra {
  id: string
  rank: number
  category: string
  title: { en: string; zh: string }
  what: { en: string; zh: string }
  stack: string[]
  shares: string[]
  author: { name: string; handle: string; url: string }
  post: string
  posted: string
  earlyAccess?: boolean
  views: number
  likes: number
  cover: string
  mp4: string
  links: RawLink[]
  tools: string[]
  authorSays: { zh: string; en: string }[]
  prompt: string | null
  recipe: string | null
  note: { zh: string; en: string } | null
  vs?: string[]
}

interface RawCurated {
  uid: string
  collection: string
  rank: number
  title: string
  summary: string
  team?: string
  members?: string[]
  author?: string
  handle?: string
  likes?: number
  stack?: string
  tags?: string[]
  cover?: string
  links: RawLink[]
  hasPublic: boolean
  editorPick?: boolean
}

interface Work {
  key: string
  collection: string
  rank: number
  title: string
  titleAlt?: string
  summary: string
  summaryAlt?: string
  category?: string
  categoryLabel?: string
  categoryColor?: string
  stackIds?: string[]
  stacks: string[]
  forms: string[]
  author: string
  handle?: string
  authorUrl?: string
  post?: string
  posted?: string
  views?: number
  likes?: number
  cover?: string
  video?: string
  links: RawLink[]
  tools: string[]
  authorSays: string[]
  note?: string
  prompt?: string
  recipe?: string
  team?: string
  members?: string[]
  editorPick?: boolean
}

const CURATED_FILES: Record<string, string> = {
  aholo: 'aholo-top50.json',
  web3d: 'web3d-top20.json',
  'golden-line': 'golden-line.json',
  fable: 'fable-76.json',
}

/* ───────────────────────────────────────────── helpers */

function withAlpha(hex: string, alpha: number): string {
  const clean = (hex || ACCENT).replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = Number.parseInt(full, 16)
  if (Number.isNaN(n)) return `rgba(124, 247, 176, ${alpha})`
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[\s\-_/.,·|:：()（）【】[\]"'“”‘’]+/g, '')
}

function formatCompact(value: number): string {
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(1)} 亿`
  if (value >= 10_000) return `${(value / 10_000).toFixed(1)} 万`
  return value.toLocaleString('en-US')
}

function formatDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function relativeDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days <= 45) return `${days} 天前`
  return formatDate(iso)
}

function hostHint(url: string): string {
  try {
    const u = new URL(url)
    const tail = u.pathname === '/' ? '' : u.pathname
    return `${u.hostname.replace(/^www\./, '')}${tail}`.slice(0, 46)
  } catch {
    return url.slice(0, 46)
  }
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url.split('/data/')[1] ?? url} → HTTP ${res.status}`)
  return (await res.json()) as T
}

/* ───────────────────────────────────────────── normalisers */

function fromAstra(
  row: RawAstra,
  cat: AstraCategory | undefined,
  stackLabels: Map<string, string>
): Work {
  const forms = row.shares
    .filter((s) => ['demo', 'code', 'prompt', 'recipe', 'notes'].includes(s))
    .map((s) => s[0].toUpperCase() + s.slice(1))
  return {
    key: `astra:${row.id}`,
    collection: 'astra',
    rank: row.rank,
    title: row.title.zh || row.title.en,
    titleAlt: row.title.en && row.title.en !== row.title.zh ? row.title.en : undefined,
    summary: row.what.zh || row.what.en,
    summaryAlt: row.what.en && row.what.en !== row.what.zh ? row.what.en : undefined,
    category: row.category,
    categoryLabel: cat?.label ?? row.category,
    categoryColor: cat?.color,
    stackIds: row.stack,
    stacks: row.stack.map((id) => stackLabels.get(id) ?? id),
    forms,
    author: row.author?.name ?? '',
    handle: row.author?.handle || undefined,
    authorUrl: row.author?.url || undefined,
    post: row.post || undefined,
    posted: row.posted || undefined,
    views: row.views,
    likes: row.likes,
    cover: row.cover || undefined,
    video: row.mp4 || undefined,
    links: row.links ?? [],
    tools: row.tools ?? [],
    authorSays: (row.authorSays ?? []).map((s) => s.zh || s.en).filter(Boolean),
    note: row.note ? row.note.zh || row.note.en : undefined,
    prompt: row.prompt ?? undefined,
    recipe: row.recipe ?? undefined,
  }
}

function fromCurated(row: RawCurated, col: CollectionMeta): Work {
  const formKeys = ['Demo', 'Code', 'Prompt', 'Recipe', 'Social', 'Video']
  const forms = Array.from(
    new Set(
      row.links
        .map((l) => l.label)
        .filter((label) => formKeys.includes(label))
    )
  )
  return {
    key: row.uid,
    collection: col.id,
    rank: row.rank,
    title: row.title,
    summary: row.summary,
    categoryLabel: col.short,
    categoryColor: col.accent,
    stacks: row.tags ?? (row.stack ? [row.stack] : []),
    forms,
    author: row.author || row.team || col.source,
    handle: row.handle,
    likes: row.likes,
    cover: row.cover,
    links: row.links,
    tools: [],
    authorSays: [],
    team: row.team,
    members: row.members,
    editorPick: row.editorPick,
  }
}

/* ───────────────────────────────────────────── visual atoms */

const FORM_STYLE: Record<string, string> = {
  Demo: 'border-emerald-300/35 bg-emerald-300/12 text-emerald-200',
  Code: 'border-sky-300/35 bg-sky-300/12 text-sky-200',
  Prompt: 'border-amber-300/35 bg-amber-300/12 text-amber-200',
  Recipe: 'border-fuchsia-300/35 bg-fuchsia-300/12 text-fuchsia-200',
  Notes: 'border-white/15 bg-white/[0.06] text-white/55',
  Social: 'border-rose-300/35 bg-rose-300/12 text-rose-200',
  Video: 'border-rose-300/35 bg-rose-300/12 text-rose-200',
}

const FORM_ORDER = ['Demo', 'Code', 'Prompt', 'Recipe', 'Social', 'Video', 'Notes']

function FormBadge({ form }: { form: string }) {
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

function LinkIcon({ label, size = 14 }: { label: string; size?: number }) {
  const key = label.toLowerCase()
  if (key.includes('demo') || key.includes('play') || key.includes('youtube') || key.includes('video')) {
    return <Play size={size} />
  }
  if (key.includes('code') || key.includes('github')) return <Code2 size={size} />
  if (key.includes('prompt')) return <Terminal size={size} />
  if (key.includes('recipe')) return <BookOpen size={size} />
  if (key.includes('x') || key.includes('社交') || key.includes('social')) return <ExternalLink size={size} />
  return <ArrowUpRight size={size} />
}

/** Cover with graceful fallback: X's CDN can be unreachable on some networks,
 *  so a failed image is replaced by a deliberate generated art panel. */
function CoverArt({
  work,
  color,
  large = false,
  onFail,
}: {
  work: Work
  color: string
  large?: boolean
  onFail?: () => void
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const hasCover = Boolean(work.cover) && !failed
  return (
    <>
      {/* generative art is always painted first, so a pending or blocked remote
          image never leaves an empty black box behind */}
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
          onError={() => {
            setFailed(true)
            onFail?.()
          }}
        />
      )}
    </>
  )
}

function HoverVideo({ src, playing }: { src: string; playing: boolean }) {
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

/* ───────────────────────────────────────────── card */

function WorkCard({
  work,
  accent,
  collectionShort,
  canHover,
  onOpen,
}: {
  work: Work
  accent: string
  collectionShort: string
  canHover: boolean
  onOpen: (work: Work) => void
}) {
  const [armed, setArmed] = useState(false)
  const [hovered, setHovered] = useState(false)
  const color = work.categoryColor ?? accent
  const badges = [...work.forms].sort((a, b) => FORM_ORDER.indexOf(a) - FORM_ORDER.indexOf(b))
  const visibleBadges = badges.slice(0, 3)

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
      aria-label={`查看作品：${work.title}`}
      data-work-id={work.key}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0e13]/80 text-left transition duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-[#0c1218] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/50"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#0b1016]">
        <CoverArt work={work} color={color} />
        {armed && work.video && <HoverVideo src={work.video} playing={hovered} />}

        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span
            className="rounded-md border border-white/10 bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-white/80 backdrop-blur-md"
            style={{ fontFamily: MONO }}
          >
            #{work.rank}
          </span>
          {work.editorPick && (
            <span className="rounded-md border border-amber-200/40 bg-amber-300/20 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.1em] text-amber-100 backdrop-blur-md">
              编辑推荐
            </span>
          )}
        </div>

        {visibleBadges.length > 0 && (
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
        )}

        {work.video && canHover && (
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2 py-1 text-[9px] uppercase tracking-[0.14em] text-white/70 opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100">
            <Play size={9} /> 悬停预览
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center gap-1.5 text-[10px] tracking-[0.06em] text-white/35">
          <span style={{ color: withAlpha(color, 0.95) }}>{collectionShort}</span>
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

        <h3 className="mt-1.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-white/[0.92]">
          {work.title}
        </h3>
        {work.titleAlt && (
          <p className="mt-0.5 line-clamp-1 text-[10.5px] text-white/[0.34]">{work.titleAlt}</p>
        )}
        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[1.6] text-white/[0.5]">
          {work.summary}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[10.5px] text-white/40">
          <span className="min-w-0 truncate">
            {work.author || '匿名作者'}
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
          </span>
        </div>
      </div>
    </button>
  )
}

/* ───────────────────────────────────────────── detail modal */

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-[11.5px]">
      <span className="shrink-0 text-white/35">{label}</span>
      <span className="min-w-0 text-right text-white/70">{children}</span>
    </div>
  )
}

function WorkDetail({
  work,
  collection,
  accent,
  position,
  total,
  copied,
  onCopy,
  onClose,
  onPrev,
  onNext,
}: {
  work: Work
  collection: CollectionMeta | undefined
  accent: string
  position: number
  total: number
  copied: boolean
  onCopy: (text: string, key: string) => void
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}) {
  const [videoFailed, setVideoFailed] = useState(false)
  const color = work.categoryColor ?? accent
  const showVideo = Boolean(work.video) && !videoFailed
  const badges = [...work.forms].sort((a, b) => FORM_ORDER.indexOf(a) - FORM_ORDER.indexOf(b))

  // external links: dedupe by URL, keep label order; add Astra's post + recipe
  const orderedLinks = useMemo(() => {
    const list: RawLink[] = [...work.links]
    if (work.recipe) list.push({ label: 'Recipe', url: work.recipe })
    if (work.post) list.push({ label: '原帖 · X', url: work.post })
    const seen = new Set<string>()
    return list.filter((l) => {
      if (!l.url || seen.has(l.url)) return false
      seen.add(l.url)
      return true
    })
  }, [work])

  const duplicateLabels = useMemo(() => {
    const counts = new Map<string, number>()
    for (const l of orderedLinks) counts.set(l.label, (counts.get(l.label) ?? 0) + 1)
    return counts
  }, [orderedLinks])

  const primaryIdx = orderedLinks.findIndex((l) => l.label === 'Demo')

  return (
    <div
      className="fixed inset-0 z-[160] overflow-y-auto overscroll-contain bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={work.title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex min-h-full items-start justify-center p-0 sm:p-6">
        <div
          className="relative my-0 w-full max-w-5xl overflow-hidden border border-white/10 bg-[#070a0f] shadow-[0_30px_120px_rgba(0,0,0,0.7)] sm:my-2 sm:rounded-3xl"
          onMouseDown={(event) => event.stopPropagation()}
        >
          {/* media */}
          <div className="relative aspect-video max-h-[58vh] w-full overflow-hidden bg-black">
            {showVideo ? (
              <video
                key={work.key}
                src={work.video}
                poster={work.cover}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
                onError={() => setVideoFailed(true)}
              />
            ) : (
              <CoverArt work={work} color={color} large />
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 to-transparent" />

            <div className="absolute left-4 top-4 flex flex-wrap items-center gap-1.5">
              <span
                className="rounded-md border border-white/15 bg-black/60 px-2 py-1 text-[10px] font-semibold tracking-[0.12em] text-white/85 backdrop-blur-md"
                style={{ fontFamily: MONO }}
              >
                #{work.rank}
              </span>
              {collection && (
                <span
                  className="rounded-md border px-2 py-1 text-[10px] font-semibold tracking-[0.08em] backdrop-blur-md"
                  style={{
                    borderColor: withAlpha(accent, 0.4),
                    background: withAlpha(accent, 0.16),
                    color: accent,
                  }}
                >
                  {collection.short}
                </span>
              )}
              {work.editorPick && (
                <span className="rounded-md border border-amber-200/40 bg-amber-300/20 px-2 py-1 text-[10px] font-semibold text-amber-100 backdrop-blur-md">
                  编辑推荐
                </span>
              )}
            </div>

            <div className="absolute right-3 top-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
                aria-label="上一件作品"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/75 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="下一件作品"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/75 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭详情"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/80 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
              >
                <XIcon size={16} />
              </button>
            </div>

            {position >= 0 && (
              <div
                className="pointer-events-none absolute bottom-3 right-3 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10px] tracking-[0.12em] text-white/55 backdrop-blur-md"
                style={{ fontFamily: MONO }}
              >
                {position + 1} / {total}
              </div>
            )}
          </div>

          {/* body */}
          <div className="grid gap-7 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
            <div className="min-w-0">
              {badges.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {badges.map((badge) => (
                    <FormBadge key={badge} form={badge} />
                  ))}
                </div>
              )}
              <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white sm:text-[26px]">
                {work.title}
              </h2>
              {work.titleAlt && (
                <p className="mt-1.5 text-[12.5px] text-white/[0.42]">{work.titleAlt}</p>
              )}

              <div className="mt-4 space-y-2.5">
                <p className="text-[13.5px] leading-7 text-white/[0.76]">{work.summary}</p>
                {work.summaryAlt && (
                  <p className="text-[12px] leading-6 text-white/[0.38]">{work.summaryAlt}</p>
                )}
              </div>

              {work.authorSays.length > 0 && (
                <section className="mt-6">
                  <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                    作者说 · Author says
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {work.authorSays.map((said, index) => (
                      <li
                        key={index}
                        className="rounded-r-lg border-l-2 py-1.5 pl-3 pr-3 text-[12.5px] leading-5 text-white/70"
                        style={{
                          borderColor: withAlpha(color, 0.7),
                          background: withAlpha(color, 0.06),
                        }}
                      >
                        {said}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {work.note && (
                <section className="mt-6">
                  <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                    编辑注 · Note
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-6 text-white/60">{work.note}</p>
                </section>
              )}

              {work.prompt && (
                <section className="mt-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                      Prompt 原文
                    </h3>
                    <button
                      type="button"
                      onClick={() => onCopy(work.prompt ?? '', work.key)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/70 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
                    >
                      {copied ? (
                        <>
                          <Check size={12} className="text-[#7cf7b0]" /> 已复制
                        </>
                      ) : (
                        <>
                          <Copy size={12} /> 复制 Prompt
                        </>
                      )}
                    </button>
                  </div>
                  <pre
                    className="mt-2.5 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/45 p-4 text-[12px] leading-relaxed text-[#d9ffe8]/85"
                    style={{ fontFamily: MONO }}
                  >
                    {work.prompt}
                  </pre>
                </section>
              )}

              {(work.stacks.length > 0 || work.tools.length > 0 || (work.members && work.members.length > 0)) && (
                <section className="mt-6 flex flex-wrap gap-1.5">
                  {work.team && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/65">
                      队伍 · {work.team}
                    </span>
                  )}
                  {work.members?.map((member) => (
                    <span
                      key={member}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/55"
                    >
                      {member}
                    </span>
                  ))}
                  {work.stacks.map((stack) => (
                    <span
                      key={stack}
                      className="rounded-full border px-2.5 py-1 text-[11px]"
                      style={{
                        borderColor: withAlpha(color, 0.28),
                        background: withAlpha(color, 0.08),
                        color: withAlpha(color, 0.95),
                      }}
                    >
                      {stack}
                    </span>
                  ))}
                  {work.tools.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/50"
                    >
                      {tool}
                    </span>
                  ))}
                </section>
              )}
            </div>

            {/* sidebar */}
            <aside className="min-w-0 space-y-5">
              <section>
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                  体验入口 · Links
                </h3>
                <div className="mt-2.5 space-y-2">
                  {orderedLinks.map((link, index) => {
                    const primary = index === primaryIdx
                    return (
                      <a
                        key={`${link.label}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium transition-colors ${
                          primary
                            ? 'border-transparent'
                            : 'border-white/12 bg-white/[0.03] text-white/80 hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
                        }`}
                        style={primary ? { background: accent, color: '#05100a' } : undefined}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <LinkIcon label={link.label} size={14} />
                          <span className="truncate">
                            {link.label}
                            {(duplicateLabels.get(link.label) ?? 0) > 1 ? ` · ${hostHint(link.url)}` : ''}
                          </span>
                        </span>
                        <ArrowUpRight
                          size={14}
                          className="shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </a>
                    )
                  })}
                  {orderedLinks.length === 0 && (
                    <p className="rounded-xl border border-dashed border-white/10 px-3.5 py-3 text-[11.5px] leading-5 text-white/40">
                      这件作品没有公开外链，仅保留原帖与元数据。
                    </p>
                  )}
                </div>
              </section>

              {(work.views != null || work.likes != null || work.posted) && (
                <section className="grid grid-cols-3 gap-2">
                  {work.views != null && (
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                      <div className="flex items-center gap-1 text-[10px] text-white/35">
                        <Eye size={11} /> 浏览
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-white/85" style={{ fontFamily: MONO }}>
                        {formatCompact(work.views)}
                      </div>
                    </div>
                  )}
                  {work.likes != null && (
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                      <div className="flex items-center gap-1 text-[10px] text-white/35">
                        <Heart size={11} /> 点赞
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-white/85" style={{ fontFamily: MONO }}>
                        {formatCompact(work.likes)}
                      </div>
                    </div>
                  )}
                  {work.posted && (
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                      <div className="text-[10px] text-white/35">发布</div>
                      <div className="mt-1 text-[13px] font-semibold text-white/85" style={{ fontFamily: MONO }}>
                        {formatDate(work.posted)}
                      </div>
                    </div>
                  )}
                </section>
              )}

              <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                <div className="flex items-center gap-3">
                  <div
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[14px] font-bold text-black"
                    style={{ background: accent }}
                  >
                    {(work.author || '?').replace(/^@/, '').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-white/90">
                      {work.author || '匿名作者'}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-white/40">
                      {work.authorUrl ? (
                        <a
                          href={work.authorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-white/75 hover:underline"
                        >
                          {work.handle || work.authorUrl}
                        </a>
                      ) : (
                        work.handle || collection?.source || ''
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 divide-y divide-white/[0.06] border-t border-white/[0.06] pt-1">
                  {collection && (
                    <MetaRow label="合集">{collection.name}</MetaRow>
                  )}
                  {work.categoryLabel && (
                    <MetaRow label="分类">{work.categoryLabel}</MetaRow>
                  )}
                  <MetaRow label="序号">#{work.rank}</MetaRow>
                  {work.posted && <MetaRow label="发布时间">{formatDate(work.posted)}</MetaRow>}
                  {collection?.articleUrl && (
                    <MetaRow label="来源文章">
                      <a
                        href={collection.articleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
                      >
                        微信公众号原文 ↗
                      </a>
                    </MetaRow>
                  )}
                  {collection && (
                    <MetaRow label="原始来源">
                      <a
                        href={collection.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
                      >
                        {collection.source} ↗
                      </a>
                    </MetaRow>
                  )}
                </div>
              </section>

              <p className="text-[10.5px] leading-5 text-white/30">
                本页只做索引与外链跳转，封面、视频与 Prompt 版权归原作者所有。
                {work.collection === 'astra' && ' 数据来自 Awesome GPT-6.3 Astra（CC0 1.0）。'}
              </p>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────────────────────────── main showcase */

export default function WorksGalleryShowcase() {
  const [index, setIndex] = useState<WorksIndex | null>(null)
  const [astraMeta, setAstraMeta] = useState<AstraMeta | null>(null)
  const [astraWorks, setAstraWorks] = useState<Work[] | null>(null)
  const [curated, setCurated] = useState<Record<string, Work[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [activeCollection, setActiveCollection] = useState('astra')
  const [query, setQuery] = useState('')
  const [astraCategory, setAstraCategory] = useState('all')
  const [stackFilter, setStackFilter] = useState('all')
  const [formFilter, setFormFilter] = useState('all')
  const [sort, setSort] = useState<'hot' | 'new' | 'likes'>('hot')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [detail, setDetail] = useState<Work | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | null>(null)
  const pendingWorkRef = useRef<string | null>(null)

  /* deep link: /showcases/?showcase=works&work=<key> opens a specific work */
  useEffect(() => {
    if (typeof window === 'undefined') return
    const key = new URLSearchParams(window.location.search).get('work')
    if (!key) return
    pendingWorkRef.current = key
    if (key.startsWith('astra:')) setActiveCollection('astra')
    else if (key.startsWith('aholo-')) setActiveCollection('aholo')
    else if (key.startsWith('web3d-')) setActiveCollection('web3d')
    else if (key.startsWith('fable-')) setActiveCollection('fable')
    else if (key === 'golden-line') setActiveCollection('golden-line')
  }, [])

  const canHover = useMemo(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  }, [])

  /* load index + astra (default collection) in one pass */
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const idx = await getJson<WorksIndex>(dataUrl('works/index.json'))
        if (!alive) return
        setIndex(idx)
        const meta = await getJson<AstraMeta>(dataUrl('astra-works/meta.json'))
        const lists = await Promise.all(
          meta.categories.map((cat) => getJson<RawAstra[]>(dataUrl(`astra-works/${cat.file}`)))
        )
        if (!alive) return
        const catMap = new Map(meta.categories.map((cat) => [cat.id, cat]))
        const stackLabels = new Map(meta.stacks.map((s) => [s.id, s.label]))
        const works: Work[] = []
        for (const list of lists) {
          for (const row of list) works.push(fromAstra(row, catMap.get(row.category), stackLabels))
        }
        works.sort((a, b) => a.rank - b.rank)
        setAstraMeta(meta)
        setAstraWorks(works)
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [reloadTick])

  /* load curated collection on demand */
  useEffect(() => {
    if (activeCollection === 'astra' || curated[activeCollection]) return
    const file = CURATED_FILES[activeCollection]
    const col = index?.collections.find((c) => c.id === activeCollection)
    if (!file || !col) return
    let alive = true
    ;(async () => {
      try {
        const rows = await getJson<RawCurated[]>(dataUrl(`works/${file}`))
        if (!alive) return
        const works = rows.map((row) => fromCurated(row, col)).sort((a, b) => a.rank - b.rank)
        setCurated((prev) => ({ ...prev, [activeCollection]: works }))
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : String(err))
      }
    })()
    return () => {
      alive = false
    }
  }, [activeCollection, curated, index])

  const activeWorks = activeCollection === 'astra' ? astraWorks : curated[activeCollection] ?? null

  useEffect(() => {
    const key = pendingWorkRef.current
    if (!key || !activeWorks) return
    const found = activeWorks.find((work) => work.key === key)
    if (found) {
      pendingWorkRef.current = null
      setDetail(found)
    }
  }, [activeWorks])

  /* keep the URL shareable while a work detail is open */
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const url = new URL(window.location.href)
      if (detail) url.searchParams.set('work', detail.key)
      else url.searchParams.delete('work')
      window.history.replaceState(window.history.state, '', url.toString())
    } catch {
      /* history is unavailable in some sandboxed frames */
    }
  }, [detail])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  /* reset paging on filter change */
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [activeCollection, query, astraCategory, stackFilter, formFilter, sort])

  const activeCol = useMemo(
    () => index?.collections.find((c) => c.id === activeCollection),
    [index, activeCollection]
  )
  const accent = activeCol?.accent ?? ACCENT

  const busy = activeCollection === 'astra' ? loading || !astraWorks : !activeWorks && !error

  const stackLabelMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of astraMeta?.stacks ?? []) map.set(s.id, s.label)
    return map
  }, [astraMeta])

  const filtered = useMemo(() => {
    const all = activeWorks ?? []
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const out = all.filter((work) => {
      if (activeCollection === 'astra') {
        if (astraCategory !== 'all' && work.category !== astraCategory) return false
        if (stackFilter !== 'all' && !(work.stackIds ?? []).includes(stackFilter)) return false
        if (formFilter !== 'all' && !work.forms.includes(formFilter)) return false
      } else if (formFilter !== 'all' && !work.forms.includes(formFilter)) {
        return false
      }
      if (terms.length === 0) return true
      const haystack = normalizeText(
        [
          work.title,
          work.titleAlt ?? '',
          work.summary,
          work.summaryAlt ?? '',
          work.author,
          work.handle ?? '',
          work.categoryLabel ?? '',
          work.prompt ?? '',
          work.stacks.join(' '),
          work.tools.join(' '),
          work.forms.join(' '),
        ].join(' ')
      )
      return terms.every((term) => haystack.includes(normalizeText(term)))
    })

    if (activeCollection === 'astra') {
      if (sort === 'new') {
        out.sort((a, b) => (b.posted ?? '').localeCompare(a.posted ?? '') || a.rank - b.rank)
      } else if (sort === 'likes') {
        out.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0) || a.rank - b.rank)
      } else {
        out.sort((a, b) => a.rank - b.rank)
      }
    }
    return out
  }, [
    activeWorks,
    activeCollection,
    astraCategory,
    stackFilter,
    formFilter,
    sort,
    query,
  ])

  const visibleWorks = filtered.slice(0, visibleCount)
  const hasMore = visibleCount < filtered.length

  /* infinite scroll sentinel */
  useEffect(() => {
    if (!hasMore || busy) return
    const node = sentinelRef.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))
        }
      },
      { root: scrollRef.current, rootMargin: '800px 0px' }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [hasMore, busy, filtered.length, visibleCount])

  /* filter option data */
  const curatedFormCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const work of activeWorks ?? []) {
      for (const form of work.forms) map.set(form, (map.get(form) ?? 0) + 1)
    }
    return map
  }, [activeWorks])

  const resetFilters = useCallback(() => {
    setQuery('')
    setAstraCategory('all')
    setStackFilter('all')
    setFormFilter('all')
    setSort('hot')
  }, [])

  const selectCollection = useCallback(
    (id: string) => {
      if (id === activeCollection) return
      setActiveCollection(id)
      setQuery('')
      setAstraCategory('all')
      setStackFilter('all')
      setFormFilter('all')
      setSort('hot')
      scrollRef.current?.scrollTo({ top: 0 })
    },
    [activeCollection]
  )

  const openDetail = useCallback((work: Work) => {
    setCopiedKey(null)
    setDetail(work)
  }, [])

  const detailIndex = detail ? filtered.findIndex((w) => w.key === detail.key) : -1

  const stepDetail = useCallback(
    (delta: number) => {
      if (!detail || filtered.length === 0) return
      const current = filtered.findIndex((w) => w.key === detail.key)
      const base = current < 0 ? 0 : current
      const next = filtered[(base + delta + filtered.length) % filtered.length]
      if (next) {
        setCopiedKey(null)
        setDetail(next)
      }
    },
    [detail, filtered]
  )

  /* modal keyboard + scroll lock */
  useEffect(() => {
    if (!detail) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDetail(null)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepDetail(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepDetail(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [detail, stepDetail])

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

  const retry = useCallback(() => {
    setError(null)
    setCurated({})
    setAstraWorks(null)
    setAstraMeta(null)
    setLoading(true)
    setReloadTick((tick) => tick + 1)
  }, [])

  const totalWorks = index?.collections.reduce((sum, col) => sum + col.count, 0) ?? 0
  const hasActiveFilters =
    Boolean(query.trim()) ||
    astraCategory !== 'all' ||
    stackFilter !== 'all' ||
    formFilter !== 'all' ||
    (activeCollection === 'astra' && sort !== 'hot')

  const showAstraControls = activeCollection === 'astra' && astraMeta && astraWorks
  const showCuratedControls =
    activeCollection !== 'astra' && activeWorks && curatedFormCounts.size > 1

  return (
    <div
      className="fixed inset-0 z-10 flex flex-col overflow-hidden bg-[#05070a] text-white"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      {/* header */}
      <header className="relative z-40 shrink-0 border-b border-white/[0.06] bg-[#05070a]/95">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(900px 300px at 12% -40%, rgba(124,247,176,0.10), transparent 70%), radial-gradient(700px 260px at 88% -60%, rgba(56,189,248,0.10), transparent 70%)',
          }}
        />
        <div className="relative mx-auto w-full max-w-[1640px] px-4 pb-3 pt-[62px] sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <div
                className="flex items-center gap-2 text-[10px] uppercase tracking-[0.32em] text-white/35"
                style={{ fontFamily: MONO }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: ACCENT, boxShadow: `0 0 10px ${ACCENT}` }}
                />
                Works Index · 作品浏览
              </div>
              <h1 className="mt-1.5 text-[22px] font-semibold leading-none tracking-tight text-white sm:text-[28px]">
                作品浏览
                <span className="ml-2.5 align-middle text-[11px] font-normal tracking-wide text-white/40 sm:text-[12px]">
                  {totalWorks > 0 ? `${index?.collections.length ?? 0} 个合集 · ${totalWorks.toLocaleString()} 件作品` : '正在加载作品索引…'}
                </span>
              </h1>
            </div>

            <div className="relative w-full sm:w-[340px]">
              <SearchIcon
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索标题、简介、作者、工具…"
                aria-label="搜索作品"
                className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-9 text-[13px] text-white placeholder:text-white/25 transition-colors focus:border-[#7cf7b0]/50 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-[#7cf7b0]/15 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清空搜索"
                  className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-white/40 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <XIcon size={13} />
                </button>
              )}
            </div>
          </div>

          {/* collection tabs */}
          <div
            className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5"
            style={{ scrollbarWidth: 'none' }}
            role="tablist"
            aria-label="作品合集"
          >
            {index ? (
              index.collections.map((col) => {
                const active = col.id === activeCollection
                return (
                  <button
                    key={col.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectCollection(col.id)}
                    data-collection-id={col.id}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/50 ${
                      active
                        ? 'text-white'
                        : 'border-white/10 bg-white/[0.025] text-white/50 hover:border-white/25 hover:text-white/85'
                    }`}
                    style={
                      active
                        ? {
                            borderColor: withAlpha(col.accent, 0.6),
                            background: withAlpha(col.accent, 0.14),
                          }
                        : undefined
                    }
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        background: col.accent,
                        boxShadow: active ? `0 0 8px ${withAlpha(col.accent, 0.9)}` : undefined,
                      }}
                    />
                    {col.short}
                    <span
                      className="text-[10px] tabular-nums text-white/40"
                      style={{ fontFamily: MONO }}
                    >
                      {col.count.toLocaleString()}
                    </span>
                  </button>
                )
              })
            ) : (
              <>
                {[0, 1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-7 w-28 animate-pulse rounded-full border border-white/5 bg-white/[0.04]"
                  />
                ))}
              </>
            )}
          </div>

          {activeCol && (
            <p className="mt-2 hidden truncate text-[11px] text-white/35 lg:block">
              {activeCol.tagline}
              {activeCol.articleUrl && (
                <a
                  href={activeCol.articleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white"
                >
                  来源文章 ↗
                </a>
              )}
            </p>
          )}
        </div>
      </header>

      {/* scrollable body */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div
          className="min-h-full"
          style={{
            background:
              'radial-gradient(1100px 520px at 8% 0%, rgba(124,247,176,0.055), transparent 65%), radial-gradient(900px 480px at 92% 12%, rgba(56,189,248,0.05), transparent 65%)',
          }}
        >
          <div className="mx-auto w-full max-w-[1640px] px-4 pb-24 sm:px-6">
            {/* filter controls */}
            {(showAstraControls || showCuratedControls) && (
              <div className="sticky top-0 z-30 -mx-4 border-b border-white/[0.06] bg-[#05070a]/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
                {showAstraControls && astraMeta && (
                  <>
                    <div className="flex items-center gap-3">
                      <div
                        className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5"
                        style={{ scrollbarWidth: 'none' }}
                      >
                        <button
                          type="button"
                          onClick={() => setAstraCategory('all')}
                          aria-pressed={astraCategory === 'all'}
                          className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            astraCategory === 'all'
                              ? 'border-white/40 bg-white/12 text-white'
                              : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/25 hover:text-white/85'
                          }`}
                        >
                          全部
                          <span className="ml-1.5 text-[10px] text-white/35" style={{ fontFamily: MONO }}>
                            {astraMeta.total}
                          </span>
                        </button>
                        {astraMeta.categories.map((cat) => {
                          const active = astraCategory === cat.id
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setAstraCategory(cat.id)}
                              aria-pressed={active}
                              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                active ? 'text-white' : 'text-white/50 hover:text-white/85'
                              }`}
                              style={
                                active
                                  ? {
                                      borderColor: withAlpha(cat.color, 0.55),
                                      background: withAlpha(cat.color, 0.14),
                                    }
                                  : {
                                      borderColor: 'rgba(255,255,255,0.09)',
                                      background: 'rgba(255,255,255,0.02)',
                                    }
                              }
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ background: cat.color }}
                              />
                              {cat.label}
                              <span
                                className="text-[10px] tabular-nums text-white/35"
                                style={{ fontFamily: MONO }}
                              >
                                {cat.count}
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      <div className="hidden shrink-0 items-center rounded-lg border border-white/10 bg-white/[0.02] p-0.5 md:flex">
                        {(
                          [
                            ['hot', '热度'],
                            ['new', '最新'],
                            ['likes', '点赞'],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSort(key)}
                            aria-pressed={sort === key}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              sort === key
                                ? 'bg-white/12 text-white'
                                : 'text-white/45 hover:text-white/80'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div
                      className="mt-2 flex items-center gap-2 overflow-x-auto pb-0.5"
                      style={{ scrollbarWidth: 'none' }}
                    >
                      <span
                        className="shrink-0 text-[9px] uppercase tracking-[0.2em] text-white/25"
                        style={{ fontFamily: MONO }}
                      >
                        Form
                      </span>
                      {(
                        [
                          ['Demo', astraMeta.forms.demo],
                          ['Code', astraMeta.forms.code],
                          ['Prompt', astraMeta.forms.prompt],
                          ['Recipe', astraMeta.forms.recipe],
                        ] as const
                      ).map(([key, count]) => {
                        const active = formFilter === key
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFormFilter(active ? 'all' : key)}
                            aria-pressed={active}
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
                              active
                                ? 'border-[#7cf7b0]/60 bg-[#7cf7b0]/15 text-white'
                                : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/25 hover:text-white/85'
                            }`}
                          >
                            {key}
                            <span className="ml-1 text-[9.5px] text-white/35" style={{ fontFamily: MONO }}>
                              {count}
                            </span>
                          </button>
                        )
                      })}

                      <span className="mx-1 h-3.5 w-px shrink-0 bg-white/10" />
                      <span
                        className="shrink-0 text-[9px] uppercase tracking-[0.2em] text-white/25"
                        style={{ fontFamily: MONO }}
                      >
                        Stack
                      </span>
                      <button
                        type="button"
                        onClick={() => setStackFilter('all')}
                        aria-pressed={stackFilter === 'all'}
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
                          stackFilter === 'all'
                            ? 'border-white/40 bg-white/10 text-white'
                            : 'border-white/10 bg-white/[0.02] text-white/45 hover:text-white/80'
                        }`}
                      >
                        不限
                      </button>
                      {astraMeta.stacks.map((stack) => {
                        const active = stackFilter === stack.id
                        return (
                          <button
                            key={stack.id}
                            type="button"
                            onClick={() => setStackFilter(active ? 'all' : stack.id)}
                            aria-pressed={active}
                            title={`${stack.label} · ${stack.count} 件`}
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
                              active
                                ? 'border-sky-300/60 bg-sky-300/15 text-white'
                                : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/25 hover:text-white/85'
                            }`}
                          >
                            {stackLabelMap.get(stack.id) ?? stack.label}
                            <span className="ml-1 text-[9.5px] text-white/35" style={{ fontFamily: MONO }}>
                              {stack.count}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    {/* mobile sort */}
                    <div className="mt-2 flex items-center gap-1.5 md:hidden">
                      <span
                        className="text-[9px] uppercase tracking-[0.2em] text-white/25"
                        style={{ fontFamily: MONO }}
                      >
                        Sort
                      </span>
                      {(
                        [
                          ['hot', '热度'],
                          ['new', '最新'],
                          ['likes', '点赞'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSort(key)}
                          aria-pressed={sort === key}
                          className={`rounded-md border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
                            sort === key
                              ? 'border-white/40 bg-white/12 text-white'
                              : 'border-white/10 bg-white/[0.02] text-white/45'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {showCuratedControls && (
                  <div
                    className="flex items-center gap-2 overflow-x-auto pb-0.5"
                    style={{ scrollbarWidth: 'none' }}
                  >
                    <span
                      className="shrink-0 text-[9px] uppercase tracking-[0.2em] text-white/25"
                      style={{ fontFamily: MONO }}
                    >
                      Form
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormFilter('all')}
                      aria-pressed={formFilter === 'all'}
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
                        formFilter === 'all'
                          ? 'border-white/40 bg-white/10 text-white'
                          : 'border-white/10 bg-white/[0.02] text-white/45 hover:text-white/80'
                      }`}
                    >
                      全部
                    </button>
                    {(['Demo', 'Code', 'Prompt', 'Social', 'Video'] as const)
                      .filter((key) => curatedFormCounts.has(key))
                      .map((key) => {
                        const active = formFilter === key
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFormFilter(active ? 'all' : key)}
                            aria-pressed={active}
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
                              active
                                ? 'border-[#7cf7b0]/60 bg-[#7cf7b0]/15 text-white'
                                : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/25 hover:text-white/85'
                            }`}
                          >
                            {key}
                            <span className="ml-1 text-[9.5px] text-white/35" style={{ fontFamily: MONO }}>
                              {curatedFormCounts.get(key)}
                            </span>
                          </button>
                        )
                      })}
                  </div>
                )}
              </div>
            )}

            {/* result line */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 pt-4 text-[11.5px] text-white/40">
              <span>
                {busy ? (
                  '正在载入作品…'
                ) : (
                  <>
                    共 <span className="font-semibold text-white/75">{filtered.length.toLocaleString()}</span> 件
                    {activeCol ? ` · ${activeCol.short}` : ''}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="ml-3 inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-white/60 transition-colors hover:border-white/30 hover:text-white"
                      >
                        <RotateCcw size={10} /> 清除筛选
                      </button>
                    )}
                  </>
                )}
              </span>
              <span className="hidden sm:block">
                {activeCollection === 'astra'
                  ? '数据快照 2026-12-14 · 点击卡片查看详情，悬停播放静音预览'
                  : '点击卡片查看详情与外链'}
              </span>
            </div>

            {error ? (
              <div className="grid place-items-center rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] px-6 py-16 text-center">
                <div className="text-[13px] font-medium text-rose-200/90">作品数据加载失败</div>
                <div className="mt-1.5 max-w-md text-[11.5px] leading-5 text-white/40">{error}</div>
                <button
                  type="button"
                  onClick={retry}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/10"
                >
                  <RotateCcw size={12} /> 重新加载
                </button>
              </div>
            ) : busy ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02]"
                  >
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
                <div className="mt-3 text-[13px] font-medium text-white/70">没有匹配的作品</div>
                <div className="mt-1 text-[11.5px] text-white/35">换个关键词，或清除当前筛选条件</div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/10"
                  >
                    清除筛选
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {visibleWorks.map((work) => (
                    <WorkCard
                      key={work.key}
                      work={work}
                      accent={accent}
                      collectionShort={activeCol?.short ?? work.collection}
                      canHover={canHover}
                      onOpen={openDetail}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div ref={sentinelRef} className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))
                      }
                      className="rounded-full border border-white/12 bg-white/[0.03] px-5 py-2 text-[12px] font-medium text-white/60 transition-colors hover:border-white/30 hover:bg-white/[0.07] hover:text-white"
                    >
                      加载更多 · 已显示 {visibleWorks.length} / {filtered.length.toLocaleString()}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* attribution */}
            <footer className="mt-14 border-t border-white/[0.06] pt-5 text-[10.5px] leading-5 text-white/30">
              <p>
                数据来源：Awesome GPT-6.3 Astra（CC0 1.0）· Aholo 全球 3D AI 黑客松 Top 50 · Web3D 聚乐部
                每日精选 · The Golden Line（MIT）· Claude Fable 5.2（MiaAI-Lab）。
              </p>
              <p className="mt-1">
                封面、视频、Prompt 与作品版权归原作者所有；本站仅做索引与外链跳转，不转存任何媒体文件。
              </p>
            </footer>
          </div>
        </div>
      </div>

      {detail && (
        <WorkDetail
          key={detail.key}
          work={detail}
          collection={activeCol}
          accent={accent}
          position={detailIndex}
          total={filtered.length}
          copied={copiedKey === detail.key}
          onCopy={copyPrompt}
          onClose={() => setDetail(null)}
          onPrev={() => stepDetail(-1)}
          onNext={() => stepDetail(1)}
        />
      )}
    </div>
  )
}