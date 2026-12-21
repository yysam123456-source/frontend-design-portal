// Plasma UI 增量集成：WebGL 液态组件库 → vendor + 真实交互预览 + 组件库数据。
// 上游源：repos/plasma-ui/src（MIT, CruxGarden/plasma-ui, v0.8.0）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(HERE, '..')
const SRC = path.join(ROOT, 'repos', 'plasma-ui', 'src')
const DATA_DIR = path.join(ROOT, 'public', 'data')
const GEN_DIR = path.join(ROOT, 'src', 'generated')
const VENDOR = path.join(GEN_DIR, 'vendor', 'plasma-ui')
const PREVIEW_DIR = path.join(GEN_DIR, 'previews', 'plasma-ui')
const PROJECT = 'plasma-ui'
const SITE = 'https://cruxgarden.github.io/plasma-ui/'
const POSTER_BASE = '/thumbs/components/plasma-ui'

const defs = [
  {
    name: 'surface', title: 'Plasma Surface', category: 'cards',
    desc: 'The core liquid surface: panels drawn in WebGL that refract the background, lean toward the pointer and fuse when dragged together.',
    importLine: `import { Plasma, PlasmaProvider } from '../../vendor/plasma-ui/kernel'`,
    body: `<div style={{display:'flex',flexWrap:'wrap',gap:20,alignItems:'center',justifyContent:'center'}}>
  <Plasma radius={34} padding={28} draggable style={{width:290,minHeight:150,display:'flex',flexDirection:'column',justifyContent:'center',gap:6}}>
    <span style={{fontSize:12,letterSpacing:'0.16em',textTransform:'uppercase',opacity:0.7}}>Live surface</span>
    <strong style={{fontSize:32,fontWeight:600,letterSpacing:'-0.02em'}}>Liquid glass</strong>
    <span style={{opacity:0.78}}>Drag a panel — it leans, refracts and snaps into place.</span>
  </Plasma>
  <Plasma radius={28} padding={22} draggable style={{width:210,minHeight:130,display:'flex',flexDirection:'column',justifyContent:'center',gap:4}}>
    <span style={{opacity:0.7,fontSize:13}}>Inbox</span>
    <strong style={{fontSize:28,fontWeight:600}}>12 new</strong>
  </Plasma>
</div>`,
  },
  {
    name: 'button', title: 'Plasma Button', category: 'buttons',
    desc: 'A button that is its own plasma surface — glass or solid fill, three sizes, and a ripple pulse through the material on press.',
    importLine: `import { PlasmaButton, PlasmaProvider } from '../../vendor/plasma-ui/kernel'`,
    body: `<div style={{display:'flex',gap:22,alignItems:'center',flexWrap:'wrap',justifyContent:'center'}}>
  <PlasmaButton>Glass</PlasmaButton>
  <PlasmaButton solid tint="#7dd3fc">Solid</PlasmaButton>
  <PlasmaButton size="lg" tint="#a5b4fc">Large</PlasmaButton>
  <PlasmaButton size="sm" disabled>Disabled</PlasmaButton>
</div>`,
  },
  {
    name: 'switch', title: 'Plasma Switch', category: 'toggle-switches',
    desc: 'A liquid toggle whose track fuses with the surrounding plasma and tints softly when switched on.',
    importLine: `import { PlasmaSwitch, PlasmaProvider } from '../../vendor/plasma-ui/kernel'`,
    state: `const [wifi, setWifi] = useState(true)
  const [focus, setFocus] = useState(false)`,
    body: `<div style={{display:'flex',flexDirection:'column',gap:22,alignItems:'flex-start'}}>
  <PlasmaSwitch checked={wifi} onCheckedChange={setWifi} label={wifi ? 'Wi-Fi on' : 'Wi-Fi off'} />
  <PlasmaSwitch checked={focus} onCheckedChange={setFocus} label={focus ? 'Focus mode on' : 'Focus mode off'} checkedTint="#93c5fd" />
</div>`,
  },
  {
    name: 'slider', title: 'Plasma Slider', category: 'inputs',
    desc: 'A native range input over a plasma track, with a frosted thumb that glides along the liquid fill.',
    importLine: `import { PlasmaSlider, PlasmaProvider } from '../../vendor/plasma-ui/kernel'`,
    state: `const [volume, setVolume] = useState([42, 100] as [number, number])`,
    body: `<div style={{display:'flex',alignItems:'center',gap:18,width:'100%',maxWidth:420}}>
  <PlasmaSlider value={volume[0]} onValueChange={(v) => setVolume([v, volume[1]])} aria-label="Volume" tint="#7dd3fc" style={{flex:1}} />
  <span style={{fontVariantNumeric:'tabular-nums',minWidth:34,textAlign:'right'}}>{volume[0]}</span>
</div>`,
  },
  {
    name: 'tabs', title: 'Plasma Tabs', category: 'tabs',
    desc: 'Flush tab triggers fuse into one segmented liquid pill, with animated panels underneath.',
    importLine: `import { PlasmaTabs, PlasmaTabList, PlasmaTab, PlasmaTabPanel, PlasmaProvider } from '../../vendor/plasma-ui/kernel'`,
    body: `<div style={{width:'100%',maxWidth:500}}>
  <PlasmaTabs defaultValue="design">
    <PlasmaTabList aria-label="Workflow stages">
      <PlasmaTab value="design">Design</PlasmaTab>
      <PlasmaTab value="build">Build</PlasmaTab>
      <PlasmaTab value="ship">Ship</PlasmaTab>
    </PlasmaTabList>
    <PlasmaTabPanel value="design"><p style={{margin:'16px 0 0',opacity:0.85}}>Sketch the layout flat — the plasma adds depth, refraction and light.</p></PlasmaTabPanel>
    <PlasmaTabPanel value="build"><p style={{margin:'16px 0 0',opacity:0.85}}>Surfaces register themselves as they mount and share one WebGL canvas.</p></PlasmaTabPanel>
    <PlasmaTabPanel value="ship"><p style={{margin:'16px 0 0',opacity:0.85}}>Arrow keys move between tabs; the content stays ordinary accessible HTML.</p></PlasmaTabPanel>
  </PlasmaTabs>
</div>`,
  },
  {
    name: 'accordion', title: 'Plasma Accordion', category: 'accordion',
    desc: 'Disclosure panels stacked flush so they fuse into one flowing column that grows as items open.',
    importLine: `import { PlasmaAccordion, PlasmaAccordionItem, PlasmaProvider } from '../../vendor/plasma-ui/kernel'`,
    body: `<div style={{width:'100%',maxWidth:500}}>
  <PlasmaAccordion defaultValue={['what']}>
    <PlasmaAccordionItem value="what" title="What is it?">One shared plasma on a single WebGL2 canvas behind the DOM — every panel is a piece of the same liquid.</PlasmaAccordionItem>
    <PlasmaAccordionItem value="fuse" title="Why do items fuse?">Surfaces that touch blend into one; flush edges stay straight while the interior flows.</PlasmaAccordionItem>
    <PlasmaAccordionItem value="a11y" title="Is it accessible?">The content is ordinary HTML with roving focus and keyboard controls; the canvas only draws.</PlasmaAccordionItem>
  </PlasmaAccordion>
</div>`,
  },
]

function previewSource(d) {
  const poster = `${POSTER_BASE}/${d.name}.webp`
  return `// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
${d.importLine}

const STAGE: React.CSSProperties = {
  position: 'relative',
  isolation: 'isolate',
  transform: 'translateZ(0)',
  overflow: 'hidden',
  background: 'radial-gradient(120% 90% at 18% 8%, #14364f 0%, #081724 48%, #040a12 100%)',
  color: '#eef8ff',
  fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
}

export default function Preview({ compact }: { compact?: boolean }) {
  ${d.state || ''}
  if (compact) {
    return (
      <div className="pointer-events-none flex h-full w-full items-center justify-center overflow-hidden" style={{ background: '#07131f' }}>
        <img src="${poster}" alt="${d.title} live preview" className="h-full w-full object-cover" loading="lazy" />
      </div>
    )
  }
  return (
    <div data-preview-stage="plasma" style={{ ...STAGE, minHeight: 460, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
      <PlasmaProvider mood="tidal" theme="dark" maxSurfaces={16}>
        ${d.body}
      </PlasmaProvider>
    </div>
  )
}
`
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content, 'utf8')
}

function updateManifest(manifestRecords, project) {
  const manifestPath = path.join(DATA_DIR, 'preview-manifest.json')
  const manifestJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  manifestJson.records = manifestJson.records.filter((r) => r.project !== project)
  manifestJson.records.push(...manifestRecords)
  manifestJson.stats = manifestJson.records.reduce((acc, r) => {
    const key = `${r.status}:${r.kind}`
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})
  fs.writeFileSync(manifestPath, JSON.stringify(manifestJson, null, 2), 'utf8')

  const manifestTsPath = path.join(GEN_DIR, 'preview-manifest.ts')
  const manifestTs = fs.readFileSync(manifestTsPath, 'utf8')
  const manifestAnchor = manifestTs.indexOf('export const previewManifest')
  const objStart = manifestTs.indexOf('{', manifestAnchor)
  const statsAnchor = manifestTs.indexOf('export const previewStats')
  const objEnd = manifestTs.lastIndexOf('}', statsAnchor)
  const parsed = JSON.parse(manifestTs.slice(objStart, objEnd + 1))
  for (const id of Object.keys(parsed)) {
    if (manifestRecords.some((r) => r.id === id)) delete parsed[id]
  }
  for (const rec of manifestRecords) parsed[rec.id] = rec
  const tail = manifestTs.slice(statsAnchor)
  const statsStart = tail.indexOf('{')
  const statsEnd = tail.indexOf('}', statsStart)
  const nextTs =
    manifestTs.slice(0, objStart) +
    JSON.stringify(parsed, null, 2) +
    '\n\n' +
    tail.slice(0, statsStart) +
    JSON.stringify(manifestJson.stats, null, 2) +
    tail.slice(statsEnd + 1)
  fs.writeFileSync(manifestTsPath, nextTs, 'utf8')
}

function updateRegistry(manifestRecords, folder) {
  const registryPath = path.join(GEN_DIR, 'preview-registry.ts')
  const regLines = fs.readFileSync(registryPath, 'utf8').split('\n')
  const anchorIdx = regLines.findIndex((l) => l.includes('export const previewRegistry'))
  const ids = new Set(manifestRecords.map((r) => r.id))
  const filtered = regLines.filter((l) => {
    const m = l.trim().match(/^"([^"]+)":/)
    return !(m && ids.has(m[1]))
  })
  const lines = manifestRecords
    .filter((r) => r.status === 'ready')
    .map((r) => `  ${JSON.stringify(r.id)}: () => import('./previews/${folder}/${r.id}'),`)
  const closeIdx = filtered.findIndex((l, i) => i > anchorIdx && l.trim() === '}')
  filtered.splice(closeIdx, 0, ...lines)
  fs.writeFileSync(registryPath, filtered.join('\n'), 'utf8')
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.log('[integrate-plasma] repos/plasma-ui/src missing.')
    return
  }
  fs.rmSync(VENDOR, { recursive: true, force: true })
  fs.cpSync(SRC, path.join(VENDOR, 'kernel'), { recursive: true })
  // 上游 tsconfig 开启了 noUnusedLocals，vendor 文件加 @ts-nocheck 避免构建期误报（不修改上游语义）
  for (const f of fs.readdirSync(path.join(VENDOR, 'kernel'))) {
    if (/\.(ts|tsx)$/.test(f)) {
      const fp = path.join(VENDOR, 'kernel', f)
      fs.writeFileSync(fp, '// @ts-nocheck\n' + fs.readFileSync(fp, 'utf8'), 'utf8')
    }
  }
  fs.rmSync(PREVIEW_DIR, { recursive: true, force: true })

  const entries = []
  const manifestRecords = []
  for (const d of defs) {
    const id = `pl-${d.name}`
    write(path.join(PREVIEW_DIR, `${id}.tsx`), previewSource(d))
    entries.push({
      id,
      project: PROJECT,
      name: d.title,
      category: d.category,
      style: ['plasma-ui', 'webgl', 'liquid-glass', 'glassmorphism'],
      techStack: ['React', 'TypeScript', 'WebGL2', 'Canvas'],
      description: d.desc,
      language: 'tsx',
      demoUrl: SITE,
      codeSnippet: {
        language: 'tsx',
        source: `// ${d.title} — Plasma UI (MIT · CruxGarden/plasma-ui v0.8.0)\n// Live WebGL preview is bundled from the original component source.\n${d.importLine}\n`,
        dependencies: ['react', 'react-dom'],
      },
    })
    manifestRecords.push({ id, project: PROJECT, kind: 'react-generated', status: 'ready', entry: `./previews/plasma-ui/${id}` })
  }
  write(path.join(DATA_DIR, `${PROJECT}.json`), JSON.stringify(entries, null, 2))
  console.log(`[integrate-plasma] components: ${entries.length}`)

  const indexPath = path.join(DATA_DIR, 'index.json')
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
  index.components = index.components.filter((c) => c.project !== PROJECT)
  index.components.push(...entries)
  index.total = index.components.length
  index.stats[PROJECT] = entries.length
  if (!index.projects.includes(PROJECT)) index.projects.push(PROJECT)
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2), 'utf8')
  console.log(`[integrate-plasma] index.json total ${index.total}`)

  updateManifest(manifestRecords, PROJECT)
  updateRegistry(manifestRecords, 'plasma-ui')
}

main()
