#!/usr/bin/env node
/**
 * sync-astra-works.mjs — mirrors the CC0 catalogue from
 * flowith-ai/awesome-gpt-6.3-astra into static files the portal can serve.
 *
 *   node scripts/sync-astra-works.mjs                 # fetch latest from GitHub
 *   node scripts/sync-astra-works.mjs --source <file> # use a local cases.jsonl
 *   node scripts/sync-astra-works.mjs --check         # exit 1 if upstream differs
 *
 * The upstream repo is a metadata index only. We do NOT copy covers or videos:
 * every item keeps its original X post, cover and mp4 URL, and the gallery
 * hot-links them (with a graceful fallback when X's CDN is unreachable).
 * Promotional Flowith links (`makeOnFlowith`) are dropped and tracking
 * parameters are stripped from outbound links.
 *
 * Output (public/data/astra-works/):
 *   meta.json            catalogue stats, categories, stacks, source commit
 *   <category>.json      items for that category, sorted by upstream rank
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT_DIR = path.join(ROOT, 'public', 'data', 'astra-works')

const REPO = 'flowith-ai/awesome-gpt-6.3-astra'
const REPO_URL = `https://github.com/${REPO}`
const RAW_CASES = `https://raw.githubusercontent.com/${REPO}/main/data/cases.jsonl`

const CATEGORY_META = [
  { id: '3d', label: '3D 建模', labelEn: '3D', color: '#34d399' },
  { id: 'av', label: '音视频', labelEn: 'Audio / Video', color: '#f59e0b' },
  { id: 'compare', label: '模型对比', labelEn: 'Compare', color: '#e879f9' },
  { id: 'games', label: '游戏', labelEn: 'Games', color: '#fb7185' },
  { id: 'more', label: '更多实验', labelEn: 'More', color: '#94a3b8' },
  { id: 'visuals', label: '视觉艺术', labelEn: 'Visuals', color: '#22d3ee' },
  { id: 'agents', label: '智能体', labelEn: 'Agents', color: '#a78bfa' },
  { id: 'ui', label: '界面', labelEn: 'UI', color: '#38bdf8' },
  { id: 'education', label: '教育', labelEn: 'Education', color: '#fb923c' },
  { id: 'engineering', label: '工程', labelEn: 'Engineering', color: '#2dd4bf' },
  { id: 'official', label: '官方', labelEn: 'Official', color: '#a3e635' },
  { id: 'dataviz', label: '数据可视化', labelEn: 'Data Viz', color: '#818cf8' },
]

const STACK_LABELS = {
  blender: 'Blender',
  'media-ai': 'Media AI',
  threejs: 'Three.js',
  codex: 'Codex',
  native: 'Native',
  gpu: 'GPU',
  python: 'Python',
  engines: 'Engines',
  web: 'Web',
  'code-video': 'Code Video',
}

const TRACKING_PARAMS = new Set([
  'irpid',
  'im_ref',
  'sharedid',
  'irgwc',
  'afsrc',
  'ref_src',
  'ref_url',
])
const X_HOSTS = /(^|\.)(x|twitter)\.com$/i

/** Strip campaign / affiliate tracking without touching functional params. */
function cleanUrl(raw) {
  if (!raw) return ''
  try {
    const url = new URL(raw)
    for (const key of [...url.searchParams.keys()]) {
      const lower = key.toLowerCase()
      if (lower.startsWith('utm_') || TRACKING_PARAMS.has(lower)) {
        url.searchParams.delete(key)
      } else if (X_HOSTS.test(url.hostname) && (key === 'a' || key === 's' || key === 't')) {
        url.searchParams.delete(key)
      }
    }
    return url.toString().replace(/\?$/, '')
  } catch {
    return raw
  }
}

function compactItem(row) {
  const links = (row.links ?? [])
    .map((link) => ({ label: String(link.label ?? 'Link'), url: cleanUrl(link.url) }))
    .filter((link) => /^https?:\/\//i.test(link.url))

  // de-duplicate links that only differed by tracking params
  const seen = new Set()
  const uniqueLinks = []
  for (const link of links) {
    const key = `${link.label}|${link.url}`
    if (seen.has(key)) continue
    seen.add(key)
    uniqueLinks.push(link)
  }

  return {
    id: row.id,
    rank: row.rank,
    category: row.category,
    title: { en: row.title?.en ?? '', zh: row.title?.zh ?? row.title?.en ?? '' },
    what: { en: row.what?.en ?? '', zh: row.what?.zh ?? row.what?.en ?? '' },
    stack: row.stack ?? [],
    shares: row.shares ?? [],
    author: {
      name: row.author?.name ?? '',
      handle: row.author?.handle ?? '',
      url: cleanUrl(row.author?.url ?? ''),
    },
    post: cleanUrl(row.post ?? ''),
    posted: row.posted ?? '',
    earlyAccess: Boolean(row.earlyAccess),
    views: Number(row.views ?? 0),
    likes: Number(row.likes ?? 0),
    cover: row.cover ?? '',
    mp4: row.mp4 ?? '',
    links: uniqueLinks,
    tools: row.tools ?? [],
    authorSays: (row.authorSays ?? [])
      .map((said) => ({ zh: said.zh ?? said.en ?? '', en: said.en ?? said.zh ?? '' }))
      .filter((said) => said.zh || said.en),
    prompt: row.prompt ? String(row.prompt) : null,
    recipe: row.recipe ? String(row.recipe) : null,
    note: row.note ? { zh: row.note.zh ?? row.note.en ?? '', en: row.note.en ?? row.note.zh ?? '' } : null,
    vs: row.vs ?? [],
  }
}

async function resolveCommit() {
  if (process.argv.includes('--source')) {
    try {
      return execFileSync('git', ['-C', '/tmp/awesome-astra', 'rev-parse', 'HEAD'], {
        encoding: 'utf8',
      }).trim()
    } catch {
      return 'local'
    }
  }
  try {
    const out = execFileSync('git', ['ls-remote', REPO_URL.replace('github.com', 'github.com') + '.git', 'HEAD'], {
      encoding: 'utf8',
      timeout: 30000,
    })
    return out.split(/\s+/)[0] || 'unknown'
  } catch {
    return 'unknown'
  }
}

async function loadCases() {
  const sourceIdx = process.argv.indexOf('--source')
  if (sourceIdx !== -1) {
    const file = process.argv[sourceIdx + 1]
    if (!file) throw new Error('--source needs a path to cases.jsonl')
    return fs.readFileSync(path.resolve(file), 'utf8')
  }
  const res = await fetch(RAW_CASES, { headers: { 'user-agent': 'frontend-design-portal-sync' } })
  if (!res.ok) throw new Error(`GET ${RAW_CASES} → ${res.status}`)
  return res.text()
}

async function main() {
  const text = await loadCases()
  const rows = text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line))

  if (rows.length === 0) throw new Error('cases.jsonl is empty')

  const commit = await resolveCommit()
  const metaPath = path.join(OUT_DIR, 'meta.json')

  if (process.argv.includes('--check') && fs.existsSync(metaPath)) {
    const prev = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
    if (prev.commit === commit && prev.total === rows.length) {
      console.log(`[astra-works] up to date (${commit.slice(0, 7)}, ${rows.length} items)`)
      return
    }
    console.log(`[astra-works] upstream changed: ${prev.commit.slice(0, 7)} → ${commit.slice(0, 7)}`)
    process.exit(1)
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })
  // remove stale category files
  for (const file of fs.readdirSync(OUT_DIR)) {
    if (file.endsWith('.json')) fs.rmSync(path.join(OUT_DIR, file))
  }

  const items = rows.map(compactItem)
  const byCategory = new Map()
  for (const item of items) {
    if (!byCategory.has(item.category)) byCategory.set(item.category, [])
    byCategory.get(item.category).push(item)
  }

  const categories = CATEGORY_META.filter((meta) => byCategory.has(meta.id)).map((meta) => {
    const list = byCategory.get(meta.id).sort((a, b) => a.rank - b.rank)
    fs.writeFileSync(path.join(OUT_DIR, `${meta.id}.json`), JSON.stringify(list))
    return { ...meta, count: list.length, file: `${meta.id}.json` }
  })

  // any category upstream adds that we don't have a label for yet
  for (const [id, list] of byCategory) {
    if (categories.some((meta) => meta.id === id)) continue
    list.sort((a, b) => a.rank - b.rank)
    fs.writeFileSync(path.join(OUT_DIR, `${id}.json`), JSON.stringify(list))
    categories.push({
      id,
      label: id,
      labelEn: id,
      color: '#94a3b8',
      count: list.length,
      file: `${id}.json`,
    })
  }

  const stackCounts = new Map()
  for (const item of items) {
    for (const stack of item.stack) stackCounts.set(stack, (stackCounts.get(stack) ?? 0) + 1)
  }
  const stacks = [...stackCounts.entries()]
    .map(([id, count]) => ({ id, label: STACK_LABELS[id] ?? id, count }))
    .sort((a, b) => b.count - a.count)

  const forms = { demo: 0, code: 0, prompt: 0, recipe: 0, notes: 0 }
  for (const item of items) {
    for (const share of item.shares) {
      if (share in forms) forms[share] += 1
    }
  }

  const statsAt = rows.map((row) => row.statsAt ?? '').filter(Boolean).sort().at(-1) ?? ''

  const meta = {
    source: REPO,
    sourceUrl: REPO_URL,
    license: 'CC0-1.0',
    attribution: 'Awesome GPT-6.3 Astra (CC0)',
    commit,
    syncedAt: new Date().toISOString(),
    statsAt,
    total: items.length,
    forms,
    categories: categories.sort((a, b) => b.count - a.count),
    stacks,
  }
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n')

  const bytes = fs.readdirSync(OUT_DIR).reduce((sum, f) => sum + fs.statSync(path.join(OUT_DIR, f)).size, 0)
  console.log(
    `[astra-works] wrote ${items.length} items across ${categories.length} categories (${(bytes / 1024).toFixed(0)} KB raw) — commit ${commit.slice(0, 7)}`
  )
}

main().catch((err) => {
  console.error('[astra-works] failed:', err)
  process.exit(1)
})