#!/usr/bin/env node
/**
 * Build the English OpenPixel stand-alone showcase + Works/LIVE data.
 *
 * Inputs (kept in repo for reproducibility, not shipped):
 *   repos/openpixel/                 upstream MIT snapshot (works/<slug>/...)
 *   scripts/openpixel-meta.json      official English title / summary / controls
 *   scripts/openpixel-translations.json  curated zh→en dictionary for source.js UI strings
 *
 * Outputs:
 *   public/showcases/openpixel/<slug>/{index.html,source.js,poster.webp,LICENSE}
 *   public/thumbs/works/openpixel/<slug>.{webp,jpg}
 *   public/data/works/openpixel.json
 *   public/data/works/index.json (upserts the openpixel collection)
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'repos/openpixel')
const OUT = path.join(ROOT, 'public/showcases/openpixel')
const TRANSLATIONS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/openpixel-translations.json'), 'utf8'))
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/openpixel-meta.json'), 'utf8'))
const MANIFEST = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'))
const BUTTON_EN = {
  '手动尺度': 'Manual Scale', '尺度': 'Scale',
  '推第一块': 'Push First', '分叉': 'Split', '台阶': 'Stairs', '方阵': 'Grid', '整幅画': 'Full Picture',
  '地球': 'Globe', '鲸鱼': 'Whale', '入水': 'Dive', '月亮': 'Moon', '声音': 'Sound',
  '字掉下来': 'Falling Letters', '火车': 'Train',
  '起针': 'Cast On', '织到一半': 'Halfway', '活过来': 'Come Alive', '猫': 'Cat',
  '看一次日全食': 'Full Eclipse', '换调式': 'Change Scale',
  '田埂上': 'Field Path', '爬上塔': 'Climb Tower', '正上方': 'Overhead',
  '雨夜这边': 'Rainy Night', '跳进水洼': 'Into the Puddle', '灯笼那边': 'Lantern Street',
  '灯：路灯': 'Lamp: Streetlight',
  '背靠背': 'Back to Back', '面对面': 'Face to Face', '再转一圈': 'Turn Again',
  '跟拍快递员': 'Follow Courier', '全景': 'Wide View', '再来一个': 'One More',
  '换液体': 'Change Liquid', '打乱节奏': 'Scramble Rhythm', '显示调色板': 'Show Palette',
  '重播': 'Replay', '暂停': 'Pause', '◀ 帧': '◀ Frame', '帧 ▶': 'Frame ▶',
}
/** Clean upstream English metadata: drop README tail/headings and localise quoted button names. */
function cleanMeta(m) {
  let controls = String(m.controls || '')
    .replace(/\s*`works\/[^`]+`[\s\S]*$/, '')
    .replace(/^###\s*[^/]*\/\s*[\u3400-\u9fff]+\s*/, '')
    .trim()
  for (const [zh, en] of Object.entries(BUTTON_EN).sort((a, b) => b[0].length - a[0].length)) {
    controls = controls.split(`“${zh}”`).join(`“${en}”`).split(`「${zh}」`).join(`「${en}」`).replaceAll(zh, en)
  }
  const summary = String(m.summary || '').replace(/\s+/g, ' ').trim()
  return { ...m, summary, controls }
}
const CLEAN_META = META.map(cleanMeta)
const stillZh = CLEAN_META.filter((m) => /[\u3400-\u9fff]/.test(m.controls + m.title + m.summary))
if (stillZh.length) {
  console.warn(`⚠ metadata still has CJK: ${stillZh.map((m) => m.slug).join(', ')}`)
}
fs.writeFileSync(path.join(ROOT, 'scripts/openpixel-meta.json'), JSON.stringify(CLEAN_META, null, 1) + '\n')
const metaBySlug = new Map(CLEAN_META.map((m) => [m.slug, m]))

const CAT = {
  '互动与材质': 'interactive',
  '自然与宇宙': 'cosmos',
  '空间与错觉': 'space',
  '可玩场景': 'playable',
  '像素画卷': 'scrolls',
}
const CAT_EN = {
  interactive: 'Interactive & Materials',
  cosmos: 'Nature & Cosmos',
  space: 'Space & Illusion',
  playable: 'Playable Scenes',
  scrolls: 'Pixel Scrolls',
}
const CAT8 = {
  'night-pond': 'visuals', 'sardine-storm': 'visuals', 'endless-window': 'visuals',
  'crown-knight': 'games', 'sunset-loop': 'games', jellyfish: 'visuals',
  'saturn-rings': 'visuals', 'galaxy-collision': 'visuals', 'black-hole': 'visuals',
  'solar-limb': 'visuals', 'plasma-globe': 'visuals', 'chladni-plate': 'visuals',
  ferrofluid: 'visuals', 'cracking-ice': 'visuals', 'frost-window': 'visuals',
  'zen-garden': 'visuals', aurora: 'visuals', 'penrose-tower': 'visuals',
  'living-jigsaw': 'games', 'ocean-in-a-tank': 'visuals', pottery: 'visuals',
  kintsugi: 'visuals', 'thousand-li': 'visuals', 'rainbow-bridge': 'visuals',
  'rose-window': 'visuals', 'light-painting': 'visuals', 'iron-flower': 'visuals',
  watercolor: 'visuals', 'coral-reef': 'visuals', dandelion: 'visuals',
  kaleidoscope: 'visuals', 'palette-waterfall': 'motion', 'living-knit': 'motion',
  'pinhole-eclipse': 'visuals', 'rain-instrument': 'audio', 'ink-slash': 'games',
  'drone-light-show': 'motion', 'storm-lightning': 'games', 'soap-film': 'visuals',
  'dewdrop-refraction': 'visuals', 'rice-field-perspective': 'visuals',
  'puddle-worlds': 'visuals', 'walking-colossus': 'motion', 'uv-graffiti': 'visuals',
  'bell-at-dawn': 'audio', 'flipdot-night': 'motion', 'shadow-sculpture': 'visuals',
  'domino-reveal': 'motion', 'snowy-apartment': 'visuals', 'wobbly-pudding': 'games',
  'slow-motion-splash': 'motion', 'octopus-camouflage': 'visuals',
  'vinyl-scratcher': 'audio', 'cosmic-zoom': 'visuals', 'stop-time-vfx': 'motion',
  'firefly-synchrony': 'motion',
}
const EDITOR_PICKS = new Set(['aurora', 'black-hole', 'kintsugi', 'thousand-li', 'crown-knight', 'plasma-globe', 'jellyfish', 'rainbow-bridge'])

const CJK = /[\u3400-\u9fff]/

/** Escape a translated string for the exact quote style it is inserted into. */
function escapeForQuote(text, quote) {
  if (quote === "'") return text.replace(/\\/g, '\\\\').replace(/'/g, '’').replace(/\r?\n/g, '\\n')
  if (quote === '"') return text.replace(/\\/g, '\\\\').replace(/"/g, '”').replace(/\r?\n/g, '\\n')
  return text.replace(/\\/g, '\\\\').replace(/`/g, 'ˋ')
}

/**
 * Walk JS source and translate the contents of string / template literals that contain CJK.
 * Comments and regex literals are copied verbatim. Returns { code, missing:Set }.
 */
function translateJs(code) {
  const missing = new Set()
  let out = ''
  let i = 0
  const n = code.length
  const readString = (quote) => {
    // i points at opening quote; returns { raw, content, end } with end after closing quote
    let j = i + 1
    let content = ''
    while (j < n) {
      const c = code[j]
      if (c === '\\') { content += c + (code[j + 1] ?? ''); j += 2; continue }
      if (c === quote) break
      content += c
      j++
    }
    return { content, end: j + 1 }
  }
  while (i < n) {
    const c = code[i]
    const d = code[i + 1]
    if (c === '/' && d === '/') {
      const end = code.indexOf('\n', i)
      const stop = end === -1 ? n : end
      out += code.slice(i, stop); i = stop; continue
    }
    if (c === '/' && d === '*') {
      const end = code.indexOf('*/', i + 2)
      const stop = end === -1 ? n : end + 2
      out += code.slice(i, stop); i = stop; continue
    }
    if (c === "'" || c === '"' || c === '`') {
      const { content, end } = readString(c)
      if (CJK.test(content)) {
        if (Object.prototype.hasOwnProperty.call(TRANSLATIONS, content)) {
          out += c + escapeForQuote(TRANSLATIONS[content], c) + (code[end - 1] === c ? c : '')
        } else {
          missing.add(content)
          out += code.slice(i, end)
        }
      } else {
        out += code.slice(i, end)
      }
      i = end; continue
    }
    out += c; i++
  }
  return { code: out, missing }
}

const HTML_TEXT = {
  '暂停并前进一拍': 'Pause and step one frame',
  '像素动画画面': 'Animated pixel artwork',
  '互动像素画': 'Interactive pixel art',
  '游戏画面': 'Game scene',
  '全部动效': 'All effects',
  '播放器': 'Player',
  '工作台': 'Studio',
  '样片': 'Variants',
  '暂停/继续': 'Pause / resume',
  '单帧 ›': 'Frame ›',
  '单帧': 'Frame',
  '◀ 帧': '◀ Frame',
  '帧 ▶': 'Frame ▶',
  '切换作品': 'Switch work',
  '速度': 'Speed',
  '暂停': 'Pause',
  '重播': 'Replay',
  '洋葱皮': 'Onion skin',
  '逐帧表（点击跳到该帧）': 'Frame table (click to jump to a frame)',
  '空格': 'Space',
  '舞台': 'Stage',
  '纯黑': 'Black',
  '格子': 'Grid',
  'Pixel atlas · 东亚': 'Pixel atlas · East Asia',
  '这一幅用到的手法': 'Techniques in this piece',
  '让它好玩的地方': 'What makes it play',
  '碰它的时候会发生什么': 'What happens when you touch it',
  '像素万象 · 第一辑。浏览器实时运行的像素作品。': 'Pixel Worlds, Series One. Real-time pixel art running in your browser.',
}
const HTML_TEXT_SORTED = Object.entries(HTML_TEXT).sort((a, b) => b[0].length - a[0].length)

function buildHtml(slug, original, meta, catKey) {
  let html = original
  html = html.replace(/<meta name="description"[^>]*>\s*/g, '')
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)} · OpenPixel</title>`)
  html = html.replace(
    /<meta name="claude:viewport-fit-sides" content="cover">/,
    `<meta name="description" content="${escapeHtml(meta.summary)} ${escapeHtml(meta.controls)} · OpenPixel, MIT-licensed pixel art running live in your browser.">\n<meta name="claude:viewport-fit-sides" content="cover">`,
  )
  if (!/name="description"/.test(html)) {
    html = html.replace(/<meta charset="utf-8">/, `<meta charset="utf-8">\n<meta name="description" content="${escapeHtml(meta.summary)} ${escapeHtml(meta.controls)} · OpenPixel, MIT-licensed pixel art running live in your browser.">`)
  }
  // Strip every Chinese navigation block (release nav and inline back/source nav), but keep the #tabs variant strip.
  html = html.replace(/<style>\.release-nav[\s\S]*?<\/style>\s*/, '')
  html = html.replace(/<nav(?![^>]*id="tabs")[^>]*>[\s\S]*?<\/nav>\s*/g, '')
  // Replace the release-page keyboard legend with the official English controls.
  html = html.replace(/<p class="keys">[\s\S]*?<\/p>/, `<p class="keys"><kbd>Controls</kbd> ${escapeHtml(meta.controls)}</p>`)
  html = html.replace(
    /<header>[\s\S]*?<\/header>/,
    `<header><h1>${escapeHtml(meta.title)}</h1><p class="lede">${escapeHtml(meta.summary)}</p></header>`,
  )
  html = html.replace(
    /<div class="notes"><div>/,
    `<div class="notes"><div class="op-meta"><p class="op-group">${escapeHtml(CAT_EN[catKey])} · OpenPixel Series One</p><p class="op-controls"><b>Controls</b> — ${escapeHtml(meta.controls)}</p></div><div class="op-about">`,
  )
  let prev
  do {
    prev = html
    for (const [zh, en] of HTML_TEXT_SORTED) html = html.split(zh).join(escapeHtml(en))
  } while (html !== prev)
  html = html.replace(/帧 (\d+) \/ (\d+)/g, 'Frame $1 / $2')
  html = html.replace(/帧/g, 'Frame')
  html = html.replace(
    '</style>',
    `.op-meta{margin:0 0 18px;padding:12px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(255,180,61,.06);font-size:14px;line-height:1.6;color:#e8e0f4}.op-meta p{margin:0 0 6px;max-width:none}.op-meta p:last-child{margin:0}.op-group{color:var(--accent);letter-spacing:.08em;text-transform:uppercase;font-size:11px}.op-controls b{color:var(--accent2);font-weight:600}</style>`,
  )
  // Make the document explicit English HTML.
  if (!/^<!doctype/i.test(html)) html = `<!doctype html><html lang="en"><head>\n${html}`
  html = html.replace(/<\/head>/g, '')
  html = html.replace(/<\/style>(\s*)<div class="wrap">/, '</style></head><body>$1<div class="wrap">')
  if (!/<\/body>/.test(html)) html += '\n</body></html>\n'
  // Replace the auto-generated long caption with the official English summary + controls.
  const enNote = `<script>(function(){var a=document.getElementById('about');if(!a)return;var h='<p>'+${JSON.stringify(meta.summary)}+'</p><p>'+${JSON.stringify(meta.controls)}+'</p>';function s(){if(a.innerHTML!==h)a.innerHTML=h}new MutationObserver(s).observe(a,{childList:true,subtree:true,characterData:true});s()})();<\/script>`
  html = html.replace('</body></html>', enNote + '\n</body></html>')
  return html
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

fs.mkdirSync(OUT, { recursive: true })
const missingAll = new Map()
const works = []
let sharedLicense = ''
const licPath = path.join(SRC, 'works', MANIFEST[0].slug, 'LICENSE')
if (fs.existsSync(licPath)) sharedLicense = fs.readFileSync(licPath, 'utf8')

MANIFEST.forEach((item, idx) => {
  const slug = item.slug
  const meta = metaBySlug.get(slug)
  if (!meta) throw new Error(`Missing English metadata for ${slug}`)
  const catKey = CAT[item.group] ?? 'interactive'
  const dir = path.join(OUT, slug)
  fs.mkdirSync(dir, { recursive: true })
  const srcDir = path.join(SRC, 'works', slug)
  const js = fs.readFileSync(path.join(srcDir, 'source.js'), 'utf8')
  const { code, missing } = translateJs(js)
  for (const m of missing) missingAll.set(m, slug)
  fs.writeFileSync(path.join(dir, 'source.js'), code)
  fs.writeFileSync(path.join(dir, 'index.html'), buildHtml(slug, fs.readFileSync(path.join(srcDir, 'index.html'), 'utf8'), meta, catKey))
  fs.copyFileSync(path.join(srcDir, 'poster.webp'), path.join(dir, 'poster.webp'))
  if (fs.existsSync(path.join(srcDir, 'LICENSE'))) fs.copyFileSync(path.join(srcDir, 'LICENSE'), path.join(dir, 'LICENSE'))
  else if (sharedLicense) fs.writeFileSync(path.join(dir, 'LICENSE'), sharedLicense)

  const groupEn = CAT_EN[catKey]
  const cat8 = CAT8[slug] ?? 'visuals'
  const tags = ['Pixel Art', 'Canvas', 'Interactive', groupEn]
  const liveId = `op-${slug}`
  works.push({
    uid: liveId,
    collection: 'openpixel',
    cat8,
    rank: idx + 1,
    title: meta.title,
    summary: `${meta.summary} ${meta.controls}`,
    author: 'OpenPixel',
    handle: '@ma1902056219-coder',
    tags,
    thumb: `/thumbs/works/openpixel/${slug}.webp`,
    poster: `/thumbs/works/openpixel/${slug}.jpg`,
    links: [
      { label: 'Live', url: `/showcases/openpixel/${slug}/index.html` },
      { label: 'Code', url: `https://github.com/ma1902056219-coder/openpixel` },
    ],
    hasPublic: true,
    editorPick: EDITOR_PICKS.has(slug),
  })
})

if (missingAll.size) {
  console.error(`⚠ ${missingAll.size} untranslated literals remain (kept as-is):`)
  for (const [text, slug] of [...missingAll].slice(0, 80)) console.error(`  [${slug}] ${JSON.stringify(text.slice(0, 120))}`)
} else {
  console.log('✓ every CJK string literal in source.js was translated')
}

// Works data
fs.writeFileSync(path.join(ROOT, 'public/data/works/openpixel.json'), JSON.stringify(works, null, 1) + '\n')

// Collections index
const indexFile = path.join(ROOT, 'public/data/works/index.json')
const idx = JSON.parse(fs.readFileSync(indexFile, 'utf8'))
idx.updatedAt = new Date().toISOString()
const collection = {
  id: 'openpixel',
  name: 'OpenPixel — Pixel Worlds, Series One',
  short: 'OpenPixel',
  tagline: '56 real-time pixel-art worlds and toys you can touch, drawn live on canvas · MIT',
  count: works.length,
  source: 'ma1902056219-coder/openpixel',
  sourceUrl: 'https://github.com/ma1902056219-coder/openpixel',
  articleUrl: null,
  accent: '#ffb43d',
}
const existing = idx.collections.findIndex((c) => c.id === 'openpixel')
if (existing >= 0) idx.collections[existing] = collection
else idx.collections.push(collection)
fs.writeFileSync(indexFile, JSON.stringify(idx, null, 1) + '\n')

// Thumbnails (real upstream poster.webp → card sizes)
try {
  execFileSync('python3', [path.join(ROOT, 'scripts/build-openpixel-thumbs.py')], { stdio: 'inherit' })
} catch (err) {
  console.error('thumbnail generation failed:', err.message)
  process.exitCode = 1
}

console.log(`✓ OpenPixel built: works ${works.length}`)