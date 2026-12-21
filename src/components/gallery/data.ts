/* ═══════════════════════════════════════════════════════════════
   GALLERY DATA — work metadata model and loaders
   An outbound-link gallery indexing works from 8 sources without
   re-hosting any media:
   - Awesome GPT-6.3 Astra (CC0; 2,896 X work metadata rows split into 12 categories)
   - Aholo Global 3D AI Hackathon Top 50
   - Web3D Club Daily Top 20 (issue 28)
   - The Golden Line (StarKnightt)
   - Claude Fable 5.2 · 76 HTML studies (MiaAI-Lab)
   ═══════════════════════════════════════════════════════════════ */

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
export const ACCENT = '#7cf7b0'
export const LIVE_ACCENT = '#ff6a3d'
export const PAGE_SIZE = 48

export const dataUrl = (path: string) =>
  `${(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')}/data/${path.replace(/^\/+/, '')}`

export const assetUrl = (path?: string) => {
  if (!path) return undefined
  if (/^(https?:)?\/\/|^data:/.test(path)) return path
  return `${(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

export interface CollectionMeta {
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

export interface WorksIndex {
  updatedAt: string
  collections: CollectionMeta[]
}

export interface AstraCategory {
  id: string
  label: string
  labelEn: string
  color: string
  count: number
  file: string
}

export interface AstraMeta {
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

export interface RawLink {
  label: string
  url: string
}

export interface RawAstra {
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
  thumb?: string
  mp4: string
  links: RawLink[]
  tools: string[]
  authorSays: { zh: string; en: string }[]
  prompt: string | null
  recipe: string | null
  note: { zh: string; en: string } | null
  vs?: string[]
}

export interface RawCurated {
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
  thumb?: string
  preview?: string
  poster?: string
  links: RawLink[]
  hasPublic: boolean
  editorPick?: boolean
}

export interface Work {
  /** 'work' = indexed outbound work; 'live' = in-site interactive demo */
  kind: 'work' | 'live'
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
  /** Animated preview (WebP) captured from the running work, when available */
  preview?: string
  /** Poster still for the animated preview */
  poster?: string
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
  /** Normalised search text, precomputed once at load time */
  searchBlob: string
  /** LIVE-only fields: demo id / icon / group / keywords */
  liveId?: string
  icon?: string
  credit?: string
  keywords?: string[]
  /* ── editorial taxonomy (enriched at load time from gallery/taxonomy.json) ── */
  cat8?: string
  cat8Label?: string
  cat8Color?: string
  themes?: string[]
  lenses?: string[]
  /** T0 animated capture · T1 real static capture · T2 original video/author shot · T3 no preview */
  tier?: 'T0' | 'T1' | 'T2' | 'T3'
  qualityScore?: number
  animated?: boolean
  editorNote?: string
  editorWeek?: string
  pickLens?: string
  /** Average RGB colour of the cached preview, used as LQIP while the image loads */
  lqip?: string
  rising?: boolean
}

export interface TaxonomyCategory {
  id: string
  label: string
  color: string
}

export interface TaxonomyWork {
  kind: 'work' | 'live'
  source: string
  cat8: string
  themes: string[]
  lenses: string[]
  oldCat: string
  rank: number
  forms: string[]
  preview: boolean
  animated: boolean
  likes?: number
  posted?: string
  score: number
  editorPick?: boolean
  editorNote?: string
  pickLens?: string
  pickWeek?: string
}

export interface TaxonomyFile {
  generatedAt: string
  categories: TaxonomyCategory[]
  themes: string[]
  lenses: Array<{ id: string; label: string; sub: string }>
  works: Record<string, TaxonomyWork>
}

export interface EditorialPick {
  key: string
  note: string
  lens: string
  week: string
}

export interface EditorialFile {
  generatedAt: string
  week: string
  picks: EditorialPick[]
}

export const CURATED_FILES: Record<string, string> = {
  aholo: 'aholo-top50.json',
  web3d: 'web3d-top20.json',
  'golden-line': 'golden-line.json',
  fable: 'fable-76.json',
  'facade-crafter': 'facade-crafter.json',
  'openpixel': 'openpixel.json',
}

/** Static fallback metadata for the shared theme categories (mirrors astra meta.json) */
export const FALLBACK_CATEGORIES: AstraCategory[] = [
  { id: 'av', label: 'Audio / Video', labelEn: 'Audio / Video', color: '#f59e0b', count: 0, file: 'av.json' },
  { id: '3d', label: '3D', labelEn: '3D', color: '#34d399', count: 0, file: '3d.json' },
  { id: 'compare', label: 'Model Compare', labelEn: 'Compare', color: '#e879f9', count: 0, file: 'compare.json' },
  { id: 'games', label: 'Games', labelEn: 'Games', color: '#fb7185', count: 0, file: 'games.json' },
  { id: 'more', label: 'More Experiments', labelEn: 'More', color: '#94a3b8', count: 0, file: 'more.json' },
  { id: 'visuals', label: 'Visual Art', labelEn: 'Visuals', color: '#22d3ee', count: 0, file: 'visuals.json' },
  { id: 'agents', label: 'Agents', labelEn: 'Agents', color: '#a78bfa', count: 0, file: 'agents.json' },
  { id: 'ui', label: 'UI', labelEn: 'UI', color: '#38bdf8', count: 0, file: 'ui.json' },
  { id: 'education', label: 'Education', labelEn: 'Education', color: '#fb923c', count: 0, file: 'education.json' },
  { id: 'engineering', label: 'Engineering', labelEn: 'Engineering', color: '#2dd4bf', count: 0, file: 'engineering.json' },
  { id: 'official', label: 'Official', labelEn: 'Official', color: '#a3e635', count: 0, file: 'official.json' },
  { id: 'dataviz', label: 'Data Visualization', labelEn: 'Data Viz', color: '#818cf8', count: 0, file: 'dataviz.json' },
]

/* ───────────────────────────────────────────── helpers */

export function withAlpha(hex: string, alpha: number): string {
  const clean = (hex || ACCENT).replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = Number.parseInt(full, 16)
  if (Number.isNaN(n)) return `rgba(124, 247, 176, ${alpha})`
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[\s\-_/.,·|:：()（）【】[\]"'“”‘’]+/g, '')
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`
  return value.toLocaleString('en-US')
}

export function formatDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function relativeDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days <= 45) return `${days}d ago`
  return formatDate(iso)
}

export function hostHint(url: string): string {
  try {
    const u = new URL(url)
    const tail = u.pathname === '/' ? '' : u.pathname
    return `${u.hostname.replace(/^www\./, '')}${tail}`.slice(0, 46)
  } catch {
    return url.slice(0, 46)
  }
}

function blobOf(parts: (string | undefined | null)[]): string {
  return normalizeText(parts.filter(Boolean).join(' '))
}

/* ───────────────────────────────────────────── normalisers */

export function fromAstra(
  row: RawAstra,
  cat: AstraCategory | undefined,
  stackLabels: Map<string, string>
): Work {
  const forms = row.shares
    .filter((s) => ['demo', 'code', 'prompt', 'recipe', 'notes'].includes(s))
    .map((s) => s[0].toUpperCase() + s.slice(1))
  const stacks = row.stack.map((id) => stackLabels.get(id) ?? id)
  const work: Work = {
    kind: 'work',
    key: `astra:${row.id}`,
    collection: 'astra',
    rank: row.rank,
    title: row.title.en || row.title.zh,
    titleAlt: undefined,
    summary: row.what.en || row.what.zh,
    summaryAlt: undefined,
    category: row.category,
    categoryLabel: cat?.label ?? row.category,
    categoryColor: cat?.color,
    stackIds: row.stack,
    stacks,
    forms,
    author: row.author?.name ?? '',
    handle: row.author?.handle || undefined,
    authorUrl: row.author?.url || undefined,
    post: row.post || undefined,
    posted: row.posted || undefined,
    views: row.views,
    likes: row.likes,
    cover: row.thumb !== undefined ? assetUrl(row.thumb) : assetUrl(row.cover),
    video: row.mp4 || undefined,
    links: row.links ?? [],
    tools: row.tools ?? [],
    authorSays: (row.authorSays ?? []).map((s) => s.en || s.zh).filter(Boolean),
    note: row.note ? row.note.en || row.note.zh : undefined,
    prompt: row.prompt ?? undefined,
    recipe: row.recipe ?? undefined,
    editorPick: false,
    searchBlob: '',
  }
  work.searchBlob = blobOf([
    work.title,
    work.titleAlt,
    work.summary,
    work.summaryAlt,
    work.author,
    work.handle,
    work.categoryLabel,
    cat?.labelEn,
    work.prompt,
    work.stacks.join(' '),
    work.tools.join(' '),
    work.forms.join(' '),
    'astra',
    'works',
    'work',
    'project',
  ])
  return work
}

export function fromCurated(row: RawCurated, col: CollectionMeta): Work {
  const formKeys = ['Live', 'Demo', 'Code', 'Prompt', 'Recipe', 'Social', 'Video']
  const forms = Array.from(
    new Set(
      row.links
        .map((l) => l.label)
        .filter((label) => formKeys.includes(label))
    )
  )
  const stacks = row.tags ?? (row.stack ? [row.stack] : [])
  const work: Work = {
    kind: 'work',
    key: row.uid,
    collection: col.id,
    rank: row.rank,
    title: row.title,
    summary: row.summary,
    categoryLabel: col.short,
    categoryColor: col.accent,
    stacks,
    forms,
    author: row.author || row.team || col.source,
    handle: row.handle,
    likes: row.likes,
    cover: row.thumb !== undefined ? assetUrl(row.thumb) : assetUrl(row.cover),
    preview: assetUrl(row.preview),
    poster: assetUrl(row.poster),
    links: row.links,
    tools: [],
    authorSays: [],
    team: row.team,
    members: row.members,
    editorPick: row.editorPick,
    searchBlob: '',
  }
  work.searchBlob = blobOf([
    work.title,
    work.summary,
    work.author,
    work.handle,
    work.categoryLabel,
    work.team,
    work.members?.join(' '),
    stacks.join(' '),
    work.forms.join(' '),
    col.name,
    col.short,
    col.source,
    'works',
    'work',
    'project',
  ])
  return work
}

/* ───────────────────────────────────────────── loaders */

export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url.split('/data/')[1] ?? url} → HTTP ${res.status}`)
  return (await res.json()) as T
}

export interface GalleryData {
  index: WorksIndex
  astraMeta: AstraMeta
  astraWorks: Work[]
  curated: Work[]
  taxonomy: TaxonomyFile
  editorial: EditorialFile
  colors: Record<string, string>
  categoryMap: Map<string, TaxonomyCategory>
  taxonomyMap: Map<string, TaxonomyWork>
}

/** Load all sources in one pass: index + astra meta + 12 category files + 4 curated collections + gallery taxonomy (~3.2MB) */
export async function loadGalleryData(): Promise<GalleryData> {
  const [index, astraMeta, taxonomy, editorial, colors] = await Promise.all([
    getJson<WorksIndex>(dataUrl('works/index.json')),
    getJson<AstraMeta>(dataUrl('astra-works/meta.json')),
    getJson<TaxonomyFile>(dataUrl('gallery/taxonomy.json')),
    getJson<EditorialFile>(dataUrl('gallery/editorial.json')),
    getJson<Record<string, string>>(dataUrl('gallery/colors.json')),
  ])

  const catMap = new Map(astraMeta.categories.map((cat) => [cat.id, cat]))
  const stackLabels = new Map(astraMeta.stacks.map((s) => [s.id, s.label]))

  const curatedCols = index.collections.filter((c) => CURATED_FILES[c.id])

  const [astraLists, curatedLists] = await Promise.all([
    Promise.all(
      astraMeta.categories.map((cat) => getJson<RawAstra[]>(dataUrl(`astra-works/${cat.file}`)))
    ),
    Promise.all(
      curatedCols.map((col) => getJson<RawCurated[]>(dataUrl(`works/${CURATED_FILES[col.id]}`)))
    ),
  ])

  const astraWorks: Work[] = []
  for (const list of astraLists) {
    for (const row of list) astraWorks.push(fromAstra(row, catMap.get(row.category), stackLabels))
  }
  astraWorks.sort((a, b) => a.rank - b.rank)

  const curated: Work[] = []
  curatedCols.forEach((col, i) => {
    const rows = curatedLists[i].map((row) => fromCurated(row, col))
    rows.sort((a, b) => a.rank - b.rank)
    curated.push(...rows)
  })

  const categoryMap = new Map(taxonomy.categories.map((c) => [c.id, c]))
  const taxonomyMap = new Map(Object.entries(taxonomy.works))
  return { index, astraMeta, astraWorks, curated, taxonomy, editorial, colors, categoryMap, taxonomyMap }
}

/* ───────────────────────────────────────────── editorial enrichment */

export function hasPreviewImage(w: Work): boolean {
  return Boolean(w.preview || w.cover)
}

export function enrichWorks(works: Work[], data: GalleryData): Work[] {
  const { taxonomyMap, categoryMap, colors } = data

  for (const w of works) {
    const tx = taxonomyMap.get(w.key)
    const cat = tx ? categoryMap.get(tx.cat8) : undefined
    w.cat8 = tx?.cat8 ?? cat?.id ?? 'visuals'
    w.cat8Label = categoryMap.get(w.cat8)?.label ?? cat?.label ?? 'Visual Art & Image'
    w.cat8Color = categoryMap.get(w.cat8)?.color ?? cat?.color ?? ACCENT
    w.themes = tx?.themes ?? ['Experimental']
    w.lenses = tx?.lenses ?? ['explore']
    w.animated = Boolean(w.preview)
    w.tier = w.preview ? 'T0' : w.cover ? 'T1' : w.video ? 'T2' : 'T3'
    w.qualityScore = tx?.score ?? 0
    w.editorNote = tx?.editorNote
    w.editorWeek = tx?.pickWeek
    w.pickLens = tx?.pickLens
    if (tx?.editorPick) w.editorPick = true
    const rel = w.cover ? w.cover.split('/thumbs/')[1] : undefined
    if (rel) w.lqip = colors[`thumbs/${rel}`]
    // append taxonomy words to the search blob so category + theme searches work
    w.searchBlob = blobOf([
      w.searchBlob,
      w.cat8Label,
      (w.themes ?? []).join(' '),
      w.animated ? 'animated moving video' : '',
      w.tier === 'T3' ? 'no preview' : 'preview ready',
    ])
  }
  return works
}

/* ───────────────────────────────────────────── search + editorial helpers */

const SEARCH_SYNONYMS: Record<string, string[]> = {
  '3d': ['webgl', 'threejs', 'three.js', 'webgpu', 'spatial', 'glsl'],
  webgl: ['3d', 'threejs', 'three.js', 'shader'],
  threejs: ['3d', 'three.js', 'webgl', 'webgpu'],
  agent: ['agents', 'workflow', 'mcp', 'automation', 'agentic'],
  agents: ['agent', 'workflow', 'mcp', 'automation'],
  video: ['motion', 'animation', 'film', 'clip'],
  motion: ['video', 'animation', 'film', 'kinetic'],
  game: ['games', 'playable', 'gameplay', 'arcade'],
  games: ['game', 'playable', 'gameplay', 'arcade'],
  ui: ['interface', 'web', 'design system', 'component'],
  web: ['website', 'ui', 'landing', 'interface'],
  ai: ['prompt', 'agent', 'generated', 'llm'],
  prompt: ['ai', 'one shot', 'generated', 'llm'],
  music: ['audio', 'sound', 'song', 'piano'],
  audio: ['music', 'sound', 'song', 'voice'],
  data: ['dataviz', 'chart', 'visualization', 'map'],
  shader: ['glsl', 'webgl', 'webgpu', 'threejs'],
  animated: ['preview', 'animation', 'moving'],
}

/** Split raw query into normalised terms, preserving synonym expansion per term. */
export function queryTermGroups(query: string): string[][] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => {
      const base = normalizeText(term)
      const extra = SEARCH_SYNONYMS[base] ?? []
      return Array.from(new Set([base, ...extra.map(normalizeText)].filter(Boolean)))
    })
    .filter((group) => group.length > 0)
}

export function matchesTerms(work: Work, groups: string[][]): boolean {
  if (groups.length === 0) return true
  return groups.every((group) => group.some((term) => work.searchBlob.includes(term)))
}

/**
 * Pick the weekly Editor's Picks set with diversity constraints:
 * max 2 per source, max 3 per top-level category, max 1 per author.
 * A soft second pass fills the remaining slots when a source has only one eligible work.
 */
export function selectWeeklyPicks(
  editorial: EditorialFile,
  byKey: Map<string, Work>,
  limit = 12
): Work[] {
  const picked: Work[] = []
  const pickedKeys = new Set<string>()
  const sourceCount = new Map<string, number>()
  const catCount = new Map<string, number>()
  const authorCount = new Map<string, number>()
  const candidates = editorial.picks
    .map((p) => byKey.get(p.key))
    .filter((w): w is Work => Boolean(w))

  const tryAdd = (w: Work, sourceCap: number) => {
    if (picked.length >= limit || pickedKeys.has(w.key)) return false
    const src = w.collection
    const cat = w.cat8 ?? 'visuals'
    const author = (w.author || w.key).toLowerCase()
    if ((sourceCount.get(src) ?? 0) >= sourceCap) return false
    if ((catCount.get(cat) ?? 0) >= 3) return false
    if ((authorCount.get(author) ?? 0) >= 1) return false
    picked.push(w)
    pickedKeys.add(w.key)
    sourceCount.set(src, (sourceCount.get(src) ?? 0) + 1)
    catCount.set(cat, (catCount.get(cat) ?? 0) + 1)
    authorCount.set(author, (authorCount.get(author) ?? 0) + 1)
    return true
  }

  for (const w of candidates) tryAdd(w, 2)
  for (const w of candidates) tryAdd(w, 99)
  for (const w of candidates) if (picked.length < limit && !pickedKeys.has(w.key)) { picked.push(w); pickedKeys.add(w.key) }
  return picked
}

export function pickCatalog(work: Work): Array<{ label: string; value: string }> {
  const out: Array<{ label: string; value: string }> = []
  out.push({ label: 'Medium', value: work.collection === 'live' ? 'Runnable Live Demo' : work.collection === 'astra' ? 'Astra Community Index' : work.collection === 'fable' ? 'Claude Fable HTML Study' : work.collection === 'aholo' ? 'Aholo Hackathon Pick' : work.collection === 'web3d' ? 'Web3D Club Daily' : work.collection === 'openpixel' ? 'OpenPixel Pixel Art' : work.collection === 'facade-crafter' ? 'Facade Crafter Studio' : 'The Golden Line' })
  if (work.preview) out.push({ label: 'Preview', value: 'Animated WebP capture (loops in view)' })
  else if (work.cover) out.push({ label: 'Preview', value: 'Cached original screenshot' })
  else out.push({ label: 'Preview', value: 'No local preview — opens at source' })
  if (work.forms.length > 0) out.push({ label: 'Artifacts', value: work.forms.join(' · ') })
  if (work.stacks.length > 0) out.push({ label: 'Stack', value: work.stacks.slice(0, 4).join(' · ') })
  if (work.tools.length > 0) out.push({ label: 'Tools', value: work.tools.slice(0, 4).join(' · ') })
  return out
}