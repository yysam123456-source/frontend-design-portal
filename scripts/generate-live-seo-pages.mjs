import fs from 'fs'
import path from 'path'

// Generates static SEO shells for the 28 FXLab LIVE interactive demos:
//   dist/live/<id>/index.html   one per demo (real 200 page, its own title/description/canonical)
//   dist/sitemap-live.xml       sitemap shard, registered in dist/sitemap.xml
//
// The React router serves `/live/<id>/` from GalleryPage (LivePlayer overlay), so each
// shell is the Vite-built dist/index.html re-pointed at the demo: same bundle, own head,
// own static body inside #root (React replaces it on mount).
//
// NOTE: keep this file ASCII-only (see verify-seo-pages.mjs for the reason).

const ROOT = path.join(import.meta.dirname, '..')
const DIST = path.join(ROOT, 'dist')
const SITE = 'https://fxlab.craftisle.com'
const SOURCE = path.join(ROOT, 'src', 'components', 'gallery', 'LiveShowcases.tsx')

if (!fs.existsSync(DIST)) {
  console.error('[live-seo] dist/ not found - run `npm run build` first')
  process.exit(1)
}

function log(msg) {
  console.log(`[live-seo] ${msg}`)
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escJson(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
}

/** Parse the LIVE_SHOWCASES array literal (single-quoted fields, one per line). */
function parseLiveShowcases() {
  const src = fs.readFileSync(SOURCE, 'utf8')
  const start = src.indexOf('export const LIVE_SHOWCASES')
  if (start < 0) throw new Error('LIVE_SHOWCASES not found in LiveShowcases.tsx')
  const end = src.indexOf('\n]\n', start)
  const block = src.slice(start, end)
  const entries = []
  const re = /\n  \{\n([\s\S]*?)\n  \},/g
  let m
  while ((m = re.exec(block))) {
    const body = m[1]
    const pick = (key) => {
      const mm = body.match(new RegExp(`^\\s+${key}: '((?:[^'\\\\]|\\\\.)*)',\\s*$`, 'm'))
      return mm ? mm[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\') : null
    }
    const entry = {
      id: pick('id'),
      label: pick('label'),
      desc: pick('desc'),
      descEn: pick('descEn'),
      group: pick('group'),
      cat: pick('cat'),
    }
    if (!entry.id || !entry.label) {
      throw new Error(`failed to parse a LIVE entry near: ${body.slice(0, 60)}`)
    }
    entries.push(entry)
  }
  return entries
}

const live = parseLiveShowcases()
if (live.length !== 28) {
  throw new Error(`[live-seo] expected 28 LIVE entries, parsed ${live.length}`)
}

const shellSource = path.join(DIST, 'index.html')
if (!fs.existsSync(shellSource)) {
  log('WARNING: dist/index.html missing - live shells not written')
  process.exit(0)
}

const HOME_BLOCK_RE = /[ \t]*<!--\s*seo-home:start\s*-->[\s\S]*?<!--\s*seo-home:end\s*-->[ \t]*\r?\n?/g
let baseShell = fs.readFileSync(shellSource, 'utf8')
if (baseShell.includes('seo-home:start')) {
  baseShell = baseShell.replace(HOME_BLOCK_RE, '')
  if (baseShell.includes('seo-home:start') || baseShell.includes('seo-home:end')) {
    throw new Error('[live-seo] unpaired seo-home marker in dist/index.html')
  }
}

const CAT_LABELS = {
  av: 'Audio / Video',
  '3d': '3D',
  compare: 'Model Comparison',
  games: 'Games',
  more: 'Experiments',
  visuals: 'Visual Art',
  agents: 'Agents',
  ui: 'UI',
  education: 'Education',
  engineering: 'Engineering',
  official: 'Official',
  dataviz: 'Data Visualization',
}

function fitTitle(base) {
  if (base.length <= 68) return base
  return `${base.slice(0, 67).trimEnd()}…`
}

let written = 0
for (let i = 0; i < live.length; i++) {
  const item = live[i]
  const canonical = `${SITE}/live/${item.id}/`
  const title = fitTitle(`${item.label} - Live Interactive Demo | FXLab`)
  const desc = `${item.descEn} ${item.desc} Run it live in your browser.`
    .replace(/\s+/g, ' ')
    .trim()
  const clipDesc = desc.length > 158 ? `${desc.slice(0, 157).trimEnd()}…` : desc

  let html = baseShell

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
  html = html.replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(clipDesc)}" />`)
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${esc(canonical)}" />`)
  html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
  html = html.replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(clipDesc)}" />`)
  html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${esc(canonical)}" />`)
  html = html.replace(/<link rel="alternate" hreflang="en" href="[^"]*">/, `<link rel="alternate" hreflang="en" href="${esc(canonical)}">`)
  html = html.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/, `<link rel="alternate" hreflang="x-default" href="${esc(canonical)}">`)
  html = html.replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(title)}" />`)
  html = html.replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(clipDesc)}" />`)

  // Root JSON-LD describes the gallery at `/`; drop it, this page gets its own blocks.
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')

  const ldApp = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: item.label,
    url: canonical,
    description: item.descEn,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any modern browser',
    isPartOf: { '@type': 'WebSite', name: 'Frontend Design Gallery', url: `${SITE}/` },
    inLanguage: 'zh-CN',
  }
  const ldBreadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Frontend Design Gallery', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: item.label, item: canonical },
    ],
  }
  const ldTags = [ldApp, ldBreadcrumb]
    .map((b) => `<script type="application/ld+json">${escJson(b)}</script>`)
    .join('\n    ')
  html = html.replace('</head>', `    ${ldTags}\n  </head>`)

  // Sibling live demos for internal linking (deterministic: next 4 entries, wrapping).
  const siblings = []
  for (let step = 1; step <= 4; step++) siblings.push(live[(i + step) % live.length])

  const catLabel = CAT_LABELS[item.cat] || item.cat
  const staticBody = `<!-- seo-live:start -->
      <main>
        <nav aria-label="Breadcrumb"><a href="/">Frontend Design Gallery</a> / <a href="/works/">Works</a> / ${esc(item.label)}</nav>
        <h1>${esc(item.label)} - live interactive demo</h1>
        <p>${esc(item.descEn)}</p>
        <p>${esc(item.desc)}.</p>
        <p>Built with three.js / WebGL / WebGPU / Canvas by FXLab LIVE (${esc(item.group)}, ${esc(catLabel)}). Runs directly in the browser with no install.</p>
        <h2>More interactive demos</h2>
        <ul>
          ${siblings.map((s) => `<li><a href="/live/${esc(s.id)}/">${esc(s.label)}</a> - ${esc(s.descEn)}</li>`).join('\n          ')}
        </ul>
        <p>Browse <a href="/components/">the open-source component library</a>, <a href="/works/">the works index</a> and <a href="/categories/buttons/">component categories</a>.</p>
      </main>
      <!-- seo-live:end -->`

  if (!/<div id="root">[\s\S]*?<\/div>/.test(html)) {
    throw new Error('[live-seo] could not find #root in dist/index.html')
  }
  html = html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${staticBody}</div>`)

  const outDir = path.join(DIST, 'live', item.id)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8')
  written++
}

// ── sitemap shard ──
const lastmod = fs.statSync(SOURCE).mtime.toISOString().slice(0, 10)
const shardXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${live
  .map((item) => `  <url>\n    <loc>${SITE}/live/${item.id}/</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`)
  .join('\n')}
</urlset>
`
fs.writeFileSync(path.join(DIST, 'sitemap-live.xml'), shardXml, 'utf8')

// Register shard in the sitemap index (main generator runs first).
const indexPath = path.join(DIST, 'sitemap.xml')
if (fs.existsSync(indexPath)) {
  let xml = fs.readFileSync(indexPath, 'utf8')
  if (!xml.includes('sitemap-live.xml')) {
    const entry = `  <sitemap>\n    <loc>${SITE}/sitemap-live.xml</loc>\n    <lastmod>${lastmod}</lastmod>\n  </sitemap>\n`
    xml = xml.replace('</sitemapindex>', `${entry}</sitemapindex>`)
    fs.writeFileSync(indexPath, xml, 'utf8')
  }
}

log(`live shells     : ${written}`)
log(`sitemap live    : ${live.length} urls`)