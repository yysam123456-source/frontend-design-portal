#!/usr/bin/env node
/**
 * generate-works-seo-pages.mjs — build-time static pages for the Works gallery.
 *
 * Runs right after generate-seo-pages.mjs (both are hooked into vite's
 * closeBundle). It materialises the outbound works catalogue into crawlable
 * HTML so search engines can discover works without executing the SPA:
 *
 *   dist/works/index.html                     hub (all collections + 12 Astra categories)
 *   dist/works/<collection>/index.html        collection landing pages
 *   dist/works/astra/<category>/index.html    12 Astra category landing pages
 *   dist/works/<collection>/<work>/index.html detail pages for works that have
 *                                             a public link / prompt / recipe
 *   dist/sitemap-works.xml                    sitemap shard, appended to sitemap.xml
 *
 * The full 2,896-item Astra catalogue is deliberately NOT put into the
 * sitemap — only the 378 works with links/prompt/recipe plus the 124 curated
 * works with public material (502 detail pages total).
 *
 * Every detail page links to the interactive gallery via
 * /showcases/?showcase=works&work=<key>, which opens that exact work.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PUBLIC = path.join(ROOT, 'public')
const DATA = path.join(PUBLIC, 'data')
const DIST = path.join(ROOT, 'dist')
const SITE = 'https://fxlab.craftisle.com'

const log = (...a) => console.log('[works-seo]', ...a)

// ────────────────────────────────────────────────────────────── helpers

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const escJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c')

function clip(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  return s.slice(0, max - 1).replace(/[\s,;:.-]+$/, '') + '…'
}

/** Title with no ellipsis: try richer variants, then clip the base. */
function fitTitle(base, suffixes = [], max = 68) {
  const b = String(base ?? '').trim()
  for (const suffix of suffixes) {
    const candidate = suffix ? `${b} — ${suffix}` : b
    if (candidate.length <= max) return candidate
  }
  return clip(b, max)
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const slugUrl = (part) => `${SITE}/${String(part).replace(/^\/+|\/+$/g, '')}/`
const internal = (part) => `/${String(part).replace(/^\/+|\/+$/g, '')}/`

function mtimeDate(file) {
  try {
    return fs.statSync(file).mtime.toISOString().slice(0, 10)
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

// ────────────────────────────────────────────────────────────── shell

const EXTRA_CSS = `
.wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;margin-top:20px}
.wk-card{display:flex;flex-direction:column;gap:8px;padding:16px 18px;border:1px solid #e5e5e5;border-radius:14px;background:#fff;text-decoration:none;color:#0a0a0a;transition:border-color .15s,box-shadow .15s}
.wk-card:hover{border-color:#ff4d00;box-shadow:0 6px 24px rgba(255,77,0,.08)}
.wk-kicker{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#999}
.wk-card h3{margin:0;font-size:16px;line-height:1.35;font-weight:600}
.wk-card p{margin:0;font-size:13px;line-height:1.55;color:#666;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.wk-meta{font-size:12px;color:#999;margin-top:auto;padding-top:6px}
.wk-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.wk-badge{font-size:11px;padding:3px 8px;border-radius:999px;background:#f5f5f5;color:#555;border:1px solid #eee}
.wk-hero-meta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px;font-size:13px;color:#666}
.wk-panel{margin-top:22px;padding:18px 20px;border:1px solid #e5e5e5;border-radius:14px;background:#fafafa}
.wk-panel h2{margin:0 0 10px;font-size:16px}
.wk-pre{white-space:pre-wrap;word-break:break-word;margin:0;padding:16px;border:1px solid #e5e5e5;border-radius:12px;background:#fafafa;font:13px/1.65 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#333;max-height:420px;overflow:auto}
.wk-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.wk-quote{margin:10px 0 0;padding:10px 14px;border-left:3px solid #ff4d00;background:#fafafa;border-radius:0 10px 10px 0;font-size:14px;line-height:1.6;color:#333}
`

function shell({ title, description, canonical, jsonLd, body, ogImage }) {
  const og = ogImage || `${SITE}/og-image.png`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="en" href="${esc(canonical)}">
<link rel="alternate" hreflang="x-default" href="${esc(canonical)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#ff4d00">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/seo-pages.css">
<style>${EXTRA_CSS}</style>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Frontend Design Gallery">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(og)}">
${jsonLd.map((b) => `<script type="application/ld+json">${escJson(b)}</script>`).join('\n')}
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="/"><span class="dot"></span>Frontend Design Gallery</a>
    <nav class="topnav">
      <a href="/components/">Components</a>
      <a href="/categories/buttons/">Categories</a>
      <a href="/works/">Works</a>
    </nav>
  </div>
</header>
<div class="wrap">
${body}
</div>
<footer class="foot">
  <div class="wrap">
    <p>Frontend Design Gallery — open-source UI components, animations and a curated outbound gallery of AI / Web3D works. Covers, videos and prompts remain the property of their original authors.</p>
    <div class="row">
      <a href="/">Gallery home</a>
      <a href="/works/">Works gallery</a>
      <a href="https://github.com/yysam123456-source/frontend-design-portal">GitHub</a>
    </div>
  </div>
</footer>
</body>
</html>
`
}

function crumbs(items) {
  const lis = items
    .map((it) => (it.href ? `<li><a href="${it.href}">${esc(it.label)}</a></li>` : `<li>${esc(it.label)}</li>`))
    .join('')
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${lis}</ol></nav>`
}

function crumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.label,
      ...(it.href ? { item: `${SITE}${it.href}` } : {}),
    })),
  }
}

function writePage(rel, html) {
  const full = path.join(DIST, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, html, 'utf8')
}

// ────────────────────────────────────────────────────────────── load data

const worksIndex = readJson(path.join(DATA, 'works', 'index.json'))
const astraMeta = readJson(path.join(DATA, 'astra-works', 'meta.json'))
const astraRaw = astraMeta.categories.flatMap((cat) => readJson(path.join(DATA, 'astra-works', cat.file)))
const astraCatMap = new Map(astraMeta.categories.map((c) => [c.id, c]))
const stackLabels = new Map(astraMeta.stacks.map((s) => [s.id, s.label]))

const CURATED = {
  aholo: { file: 'aholo-top50.json', titlePrefix: 'Aholo Top 50' },
  web3d: { file: 'web3d-top20.json', titlePrefix: 'Web3D Daily Top 20' },
  'golden-line': { file: 'golden-line.json', titlePrefix: 'Golden Line' },
  fable: { file: 'fable-76.json', titlePrefix: 'Fable 76' },
  'facade-crafter': { file: 'facade-crafter.json', titlePrefix: 'Facade Crafter' },
  openpixel: { file: 'openpixel.json', titlePrefix: 'OpenPixel' },
}
const curatedRaw = {}
for (const [id, cfg] of Object.entries(CURATED)) {
  curatedRaw[id] = readJson(path.join(DATA, 'works', cfg.file))
}

const colMeta = Object.fromEntries(worksIndex.collections.map((c) => [c.id, c]))
/** Locally cached thumbnails win over remote originals; absolute URL for meta/JSON-LD */
const absAsset = (p) => (p ? (/^https?:\/\//.test(p) || p.startsWith('/') ? p : `${SITE}/${p.replace(/^\/+/, '')}`) : '')
const coverOf = (row) => (row.thumb !== undefined ? absAsset(row.thumb) : absAsset(row.cover ?? ''))

// unified normalized view
function normAstra(row) {
  const cat = astraCatMap.get(row.category)
  return {
    key: `astra:${row.id}`,
    collection: 'astra',
    id: row.id,
    slug: `astra/${row.id}`,
    title: row.title.en || row.title.zh,
    titleAlt: '',
    summary: row.what.en || row.what.zh,
    summaryAlt: '',
    categoryId: row.category,
    categoryLabel: cat?.label ?? row.category,
    rank: row.rank,
    author: row.author?.name ?? '',
    handle: row.author?.handle ?? '',
    authorUrl: row.author?.url ?? '',
    post: row.post ?? '',
    posted: row.posted ?? '',
    views: row.views ?? 0,
    likes: row.likes ?? 0,
    cover: coverOf(row),
    stacks: (row.stack ?? []).map((s) => stackLabels.get(s) ?? s),
    tools: row.tools ?? [],
    forms: (row.shares ?? []).map((s) => s[0].toUpperCase() + s.slice(1)),
    authorSays: (row.authorSays ?? []).map((s) => s.en || s.zh).filter(Boolean),
    prompt: row.prompt ?? '',
    note: row.note ? row.note.en || row.note.zh : '',
    links: row.links ?? [],
    recipe: row.recipe ?? '',
    rich: Boolean((row.links && row.links.length) || row.prompt || row.recipe),
  }
}

function normCurated(row, colId) {
  const col = colMeta[colId]
  const forms = [...new Set(row.links.map((l) => l.label).filter((l) => ['Live', 'Demo', 'Code', 'Prompt', 'Social', 'Video'].includes(l)))]
  return {
    key: row.uid,
    collection: colId,
    id: row.uid,
    slug: `${colId}/${row.uid}`,
    title: row.title,
    titleAlt: '',
    summary: row.summary,
    summaryAlt: '',
    rank: row.rank,
    author: row.author || row.team || col.source,
    team: row.team || '',
    members: row.members || [],
    handle: row.handle || '',
    authorUrl: '',
    post: '',
    posted: '',
    views: null,
    likes: row.likes ?? null,
    cover: coverOf(row),
    stacks: row.tags ?? (row.stack ? [row.stack] : []),
    tools: [],
    forms,
    authorSays: [],
    prompt: '',
    note: '',
    links: row.links ?? [],
    recipe: '',
    editorPick: Boolean(row.editorPick),
    rich: Boolean(row.hasPublic && row.links.length),
  }
}

const astraWorks = astraRaw.map(normAstra).sort((a, b) => a.rank - b.rank)
const curatedWorks = {
  aholo: curatedRaw.aholo.map((r) => normCurated(r, 'aholo')).sort((a, b) => a.rank - b.rank),
  web3d: curatedRaw.web3d.map((r) => normCurated(r, 'web3d')).sort((a, b) => a.rank - b.rank),
  'golden-line': curatedRaw['golden-line'].map((r) => normCurated(r, 'golden-line')),
  fable: curatedRaw.fable.map((r) => normCurated(r, 'fable')).sort((a, b) => a.rank - b.rank),
  'facade-crafter': curatedRaw['facade-crafter'].map((r) => normCurated(r, 'facade-crafter')),
  openpixel: curatedRaw.openpixel.map((r) => normCurated(r, 'openpixel')).sort((a, b) => a.rank - b.rank),
}

const workBySlug = new Map()
for (const w of astraWorks) if (w.rich) workBySlug.set(w.slug, w)
for (const list of Object.values(curatedWorks)) for (const w of list) if (w.rich) workBySlug.set(w.slug, w)

const galleryHref = (key) => `/?work=${encodeURIComponent(key)}`

log(
  `loaded ${astraWorks.length} astra (${astraWorks.filter((w) => w.rich).length} rich) + ` +
    `${Object.values(curatedWorks).reduce((n, l) => n + l.length, 0)} curated ` +
    `(${[...workBySlug.values()].filter((w) => w.collection !== 'astra').length} rich)`
)

// ────────────────────────────────────────────────────────────── cards

function workCard(w) {
  const href = w.rich ? internal(`works/${w.slug}`) : galleryHref(w.key)
  const kicker = w.collection === 'astra' ? `#${w.rank} · ${w.categoryLabel}` : `${colMeta[w.collection].short} · #${w.rank}`
  const metaBits = [w.author, w.posted ? w.posted.slice(0, 10) : '', w.views != null ? `${Number(w.views).toLocaleString('en-US')} views` : '', w.likes != null ? `${Number(w.likes).toLocaleString('en-US')} likes` : ''].filter(Boolean)
  return `<a class="wk-card" href="${esc(href)}">
  <span class="wk-kicker">${esc(kicker)}</span>
  <h3>${esc(w.title)}</h3>
  <p>${esc(w.summary)}</p>
  ${w.forms.length ? `<div class="wk-badges">${w.forms.slice(0, 5).map((f) => `<span class="wk-badge">${esc(f)}</span>`).join('')}</div>` : ''}
  <span class="wk-meta">${esc(metaBits.join(' · '))}</span>
</a>`
}

function workGrid(list) {
  return `<div class="wk-grid">\n${list.map(workCard).join('\n')}\n</div>`
}

// ────────────────────────────────────────────────────────────── work detail pages

let detailCount = 0

function detailPage(w) {
  const col = colMeta[w.collection]
  const canonical = slugUrl(`works/${w.slug}`)
  const pageTitle = fitTitle(w.title, [`${col.short} #${w.rank}`, col.short, 'Works'])
  const description = clip(w.summary || `${w.title} — ${col.name}`, 155)
  const crumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Works', href: '/works/' },
    { label: col.short, href: internal(`works/${w.collection}`) },
    ...(w.collection === 'astra'
      ? [{ label: w.categoryLabel, href: internal(`works/astra/${w.categoryId}`) }]
      : []),
    { label: clip(w.title, 48) },
  ]

  const links = []
  const seen = new Set()
  const pushLink = (label, url, primary = false) => {
    if (!url || seen.has(url)) return
    seen.add(url)
    links.push({ label, url, primary })
  }
  w.links.forEach((l, i) => pushLink(l.label, l.url, i === 0))
  if (w.recipe) pushLink('Recipe', w.recipe)
  if (w.post) pushLink('Original post on X', w.post)

  const metaRows = [
    ['Author', w.author + (w.handle ? ` (${w.handle})` : '')],
    ...(w.team ? [['Team', w.team]] : []),
    ...(w.members?.length ? [['Members', w.members.join(', ')]] : []),
    ...(w.posted ? [['Published', w.posted.slice(0, 10)]] : []),
    ...(w.views != null ? [['Views', Number(w.views).toLocaleString('en-US')]] : []),
    ...(w.likes != null ? [['Likes', Number(w.likes).toLocaleString('en-US')]] : []),
    ['Rank', `#${w.rank} in ${col.name}`],
    ...(w.collection === 'astra' ? [['Category', w.categoryLabel]] : []),
    ...(w.stacks.length ? [['Stack', w.stacks.join(', ')]] : []),
    ...(w.tools.length ? [['Tools', w.tools.join(', ')]] : []),
    ['License', w.collection === 'astra' ? 'Catalogue data CC0 1.0; media © original author' : `See ${col.source}`],
  ]

  const body = `${crumbs(crumbItems)}
<section class="hero">
  <div class="eyebrow">WORKS · ${esc(col.short.toUpperCase())} · #${w.rank}</div>
  <h1>${esc(w.title)}</h1>
  ${w.titleAlt ? `<p class="lede" style="font-size:16px">${esc(w.titleAlt)}</p>` : ''}
  <p class="lede">${esc(w.summary)}</p>
  ${w.forms.length ? `<div class="wk-badges">${w.forms.map((f) => `<span class="wk-badge">${esc(f)}</span>`).join('')}</div>` : ''}
  <div class="wk-hero-meta">
    <span>By ${esc(w.author)}${w.handle ? ` · ${esc(w.handle)}` : ''}</span>
    ${w.posted ? `<span>${esc(w.posted.slice(0, 10))}</span>` : ''}
    <span>${esc(col.name)}</span>
  </div>
  <div class="wk-links">
    <a class="btn btn-primary" href="${esc(galleryHref(w.key))}">Open in interactive gallery →</a>
    ${links.slice(0, 4).map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join('')}
  </div>
</section>

${w.summaryAlt ? `<section class="section"><h2>About this work</h2><p>${esc(w.summaryAlt)}</p></section>` : ''}

${w.authorSays.length ? `<section class="section"><h2>What the author says</h2>${w.authorSays.map((s) => `<blockquote class="wk-quote">${esc(s)}</blockquote>`).join('')}</section>` : ''}

${w.note ? `<section class="section"><h2>Note</h2><p>${esc(w.note)}</p></section>` : ''}

${w.prompt ? `<section class="section"><h2>Prompt</h2><pre class="wk-pre">${esc(w.prompt)}</pre></section>` : ''}

${links.length ? `<section class="section"><h2>Links</h2><div class="wk-panel"><ul>${links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} — ${esc(l.url)}</a></li>`).join('')}</ul></div></section>` : ''}

<section class="section"><h2>Details</h2><div class="wk-panel"><dl>${metaRows.map(([k, v]) => `<div style="display:flex;gap:16px;padding:6px 0;border-bottom:1px solid #eee"><dt style="min-width:110px;color:#999;font-size:13px">${esc(k)}</dt><dd style="margin:0;font-size:14px;color:#333">${esc(v)}</dd></div>`).join('')}</dl></div></section>

<section class="section"><h2>More from ${esc(col.name)}</h2><p><a href="${internal(`works/${w.collection}`)}">Browse all ${col.count.toLocaleString('en-US')} entries in ${esc(col.name)} →</a>${
    w.collection === 'astra' ? ` · <a href="${internal(`works/astra/${w.categoryId}`)}">More ${esc(w.categoryLabel)} works →</a>` : ''
  }</p></section>`

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: w.title,
      ...(w.titleAlt ? { alternateName: w.titleAlt } : {}),
      description: w.summary,
      url: canonical,
      ...(w.posted ? { datePublished: w.posted } : {}),
      ...(w.cover ? { image: w.cover } : {}),
      author: { '@type': 'Person', name: w.author, ...(w.authorUrl ? { url: w.authorUrl } : {}) },
      ...(w.stacks.length || w.tools.length ? { keywords: [...w.stacks, ...w.tools].join(', ') } : {}),
      isPartOf: { '@type': 'CollectionPage', name: col.name, url: slugUrl(`works/${w.collection}`) },
      ...(w.recipe || (w.collection === 'astra' ? astraMeta.sourceUrl : col.sourceUrl)
        ? { license: w.collection === 'astra' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : col.sourceUrl }
        : {}),
    },
    crumbLd(crumbItems),
  ]

  writePage(`works/${w.slug}/index.html`, shell({ title: pageTitle, description, canonical, jsonLd: ld, body, ogImage: w.cover || undefined }))
  detailCount += 1
  return { loc: canonical, lastmod: w.collection === 'astra' ? astraDate : curatedDate[w.collection] }
}

// ────────────────────────────────────────────────────────────── collection + category pages

const astraDate = mtimeDate(path.join(DATA, 'works', 'index.json'))
const curatedDate = Object.fromEntries(Object.keys(CURATED).map((id) => [id, mtimeDate(path.join(DATA, 'works', CURATED[id].file))]))

const sitemapEntries = []
const totalCurated = worksIndex.collections.reduce((n, c) => n + c.count, 0)
const collectionCount = worksIndex.collections.length
const collectionNames = worksIndex.collections.map((c) => c.short || c.name).join(', ')

// hub
{
  const canonical = slugUrl('works')
  const crumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Works' },
  ]
  const collectionCards = worksIndex.collections
    .map(
      (c) => `<a class="wk-card" href="${internal(`works/${c.id}`)}">
  <span class="wk-kicker">Collection · ${c.count.toLocaleString('en-US')} works</span>
  <h3>${esc(c.name)}</h3>
  <p>${esc(c.tagline)}</p>
  <span class="wk-meta">${esc(c.source)} →</span>
</a>`
    )
    .join('\n')

  const catTags = astraMeta.categories
    .map((c) => `<a class="tag" href="${internal(`works/astra/${c.id}`)}">${esc(c.label)} (${c.count})</a>`)
    .join('')
  const topWorks = astraWorks.filter((w) => w.rich).slice(0, 24)

  const body = `${crumbs(crumbItems)}
<section class="hero">
  <div class="eyebrow">WORKS INDEX · ${collectionCount} COLLECTIONS · ${totalCurated.toLocaleString('en-US')} WORKS</div>
  <h1>Works Gallery — AI, Web3D &amp; Creative Coding</h1>
  <p class="lede">A curated gallery of ${totalCurated.toLocaleString('en-US')} works across ${collectionCount} collections: ${esc(collectionNames)}. Every card links to a live demo, original author post, demo or repository, with locally cached previews so the index stays fast to browse.</p>
  <div class="wk-links">
    <a class="btn btn-primary" href="/">Open the interactive gallery (filter, search, preview) →</a>
  </div>
</section>

<section class="section"><h2>Collections</h2><div class="wk-grid">${collectionCards}</div></section>

<section class="section"><h2>Awesome GPT-6.3 Astra — browse by category</h2><div class="tags">${catTags}</div></section>

<section class="section"><h2>Popular works with demos, code, prompts or recipes</h2>${workGrid(topWorks)}</section>`

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Works Gallery',
      url: canonical,
      description: `Gallery of AI, Web3D, pixel-art and creative coding works across ${collectionCount} curated collections.`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: totalCurated,
        itemListElement: worksIndex.collections.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          url: slugUrl(`works/${c.id}`),
        })),
      },
    },
    crumbLd(crumbItems),
  ]
  writePage('works/index.html', shell({ title: 'Works Gallery — AI, Web3D & Creative Coding Index', description: clip(`Browse ${totalCurated.toLocaleString('en-US')} AI, Web3D, pixel-art and creative coding works across ${collectionCount} collections — ${collectionNames}.`, 155), canonical, jsonLd: ld, body }))
  sitemapEntries.push({ loc: canonical, lastmod: astraDate })
}

// astra collection
{
  const col = colMeta.astra
  const canonical = slugUrl('works/astra')
  const crumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Works', href: '/works/' },
    { label: 'Astra Works' },
  ]
  const catCards = astraMeta.categories
    .map(
      (c) => `<a class="wk-card" href="${internal(`works/astra/${c.id}`)}">
  <span class="wk-kicker">#${c.id} · ${c.count} works</span>
  <h3>${esc(c.label)} <span style="color:#999;font-weight:400">/ ${esc(c.labelEn)}</span></h3>
  <p>Browse ${c.count} GPT-6.3 Astra works in ${esc(c.labelEn)} — ranked by the upstream community heat index.</p>
  <span class="wk-meta">View category →</span>
</a>`
    )
    .join('\n')
  const rich = astraWorks.filter((w) => w.rich)
  const top = rich.slice(0, 60)

  const body = `${crumbs(crumbItems)}
<section class="hero">
  <div class="eyebrow">COLLECTION · CC0 1.0 · ${astraMeta.total.toLocaleString('en-US')} WORKS</div>
  <h1>Awesome GPT-6.3 Astra — Works Index</h1>
  <p class="lede">2,896 works posted on X with GPT-6.3 Astra: 3D, audio/video, games, UI, agents, model comparisons and more. 378 of them ship a public demo, code repository, prompt or recipe — those have dedicated pages here. Data snapshot: ${esc(astraMeta.statsAt.slice(0, 10))} (upstream commit ${esc(astraMeta.commit.slice(0, 7))}). Licensed CC0 1.0; preview thumbnails are cached locally and original covers and videos stay on X.</p>
  <div class="wk-links"><a class="btn btn-primary" href="${galleryHref('astra:gpt-6-3-astra-launch-film')}">Open the gallery →</a><a class="btn" href="${esc(astraMeta.sourceUrl)}" target="_blank" rel="noopener noreferrer">Upstream repository ↗</a></div>
</section>
<section class="section"><h2>Categories (${astraMeta.categories.length})</h2><div class="wk-grid">${catCards}</div></section>
<section class="section"><h2>Works with demos, code, prompts or recipes (${rich.length})</h2>${workGrid(top)}</section>`

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Awesome GPT-6.3 Astra Works',
      url: canonical,
      description: 'A CC0 catalogue of 2,896 GPT-6.3 Astra works with 12 categories.',
      isBasedOn: astraMeta.sourceUrl,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: astraMeta.total,
        itemListElement: astraMeta.categories.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.label,
          url: slugUrl(`works/astra/${c.id}`),
        })),
      },
    },
    crumbLd(crumbItems),
  ]
  writePage('works/astra/index.html', shell({ title: 'Awesome GPT-6.3 Astra Works — 2,896 AI-Created Projects by Category', description: clip('Browse 2,896 GPT-6.3 Astra works by category — 3D, audio/video, games, UI, agents — with 378 demos, repos, prompts and recipes.', 155), canonical, jsonLd: ld, body }))
  sitemapEntries.push({ loc: canonical, lastmod: astraDate })
}

// astra category pages
for (const cat of astraMeta.categories) {
  const canonical = slugUrl(`works/astra/${cat.id}`)
  const crumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Works', href: '/works/' },
    { label: 'Astra Works', href: '/works/astra/' },
    { label: cat.label },
  ]
  const list = astraWorks.filter((w) => w.categoryId === cat.id)
  const shown = list.slice(0, 60)
  const richCount = list.filter((w) => w.rich).length

  const body = `${crumbs(crumbItems)}
<section class="hero">
  <div class="eyebrow">ASTRA WORKS · ${esc(cat.labelEn.toUpperCase())} · ${cat.count} WORKS</div>
  <h1>${esc(cat.label)} — GPT-6.3 Astra Works</h1>
  <p class="lede">${cat.count} community works in ${esc(cat.labelEn)} made with GPT-6.3 Astra, ranked by heat. ${richCount} of them include a public demo, repository, prompt or recipe. The list below shows the top ${shown.length}; open the interactive gallery to search and filter all ${cat.count}.</p>
  <div class="wk-links"><a class="btn btn-primary" href="${galleryHref(shown[0]?.key ?? 'astra:gpt-6-3-astra-launch-film')}">Open ${esc(cat.label)} in the gallery →</a></div>
</section>
<section class="section"><h2>Top ${esc(cat.label)} works</h2>${workGrid(shown)}</section>
<section class="section"><h2>Other Astra categories</h2><div class="tags">${astraMeta.categories.filter((c) => c.id !== cat.id).map((c) => `<a class="tag" href="${internal(`works/astra/${c.id}`)}">${esc(c.label)} (${c.count})</a>`).join('')}</div></section>`

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${cat.label} — GPT-6.3 Astra Works`,
      url: canonical,
      description: `${cat.count} GPT-6.3 Astra works in ${cat.labelEn}.`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: shown.map((w, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: w.title,
          url: w.rich ? slugUrl(`works/${w.slug}`) : `${SITE}${galleryHref(w.key)}`,
        })),
      },
    },
    crumbLd(crumbItems),
  ]
  writePage(`works/astra/${cat.id}/index.html`, shell({ title: fitTitle(`${cat.label} — GPT-6.3 Astra Works`, [`(${cat.count})`], 68), description: clip(`${cat.count} ${cat.labelEn} works made with GPT-6.3 Astra — ranked by community heat, with demos, code, prompts and recipes linked.`, 155), canonical, jsonLd: ld, body }))
  sitemapEntries.push({ loc: canonical, lastmod: astraDate })
}

// curated collection pages
for (const [colId, cfg] of Object.entries(CURATED)) {
  const col = colMeta[colId]
  const list = curatedWorks[colId]
  const rich = list.filter((w) => w.rich)
  const canonical = slugUrl(`works/${colId}`)
  const crumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Works', href: '/works/' },
    { label: col.short },
  ]
  const intro = {
    aholo:
      'The 50 finalists of the Aholo Global 3D AI Hackathon, collected by the WeChat account Kukuwan AI. 40 entries publish a demo, GitHub repository or social post; the other 10 have no public material yet. Built on Aholo Lux3D and related 3D AI tools.',
    web3d:
      'Web3D Club Daily Top 20 (issue 28, ranking date 2026-11-28): twenty viral Web3D, WebGL/WebGPU and AI-generated 3D posts from X. Seven entries include public links; the rest list title, author, stack and likes only.',
    'golden-line':
      'The Golden Line by Prasenjit (StarKnightt): an endless cinematic steam-train ride through European countryside, written from scratch with Claude Sonnet Next in Claude Code. Zero image, model or audio assets — about 23,000 lines of JavaScript across 107 files, on three.js + WebGPU. MIT licensed.',
    'facade-crafter':
      'Facade Crafter by Achref El Ouafi: a WebGPU procedural storefront studio. Sketch massing boxes on the left and watch a fully detailed PBR café or boutique facade regenerate live on the right, with Paris, SoHo and Tokyo palettes and changing time-of-day light. MIT licensed.',
    openpixel:
      'OpenPixel — Pixel Worlds, Series One: 56 real-time pixel-art scenes and toys drawn live on a single HTML canvas, from an interactive koi pond and a General-Relativistic black hole to a sword duel and a cyanotype-like scroll of rivers and mountains. MIT licensed, each work is one self-contained page with official English notes and controls.',
    fable:
      '76 self-contained HTML visual studies generated with Claude Fable 5.2 by MiaAI-Lab. Each is a single .html file with inline CSS/JS, zero dependencies, plus its original prompt. Demo pages and screenshots stay on the author’s GitHub Pages; the upstream repo ships no license file, so nothing is copied here.',
  }[colId]
  const leadKey = rich[0]?.key ?? list[0]?.key

  const body = `${crumbs(crumbItems)}
<section class="hero">
  <div class="eyebrow">COLLECTION · ${list.length} WORKS</div>
  <h1>${esc(col.name)}</h1>
  <p class="lede">${esc(intro)}</p>
  <div class="wk-links">
    <a class="btn btn-primary" href="${galleryHref(leadKey)}">Open in the interactive gallery →</a>
    <a class="btn" href="${esc(col.sourceUrl)}" target="_blank" rel="noopener noreferrer">Source ↗</a>
    ${col.articleUrl ? `<a class="btn" href="${esc(col.articleUrl)}" target="_blank" rel="noopener noreferrer">Original article ↗</a>` : ''}
  </div>
</section>
<section class="section"><h2>All works (${list.length})</h2>${workGrid(list)}</section>`

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: col.name,
      url: canonical,
      description: clip(intro, 300),
      sourceOrganization: { '@type': 'Organization', name: col.source, url: col.sourceUrl },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: list.slice(0, 100).map((w, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: w.title,
          url: w.rich ? slugUrl(`works/${w.slug}`) : `${SITE}${galleryHref(w.key)}`,
        })),
      },
    },
    crumbLd(crumbItems),
  ]
  writePage(`works/${colId}/index.html`, shell({ title: fitTitle(col.name, ['Works'], 68), description: clip(intro, 155), canonical, jsonLd: ld, body }))
  sitemapEntries.push({ loc: canonical, lastmod: curatedDate[colId] })
}

// detail pages: Astra rich + curated rich
for (const w of astraWorks) if (w.rich) sitemapEntries.push(detailPage(w))
for (const list of Object.values(curatedWorks)) for (const w of list) if (w.rich) sitemapEntries.push(detailPage(w))

// ────────────────────────────────────────────────────────────── sitemap shard

const shardEntries = [...new Map(sitemapEntries.map((e) => [e.loc, e])).values()]
const shardXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${shardEntries.map((e) => `  <url>\n    <loc>${esc(e.loc)}</loc>\n    <lastmod>${esc(e.lastmod)}</lastmod>\n  </url>`).join('\n')}
</urlset>
`
fs.writeFileSync(path.join(DIST, 'sitemap-works.xml'), shardXml, 'utf8')

// append shard reference to sitemap index (if the main generator ran)
const sitemapIndexPath = path.join(DIST, 'sitemap.xml')
if (fs.existsSync(sitemapIndexPath)) {
  let xml = fs.readFileSync(sitemapIndexPath, 'utf8')
  if (!xml.includes('sitemap-works.xml')) {
    const entry = `  <sitemap>\n    <loc>${SITE}/sitemap-works.xml</loc>\n    <lastmod>${astraDate}</lastmod>\n  </sitemap>\n`
    xml = xml.replace('</sitemapindex>', `${entry}</sitemapindex>`)
    fs.writeFileSync(sitemapIndexPath, xml, 'utf8')
  }
}

log(`detail pages    : ${detailCount}`)
log(`sitemap works   : ${shardEntries.length} urls`)
log('done')