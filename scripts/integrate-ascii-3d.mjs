import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = path.join(ROOT, 'public', 'data')
const INDEX = path.join(dataDir, 'index.json')

const PROJECT = 'ascii-3d'
const PROJECT_AFTER = 'ascii-rest'

const SCENE_STYLE = ['ascii-art', '3d', 'webgl', 'instanced', 'sculpture', 'generative']
const TECH = ['Three.js', 'WebGL2', 'GLSL', 'TypeScript']

const pieces = [
  {
    slug: 'torus-knot',
    name: 'Torus Knot',
    scene: 'torus-knot',
    description:
      'A trefoil knot sampled along its own surface: thousands of glyph billboards wrap the tube and brighten where the ribbon faces the light. Drag to orbit, scroll to dolly, click to scatter the characters.',
  },
  {
    slug: 'terrain',
    name: 'Contour Terrain',
    scene: 'terrain',
    description:
      'Procedural ridgelines rendered as a living contour map. Every glyph sits on the displaced mesh, so the terrain reads as both chart and landscape while the camera circles it.',
  },
  {
    slug: 'dna-helix',
    name: 'DNA Helix',
    scene: 'dna-helix',
    description:
      'Two phosphate backbones and base-pair rungs built entirely from characters. The double helix turns on its axis; switching the charset re-types the whole molecule in place.',
  },
  {
    slug: 'glyph-logo',
    name: 'Glyph Monument',
    scene: 'glyph-logo',
    description:
      'The word ASCII extruded out of its own letters. Three depth layers separate the lit face from the shadow, and classic mode collapses the monument into a typewriter plate.',
  },
  {
    slug: 'sphere-field',
    name: 'Fibonacci Shell',
    scene: 'sphere-field',
    description:
      'A Fibonacci-distributed sphere with latitude banding, thousands of glyphs deep. Orbit toward the poles to watch the characters compress into concentric rings.',
  },
  {
    slug: 'nebula-volume',
    name: 'Nebula Volume',
    scene: 'nebula-volume',
    description:
      'A noise-carved dust cloud where glyphs fill the volume instead of a surface. Parallax between near and far characters reveals the depth as the camera moves.',
  },
]

function snippet(piece) {
  return `<script type="module" src="/ascii-3d/runtime.js"></script>\n<ascii-3d-scene scene="${piece.scene}" charset="classic" palette="phosphor"></ascii-3d-scene>`
}

function previewUrl(piece) {
  return `/ascii-3d/live.html?scene=${piece.scene}&charset=classic&palette=phosphor&density=0.22&autorotate=1`
}

const full = pieces.map((piece) => ({
  id: `a3d-${piece.slug}`,
  project: PROJECT,
  name: piece.name,
  category: '3d',
  style: SCENE_STYLE,
  techStack: TECH,
  description: piece.description,
  language: 'html',
  previewUrl: previewUrl(piece),
  codeSnippet: { language: 'html', source: snippet(piece) },
}))

const summaries = full.map(({ codeSnippet, ...rest }) => rest)

const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'))
const before = index.components.length
const beforeTotal = index.total

index.projects = index.projects.filter((id) => id !== PROJECT)
const afterIndex = index.projects.indexOf(PROJECT_AFTER)
if (afterIndex >= 0) index.projects.splice(afterIndex + 1, 0, PROJECT)
else index.projects.push(PROJECT)

index.components = index.components.filter((component) => component.project !== PROJECT)
const lastAsciiRest = index.components.reduce(
  (last, component, i) => (component.project === PROJECT_AFTER ? i : last),
  -1,
)
const insertAt = lastAsciiRest >= 0 ? lastAsciiRest + 1 : index.components.length
index.components.splice(insertAt, 0, ...summaries)

index.stats = index.stats || {}
index.stats[PROJECT] = summaries.length
index.total = index.components.length

fs.writeFileSync(path.join(dataDir, `${PROJECT}.json`), `${JSON.stringify(full, null, 2)}\n`)
fs.writeFileSync(INDEX, `${JSON.stringify(index, null, 2)}\n`)

console.log(
  `[ascii-3d] pieces=${full.length} total=${beforeTotal}->${index.total} components=${before}->${index.components.length} projectAt=${index.projects.indexOf(PROJECT)}`,
)
