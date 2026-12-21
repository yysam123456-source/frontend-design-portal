// Sketchbook UI 增量集成：22 个手绘风 React 组件 → vendor + 真实预览 + 组件库数据。
// 上游源：repos/sketchbook-ui/src（MIT, SarthakRawat-1/sketchbook-ui）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(HERE, '..')
const SRC = path.join(ROOT, 'repos', 'sketchbook-ui', 'src')
const DATA_DIR = path.join(ROOT, 'public', 'data')
const GEN_DIR = path.join(ROOT, 'src', 'generated')
const VENDOR = path.join(GEN_DIR, 'vendor', 'sketchbook')
const PREVIEW_DIR = path.join(GEN_DIR, 'previews', 'sketchbook-ui')

const PROJECT = 'sketchbook-ui'
const SITE = 'https://sarthakrawat-1.github.io/sketchbook-ui/'

const COMPONENTS = [
  { name: 'accordion', title: 'Accordion', category: 'accordion', desc: 'Collapsible FAQ panels with hand-numbered titles, wobbly borders and paper textures.', demo: `<Accordion maxWidth="620px">
  <AccordionItem title="What makes a sketch feel alive?" defaultOpen number={1}><p style={P}>Uneven strokes, paper grain and a little motion. Every border is drawn as an SVG path that gently wobbles on hover.</p></AccordionItem>
  <AccordionItem title="Can I restyle the palette?" number={2}><p style={P}>Yes. Pass a colors object to swap paper, ink and accent values without touching the drawing logic.</p></AccordionItem>
  <AccordionItem title="Does it work with Tailwind?" number={3}><p style={P}>The components ship their own CSS. Tailwind is optional — bring it only if you want utility classes.</p></AccordionItem>
</Accordion>`, imports: `import { Accordion, AccordionItem } from '../../vendor/sketchbook/components/accordion'` },
  { name: 'avatar', title: 'Avatar', category: 'cards', desc: 'Hand-drawn portrait frames in three sizes and two shapes, with initials fallback and sketchy borders.', demo: `<div style={{display:'flex',alignItems:'center',gap:28}}>
  <Avatar initials="AR" size="lg" />
  <Avatar initials="LM" size="md" shape="square" />
  <Avatar initials="SK" size="sm" />
  <Avatar initials="FX" width={92} showShadow fallbackBg="#fde8c8" />
</div>`, imports: `import { Avatar } from '../../vendor/sketchbook/components/avatar'` },
  { name: 'badge', title: 'Badge', category: 'badges', desc: 'Status pills with five semantic variants, wobbling borders and optional soft shadows.', demo: `<div style={{display:'flex',flexWrap:'wrap',gap:16,alignItems:'center',justifyContent:'center'}}>
  <Badge variant="default" size="md">Draft</Badge>
  <Badge variant="success" size="md">Published</Badge>
  <Badge variant="warning" size="md">Beta</Badge>
  <Badge variant="error" size="md">Archived</Badge>
  <Badge variant="info" size="md">New</Badge>
</div>`, imports: `import { Badge } from '../../vendor/sketchbook/components/badge'` },
  { name: 'button', title: 'Button', category: 'buttons', desc: 'Notebook-style buttons drawn as SVG outlines that tilt and lift on hover, in three sizes.', demo: `<div style={{display:'flex',alignItems:'center',gap:22,flexWrap:'wrap',justifyContent:'center'}}>
  <Button size="sm">Small note</Button>
  <Button size="md">Start sketching</Button>
  <Button size="lg">Open notebook</Button>
</div>`, imports: `import { Button } from '../../vendor/sketchbook/components/button'` },
  { name: 'card', title: 'Card', category: 'cards', desc: 'Paper, notebook and sticky-note surfaces with hand-drawn frames and optional tape corners.', demo: `<div style={{display:'flex',gap:22,alignItems:'stretch',flexWrap:'wrap',justifyContent:'center'}}>
  <Card variant="paper" style={{width:220,padding:22}}><h3 style={H}>Field Notes</h3><p style={P}>A clean sheet for quiet ideas and margin doodles.</p></Card>
  <Card variant="notebook" style={{width:220,padding:22}}><h3 style={H}>Sketch Log</h3><p style={P}>Ruled paper with a red margin line, ready for a daily log.</p></Card>
  <Card variant="sticky" style={{width:220,padding:22}}><h3 style={H}>Remember</h3><p style={P}>A warm sticky note that looks pinned to the desk.</p></Card>
</div>`, imports: `import { Card } from '../../vendor/sketchbook/components/card'` },
  { name: 'checkbox', title: 'Checkbox', category: 'checkboxes', desc: 'Sketchy check boxes with animated hand-drawn ticks, labels and three sizes.', demo: `<CheckboxDemo />`, imports: `import { Checkbox } from '../../vendor/sketchbook/components/checkbox'`, extra: `function CheckboxDemo(){const [a,setA]=useState(true);const [b,setB]=useState(false);const [c,setC]=useState(true);return (<div style={{display:'flex',flexDirection:'column',gap:16}}><Checkbox label="Sketch the layout first" checked={a} onChange={setA}/><Checkbox label="Add paper grain" checked={b} onChange={setB}/><Checkbox label="Ship the prototype" checked={c} onChange={setC}/></div>)}` },
  { name: 'datepicker', title: 'DatePicker', category: 'inputs', desc: 'A hand-drawn calendar popover with month navigation, today shortcut and sketched weekday labels.', demo: `<DatePickerDemo />`, imports: `import { DatePicker } from '../../vendor/sketchbook/components/datepicker'`, extra: `function DatePickerDemo(){const [d,setD]=useState(new Date(2026,11,21));return (<div style={{minHeight:330,display:'flex',justifyContent:'center',alignItems:'flex-start'}}><DatePicker label="Launch date" value={d} onChange={setD} placeholder="Pick a date…"/></div>)}`, bodyStyle: `'flex-start'` },
  { name: 'divider', title: 'Divider', category: 'divider', desc: 'Hand-drawn separators in scribble, dashed, dots and zigzag styles for both orientations.', demo: `<div style={{width:'100%',maxWidth:520,display:'flex',flexDirection:'column',gap:26}}>
  <Divider variant="scribble" />
  <Divider variant="dashed" />
  <Divider variant="dots" />
  <Divider variant="zigzag" />
</div>`, imports: `import { Divider } from '../../vendor/sketchbook/components/divider'` },
  { name: 'dropdown', title: 'Dropdown', category: 'dropdowns', desc: 'A sketched popover menu with pencil icons, hover states and danger actions.', demo: `<DropdownDemo />`, imports: `import { Dropdown } from '../../vendor/sketchbook/components/dropdown'`, extra: `function DropdownDemo(){return (<div style={{height:260,display:'flex',justifyContent:'center',alignItems:'flex-start'}}><Dropdown triggerText="Note actions" triggerIcon="dots" items={[{label:'Edit note',icon:'edit'},{label:'Duplicate',icon:'duplicate'},{label:'Share',icon:'share'},{label:'Delete',icon:'delete',danger:true}]} /></div>)}`, bodyStyle: `'flex-start'` },
  { name: 'input', title: 'Input', category: 'inputs', desc: 'A hand-drawn text field with floating sketch label, focus underline and three sizes.', demo: `<div style={{display:'flex',flexDirection:'column',gap:20,width:'100%',maxWidth:420}}>
  <Input label="Your name" placeholder="Ada Lovelace" />
  <Input label="Email" placeholder="ada@example.com" size="lg" />
</div>`, imports: `import { Input } from '../../vendor/sketchbook/components/input'` },
  { name: 'modal', title: 'Modal', category: 'overlays', desc: 'A paper or notebook dialog with hand-drawn frame, backdrop and keyboard escape handling.', demo: `<ModalDemo />`, imports: `import { Modal } from '../../vendor/sketchbook/components/modal'`, extra: `function ModalDemo(){const [open,setOpen]=useState(false);return (<div style={{position:'relative',width:'100%',minHeight:360,display:'flex',alignItems:'center',justifyContent:'center'}}><button onClick={()=>setOpen(true)} style={BTN_SOLID}>Open dialog</button><div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center'}}><Modal isOpen={open} onClose={()=>setOpen(false)} title="Publish this page?" size="sm" footer={<div style={{display:'flex',gap:12,justifyContent:'flex-end'}}><button onClick={()=>setOpen(false)} style={BTN_GHOST}>Not yet</button><button onClick={()=>setOpen(false)} style={BTN_SOLID}>Publish</button></div>}><p style={P}>Your changes will be saved to the shared sketchbook and visible to everyone with the link.</p></Modal></div></div>)}` },
  { name: 'progress', title: 'Progress', category: 'loaders', desc: 'Sketchy progress bars with hatching, crosshatch, dots and scribble fills plus percentage labels.', demo: `<div style={{width:'100%',maxWidth:520,display:'flex',flexDirection:'column',gap:24}}>
  <Progress value={72} label="Sketchbook pages" variant="hatching" />
  <Progress value={46} label="Ink budget" variant="crosshatch" />
  <Progress value={88} label="Ideas captured" variant="dots" />
</div>`, imports: `import { Progress } from '../../vendor/sketchbook/components/progress'` },
  { name: 'radio', title: 'Radio', category: 'radio-buttons', desc: 'Hand-drawn radio groups with pencilled circles, hover wobble and three sizes.', demo: `<RadioGroupDemo />`, imports: `import { RadioGroup } from '../../vendor/sketchbook/components/radio'`, extra: `function RadioGroupDemo(){const [v,setV]=useState('paper');return (<RadioGroup name="paper-type" value={v} onChange={setV} options={[{value:'paper',label:'Cold-press paper'},{value:'notebook',label:'Ruled notebook'},{value:'grid',label:'Graph paper'}]} />)}` },
  { name: 'select', title: 'Select', category: 'inputs', desc: 'A hand-drawn select menu with custom popover, check marks and three sizes.', demo: `<SelectDemo />`, imports: `import { Select } from '../../vendor/sketchbook/components/select'`, extra: `function SelectDemo(){const [v,setV]=useState('pencil');return (<div style={{width:'100%',maxWidth:380,minHeight:240}}><Select value={v} onChange={setV} options={[{value:'pencil',label:'Pencil — soft graphite'},{value:'ink',label:'Ink — dip pen'},{value:'marker',label:'Marker — chisel tip'}]} placeholder="Choose a medium…" /></div>)}`, bodyStyle: `'flex-start'` },
  { name: 'skeleton', title: 'Skeleton', category: 'loaders', desc: 'Animated pencil-hatched placeholders for text lines, avatars and full cards.', demo: `<div style={{width:'100%',maxWidth:480,display:'flex',flexDirection:'column',gap:20}}>
  <div style={{display:'flex',gap:14,alignItems:'center'}}><Skeleton variant="avatar" height={52} /><div style={{flex:1}}><SkeletonText lines={2} /></div></div>
  <SkeletonCard showAvatar animated />
</div>`, imports: `import { Skeleton, SkeletonText, SkeletonCard } from '../../vendor/sketchbook/components/skeleton'` },
  { name: 'slider', title: 'Slider', category: 'inputs', desc: 'A hand-drawn range slider with sketch hatched track, tilted thumb and live value.', demo: `<SliderDemo />`, imports: `import { Slider } from '../../vendor/sketchbook/components/slider'`, extra: `function SliderDemo(){const [v,setV]=useState(64);return (<div style={{width:'100%',maxWidth:440}}><Slider min={0} max={100} step={1} value={v} onChange={setV} label="Ink density" /></div>)}` },
  { name: 'spinner', title: 'Spinner', category: 'loaders', desc: 'Four looping hand-drawn loading spinners: circle, spiral, hourglass and dots.', demo: `<div style={{display:'flex',gap:34,alignItems:'center',flexWrap:'wrap',justifyContent:'center'}}>
  <Spinner variant="circle" size="md" />
  <Spinner variant="spiral" size="md" />
  <Spinner variant="hourglass" size="md" />
  <Spinner variant="dots" size="md" />
</div>`, imports: `import { Spinner } from '../../vendor/sketchbook/components/spinner'` },
  { name: 'switch', title: 'Switch', category: 'toggle-switches', desc: 'Hand-drawn toggle switches with animated pencil thumb, labels and three sizes.', demo: `<SwitchDemo />`, imports: `import { Switch } from '../../vendor/sketchbook/components/switch'`, extra: `function SwitchDemo(){const [a,setA]=useState(true);const [b,setB]=useState(false);return (<div style={{display:'flex',flexDirection:'column',gap:16}}><Switch label="Paper grain" checked={a} onChange={e=>setA(e.target.checked)}/><Switch label="Wobble on hover" checked={b} onChange={e=>setB(e.target.checked)}/><Switch label="Ink mode" size="sm" /></div>)}` },
  { name: 'tabs', title: 'Tabs', category: 'tabs', desc: 'Folder, underline and pill tabs with paper, notebook or sticky content panels.', demo: `<div style={{width:'100%',maxWidth:560}}><Tabs variant="folder" items={[{value:'sketch',label:'Sketch',content:<p style={P}>Rough pencils, loose lines and a page full of possibilities.</p>},{value:'ink',label:'Ink',content:<p style={P}>Confident contours and solid blacks — the drawing takes its final shape.</p>},{value:'color',label:'Color',content:<p style={P}>Warm washes and gouache accents bring the page to life.</p>}]} /></div>`, imports: `import { Tabs } from '../../vendor/sketchbook/components/tabs'` },
  { name: 'textarea', title: 'Textarea', category: 'inputs', desc: 'A notebook-ruled textarea with red margin line, sketch frame and three sizes.', demo: `<div style={{width:'100%',maxWidth:460}}><Textarea label="Session notes" placeholder="Today I sketched…" showLines showMargin defaultValue="Warm-up: 20 quick contour drawings." /></div>`, imports: `import { Textarea } from '../../vendor/sketchbook/components/textarea'` },
  { name: 'toast', title: 'Toast', category: 'notifications', desc: 'Paper-slip notifications with tape strips, four semantic variants and dismiss controls.', demo: `<ToastContainer toasts={[{id:'t1',message:'Saved to your sketchbook.',variant:'success'},{id:'t2',message:'Ink is running low — refill soon.',variant:'warning'},{id:'t3',message:'Could not reach the paper tray.',variant:'error'}]} onDismiss={()=>{}} style={{position:'relative',top:'auto',right:'auto',left:'auto',bottom:'auto',transform:'none',maxWidth:'100%',alignItems:'center'}} />`, imports: `import { ToastContainer } from '../../vendor/sketchbook/components/toast'` },
  { name: 'tooltip', title: 'Tooltip', category: 'tooltips', desc: 'Speech-bubble tooltips in four placements with sketchy tails and open-state control.', demo: `<div style={{display:'flex',gap:24,alignItems:'center',flexWrap:'wrap',justifyContent:'center',padding:'40px 0'}}>
  <Tooltip content="This is a pencil tip" placement="top" open><button style={BTN_GHOST}>Top</button></Tooltip>
  <Tooltip content="A paper clip note" placement="bottom" open><button style={BTN_GHOST}>Bottom</button></Tooltip>
  <Tooltip content="Margin doodle" placement="right" open><button style={BTN_GHOST}>Right</button></Tooltip>
</div>`, imports: `import { Tooltip } from '../../vendor/sketchbook/components/tooltip'` },
]

const PREAMBLE = `const P: React.CSSProperties = { margin: 0, lineHeight: 1.65, color: '#4a4038', fontSize: 16 }
const H: React.CSSProperties = { margin: '0 0 8px', fontFamily: 'Caveat, cursive', fontSize: 26, color: '#2a2a2a' }
const BTN_GHOST: React.CSSProperties = { fontFamily: 'Caveat, cursive', fontSize: 22, padding: '8px 20px', border: '2px solid #2a2a2a', borderRadius: 12, background: '#faf7f0', color: '#2a2a2a', cursor: 'pointer' }
const BTN_SOLID: React.CSSProperties = { fontFamily: 'Caveat, cursive', fontSize: 22, padding: '8px 20px', border: '2px solid #2a2a2a', borderRadius: 12, background: '#2a2a2a', color: '#faf7f0', cursor: 'pointer' }`

function previewSource(c) {
  return `// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
${c.imports}
import { SketchProvider } from '../../vendor/sketchbook/lib'
import '../../vendor/sketchbook/styles/globals.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/500.css'
import '@fontsource/caveat/600.css'
import '@fontsource/caveat/700.css'

${PREAMBLE}
${c.extra || ''}

function Demo() {
  return (
    ${c.demo}
  )
}

export default function Preview({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <div aria-hidden="true" className="pointer-events-none flex h-full w-full items-center justify-center overflow-hidden" style={{ background: '#faf7f0' }}>
        <div style={{ width: 760, height: 428, flex: 'none', transform: 'scale(0.42)', transformOrigin: 'center' }}>
          <SketchProvider>
            <div style={{ width: 760, height: 428, display: 'flex', alignItems: ${c.bodyStyle || "'center'"}, justifyContent: 'center', padding: 28, boxSizing: 'border-box', background: '#faf7f0', overflow: 'hidden' }}>
              <Demo />
            </div>
          </SketchProvider>
        </div>
      </div>
    )
  }
  return (
    <div data-preview-stage="sketchbook" style={{ background: '#faf7f0', padding: '32px 24px', display: 'flex', justifyContent: 'center', alignItems: ${c.bodyStyle || "'center'"}, minHeight: 380, boxSizing: 'border-box' }}>
      <SketchProvider>
        <Demo />
      </SketchProvider>
    </div>
  )
}
`
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content, 'utf8')
}

async function main() {
  if (!fs.existsSync(SRC)) {
    console.log('[integrate-sketchbook] repos/sketchbook-ui/src missing. Copy upstream src first.')
    return
  }
  // 1. vendor: components (without stories), lib, styles (font @import stripped — site uses @fontsource)
  fs.rmSync(VENDOR, { recursive: true, force: true })
  const compSrc = path.join(SRC, 'components')
  for (const dir of fs.readdirSync(compSrc)) {
    const from = path.join(compSrc, dir)
    if (!fs.statSync(from).isDirectory()) continue
    const to = path.join(VENDOR, 'components', dir)
    fs.mkdirSync(to, { recursive: true })
    for (const f of fs.readdirSync(from)) {
      if (f.includes('.stories.')) continue
      fs.copyFileSync(path.join(from, f), path.join(to, f))
    }
  }
  fs.cpSync(path.join(SRC, 'lib'), path.join(VENDOR, 'lib'), { recursive: true })
  const css = fs.readFileSync(path.join(SRC, 'styles', 'globals.css'), 'utf8')
  write(path.join(VENDOR, 'styles', 'globals.css'), css)

  // 2. previews
  fs.rmSync(PREVIEW_DIR, { recursive: true, force: true })
  const entries = []
  const manifestRecords = []
  for (const c of COMPONENTS) {
    const id = `sk-${c.name}`
    write(path.join(PREVIEW_DIR, `${id}.tsx`), previewSource(c))
    entries.push({
      id,
      project: PROJECT,
      name: c.title,
      category: c.category,
      style: ['sketchbook', 'pencil-sketch', 'paper', 'hand-drawn'],
      techStack: ['React', 'TypeScript', 'SVG', 'CSS'],
      description: c.desc,
      language: 'tsx',
      demoUrl: SITE,
      codeSnippet: {
        language: 'tsx',
        source: `// ${c.title} — Sketchbook UI (MIT · SarthakRawat-1/sketchbook-ui)\n// Live preview is bundled from the original component source.\n${c.imports}\n`,
        dependencies: ['react', 'clsx', 'tailwind-merge'],
      },
    })
    manifestRecords.push({ id, project: PROJECT, kind: 'react-generated', status: 'ready', entry: `./previews/sketchbook-ui/${id}` })
  }
  write(path.join(DATA_DIR, `${PROJECT}.json`), JSON.stringify(entries, null, 2))
  console.log(`[integrate-sketchbook] components: ${entries.length}`)

  // 3. index.json
  const indexPath = path.join(DATA_DIR, 'index.json')
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
  index.components = index.components.filter((c) => c.project !== PROJECT)
  index.components.push(...entries)
  index.total = index.components.length
  index.stats[PROJECT] = entries.length
  if (!index.projects.includes(PROJECT)) index.projects.push(PROJECT)
  cutProjectMetadata(index)
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2), 'utf8')
  console.log(`[integrate-sketchbook] index.json total ${index.total}`)

  // 4. preview manifest json + ts + registry
  updateManifest(manifestRecords, PROJECT)
  updateRegistry(manifestRecords, 'sketchbook-ui')
}

function cutProjectMetadata(index) {}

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
  const closeIdx = regLines.findIndex((l, i) => i > anchorIdx && l.trim() === '}')
  const lines = manifestRecords
    .filter((r) => r.status === 'ready')
    .map((r) => `  ${JSON.stringify(r.id)}: () => import('./previews/${folder}/${r.id}'),`)
  const ids = new Set(manifestRecords.map((r) => r.id))
  const filtered = regLines.filter((l) => {
    const m = l.trim().match(/^"([^"]+)":/)
    return !(m && ids.has(m[1]))
  })
  const newCloseIdx = filtered.findIndex((l, i) => i > anchorIdx && l.trim() === '}')
  filtered.splice(newCloseIdx, 0, ...lines)
  fs.writeFileSync(registryPath, filtered.join('\n'), 'utf8')
  return
}

main()
