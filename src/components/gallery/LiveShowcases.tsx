import { CATEGORY_META_MAP } from './categoryMeta'
import { assetUrl, LIVE_ACCENT, normalizeText, type Work } from './data'
import MechaDisassembly from '../showcases/MechaDisassembly'
import OrbitalViz from '../OrbitalViz'
import KeyboardConfigShowcase from '../KeyboardConfigShowcase'
import PixiJSShowcase from '../PixiJSShowcase'
import AbyssalDescent from '../showcases/AbyssalDescent'
import AsciiSharksShowcase from '../showcases/AsciiSharksShowcase'
import AsciiRestShowcase from '../showcases/AsciiRestShowcase'
import AsciiMagicShowcase from '../showcases/AsciiMagicShowcase'
import Ascii3DShowcase from '../showcases/Ascii3DShowcase'
import TextFireworksShowcase from '../showcases/TextFireworksShowcase'
import NebulaGalaxyShowcase from '../showcases/NebulaGalaxyShowcase'
import ThreePlanetsShowcase from '../showcases/ThreePlanetsShowcase'

/* ═══════════════════════════════════════════════════════════════
   FXLab LIVE — catalog of the 28 in-site interactive demos.
   Extracted from the retired ShowcasesPage SHOWCASES list (without the works
   browser entry and Fable 76) and merged into the gallery's theme categories,
   tech stacks and search. Clicking a card runs it full-screen.
   ═══════════════════════════════════════════════════════════════ */

export interface LiveShowcase {
  readonly id: string
  readonly label: string
  readonly desc: string
  readonly descEn: string
  readonly icon: string
  readonly group: 'THREE.JS' | 'ASCII' | 'OTHER'
  readonly tags: readonly string[]
  readonly keywords: readonly string[]
  /** Theme category (one of the shared 12 categories) */
  readonly cat: string
  /** Shared tech-stack ids (aligned with astra meta stacks) */
  readonly stackIds: readonly string[]
  /** iframe-hosted demo */
  readonly frame?: boolean
  readonly src?: string
  readonly background?: string
  readonly credit?: string
}

export const LIVE_SHOWCASES: readonly LiveShowcase[] = [
  {
    id: 'ascii-3d',
    label: 'ASCII 3D',
    desc: 'Six glyph sculptures · thousands of instanced characters · one draw call',
    descEn: 'Six glyph sculptures built from thousands of instanced characters, rendered in a single draw call.',
    icon: '▦',
    group: 'ASCII',
    tags: ['Typography', 'Particles', 'Interaction'],
    keywords: ['ASCII', '3D', 'glyph', 'sculpture', 'characters', 'particles', 'webgl', 'instanced'],
    cat: 'visuals',
    stackIds: ['threejs', 'gpu'],
  },
  {
    id: 'nebula',
    label: 'Nebula Core',
    desc: 'Four-arm galaxy',
    descEn: 'A four-arm spiral galaxy particle simulation — an interactive, rotatable nebula.',
    icon: '✦',
    group: 'THREE.JS',
    tags: ['Space', 'Particles', 'Interaction'],
    keywords: ['galaxy', 'nebula', 'spiral', 'milky way', 'particles', 'space'],
    cat: 'visuals',
    stackIds: ['threejs'],
  },
  {
    id: 'sylva-bloom',
    label: 'Sylva — Bloom Trail',
    desc: 'Four flora, four pollinators · a living field log',
    descEn: 'A moss-and-wildflower evolution experiment: bloom trails, fern fronds, pollinators and a living field log.',
    icon: '🌸',
    group: 'THREE.JS',
    tags: ['Nature', 'Interaction', 'Generative'],
    keywords: ['moss', 'bloom trail', 'succession', 'pollinators', 'bee', 'butterfly', 'ladybug', 'dragonfly', 'rewilding', 'bloom'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/sylva-bloom/',
    background: '#4a4d44',
    credit: 'MengTo',
  },
  {
    id: 'mecha',
    label: 'Mecha Breakdown',
    desc: 'Mechanical disassembly',
    descEn: 'An original large-scale mecha teardown: multi-part hull, armor layers, frame, piping and an exploded HUD view.',
    icon: '⚙',
    group: 'OTHER',
    tags: ['Mechanical', 'Interaction'],
    keywords: ['mecha', 'breakdown', 'mechanical', 'structure', 'exploded view', 'hull'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
  },
  {
    id: 'grand-atelier',
    label: 'Grand Atelier',
    desc: 'Playable 3D grand piano with visible mechanics',
    descEn: 'A playable 3D grand piano: the keys drive visible hammers and strings.',
    icon: '🎹',
    group: 'THREE.JS',
    tags: ['Interaction', 'Mechanical', 'Culture'],
    keywords: ['piano', 'instrument', 'playable', 'mechanics', 'grand piano', 'atelier'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/grand-atelier.html',
    background: '#151713',
  },
  {
    id: 'phoenix',
    label: 'Chinese Phoenix Crown',
    desc: 'Seven crowns with physics text curtains',
    descEn: 'Seven Chinese phoenix crowns: kingfisher-feather inlay, pearl strings and physics-driven text curtains.',
    icon: '👑',
    group: 'OTHER',
    tags: ['Culture', 'Typography', 'Interaction'],
    keywords: ['phoenix crown', 'kingfisher', 'chinese style', 'typography', 'crown', 'phoenix'],
    cat: 'visuals',
    stackIds: ['web', 'threejs'],
    frame: true,
    src: '/phoenix-crown.html',
    background: '#0f1420',
  },
  {
    id: 'abyss',
    label: 'Abyssal Descent',
    desc: 'Scroll-driven 3D deep-sea descent',
    descEn: 'A scroll-driven 3D deep-sea descent: from the sunlit zone all the way down to the trench.',
    icon: '🌊',
    group: 'OTHER',
    tags: ['Nature', 'Scroll', 'Atmosphere'],
    keywords: ['deep sea', 'descent', 'ocean', 'scroll', 'abyss', 'trench'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
  },
  {
    id: 'ssf-fog',
    label: 'SSF Screen-Space Fog',
    desc: 'Forest road · height fog · sun scattering',
    descEn: 'A volumetric fog experiment on a forest road: screen-space height fog and sun scattering.',
    icon: '🌫',
    group: 'THREE.JS',
    tags: ['Nature', 'Atmosphere'],
    keywords: ['fog', 'forest', 'height fog', 'scattering', 'volumetric', 'ssf'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/ssf-fog/',
  },
  {
    id: 'sylva',
    label: 'Sylva',
    desc: 'Procedural moss landscape · MengTo',
    descEn: 'A procedural moss landscape: roots, moss and pointer interaction (by MengTo).',
    icon: '🌿',
    group: 'THREE.JS',
    tags: ['Nature', 'Interaction'],
    keywords: ['moss', 'roots', 'nature', 'pointer', 'procedural', 'sylva'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: 'https://mengto.github.io/sylva/',
    background: '#34382f',
    credit: 'MengTo',
  },
  {
    id: 'planets',
    label: 'Three Planets',
    desc: '3D planet carousel',
    descEn: 'A 3D curved carousel of three real-textured planets: click to switch, with rim atmosphere glow.',
    icon: '◐',
    group: 'THREE.JS',
    tags: ['Space', 'Interaction'],
    keywords: ['planet', 'carousel', 'space', 'atmosphere', 'three planets'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
  },
  {
    id: 'orbits',
    label: 'Orbital Orbits',
    desc: 'Satellite orbit viz',
    descEn: 'A satellite orbit visualisation: low Earth orbits and multi-satellite trajectories.',
    icon: '⊕',
    group: 'THREE.JS',
    tags: ['Space', 'Interaction'],
    keywords: ['orbit', 'satellite', 'space', 'trajectory', 'orbits'],
    cat: 'visuals',
    stackIds: ['threejs'],
  },
  {
    id: 'kage',
    label: 'Kage',
    desc: 'MengTo single-file scroll 3D night Kyoto',
    descEn: 'A single-file scrollable 3D night-time Kyoto: Kamo River, torii gates and neon-lit streets (by MengTo).',
    icon: '⛩',
    group: 'THREE.JS',
    tags: ['Architecture', 'Scroll', 'Culture'],
    keywords: ['kyoto', 'night', 'japan', 'torii', 'scroll', 'kage'],
    cat: '3d',
    stackIds: ['threejs'],
    frame: true,
    src: '/kage.html',
    background: '#05070a',
    credit: 'MengTo',
  },
  {
    id: 'building',
    label: 'HK Building Gen',
    desc: 'Procedural Hong Kong buildings (achrefelouafi)',
    descEn: 'Procedural Hong Kong building generation: high-density towers, hanging signs and neon street canyons (by achrefelouafi).',
    icon: '🏙',
    group: 'THREE.JS',
    tags: ['Architecture', 'Culture'],
    keywords: ['hong kong', 'building', 'procedural', 'city', 'neon', 'architecture'],
    cat: '3d',
    stackIds: ['threejs'],
    frame: true,
    src: '/showcases/building/',
    credit: 'achrefelouafi',
  },
  {
    id: 'snow',
    label: 'Snowy Footprints',
    desc: 'Snow terrain + falling snow',
    descEn: 'A snowfield footprint system: walkable snow terrain and a drifting snowfall atmosphere.',
    icon: '❄️',
    group: 'THREE.JS',
    tags: ['Nature', 'Particles', 'Atmosphere'],
    keywords: ['snow', 'footprints', 'terrain', 'winter', 'snowfield'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/snow/',
  },
  {
    id: 'water',
    label: 'Cinematic Water',
    desc: 'Beach water body + dive-under',
    descEn: 'Cinematic beach water: surface refraction, lapping shoreline and an underwater camera.',
    icon: '🌊',
    group: 'THREE.JS',
    tags: ['Fluid', 'Nature'],
    keywords: ['water', 'ocean', 'beach', 'refraction', 'shoreline', 'underwater'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/water/',
  },
  {
    id: 'ocean',
    label: 'FFT Ocean',
    desc: 'JONSWAP spectrum + FFT ocean',
    descEn: 'FFT physical ocean: JONSWAP-spectrum swells and foam in real time.',
    icon: '🌊',
    group: 'THREE.JS',
    tags: ['Fluid', 'Nature'],
    keywords: ['ocean', 'wave', 'FFT', 'spectrum', 'swell', 'foam'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/ocean/',
  },
  {
    id: 'grass',
    label: 'Soil Studio',
    desc: 'Moss grass wind + ground sculpt',
    descEn: 'A grass and soil studio: wind-blown moss grass and sculptable terrain.',
    icon: '🌿',
    group: 'THREE.JS',
    tags: ['Nature', 'Interaction'],
    keywords: ['grass', 'moss', 'wind', 'soil', 'terrain', 'studio'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/grass/',
  },
  {
    id: 'vegetation',
    label: 'WebGPU Ivy',
    desc: 'Ivy grows along drawn paths',
    descEn: 'WebGPU ivy generation: grows and climbs along hand-drawn paths in real time.',
    icon: '🌱',
    group: 'THREE.JS',
    tags: ['Nature', 'Interaction'],
    keywords: ['ivy', 'vine', 'growth', 'webgpu', 'vegetation', 'climbing'],
    cat: '3d',
    stackIds: ['gpu'],
    frame: true,
    src: '/showcases/vegetation/',
  },
  {
    id: 'crystal',
    label: 'WebGPU Crystal',
    desc: 'Amethyst cluster growth brush',
    descEn: 'WebGPU crystal drawing: paint with a brush and amethyst clusters grow along your stroke.',
    icon: '💎',
    group: 'THREE.JS',
    tags: ['Nature', 'Interaction'],
    keywords: ['crystal', 'amethyst', 'webgpu', 'drawing', 'brush'],
    cat: '3d',
    stackIds: ['gpu'],
    frame: true,
    src: '/showcases/crystal/',
  },
  {
    id: 'rain',
    label: 'Rain Studio',
    desc: 'Rain streaks + lightning + puddles',
    descEn: 'A rain studio: rain streaks, lightning and reflective puddles.',
    icon: '⛈',
    group: 'THREE.JS',
    tags: ['Nature', 'Atmosphere', 'Particles'],
    keywords: ['rain', 'lightning', 'puddle', 'weather', 'storm'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/rain/',
  },
  {
    id: 'starfall',
    label: 'Starfall Town',
    desc: 'Living diorama: day-night, seasons, drifting villagers',
    descEn: 'Starfall Town: a living diorama with day-night cycles, four seasons and wandering villagers.',
    icon: '🏘',
    group: 'THREE.JS',
    tags: ['Architecture', 'Nature', 'Particles', 'Atmosphere'],
    keywords: ['town', 'diorama', 'day night', 'seasons', 'starfall', 'village'],
    cat: '3d',
    stackIds: ['threejs', 'gpu'],
    frame: true,
    src: '/showcases/starfall.html',
    background: '#0b1026',
  },
  {
    id: 'looseleaf',
    label: 'Looseleaf Paper Desk',
    desc: 'Hand-drawn UI on a physical paper desk',
    descEn: 'Looseleaf hand-drawn UI: interactive components laid out on a physical paper desk.',
    icon: '📝',
    group: 'THREE.JS',
    tags: ['Interaction', 'Typography', 'Culture'],
    keywords: ['hand-drawn', 'paper', 'paper desk', 'looseleaf', 'sketch', 'desk'],
    cat: 'ui',
    stackIds: ['web', 'threejs'],
    frame: true,
    src: '/looseleaf-showcase.html',
    background: '#a8c8bb',
  },
  {
    id: 'keyboard',
    label: 'Keyboard Config',
    desc: '3D keyboard configurator',
    descEn: 'A 3D keyboard configurator: swap keycaps, colourways and switches in real time.',
    icon: '⌨',
    group: 'THREE.JS',
    tags: ['Mechanical', 'Interaction'],
    keywords: ['keyboard', 'keycaps', 'configurator', 'mechanical', 'switches'],
    cat: 'ui',
    stackIds: ['threejs'],
  },
  {
    id: 'pixijs',
    label: 'PixiJS Playground',
    desc: '2D WebGL rendering engine',
    descEn: 'A PixiJS 2D WebGL playground: interactive particle, sprite and filter experiments.',
    icon: '🎨',
    group: 'OTHER',
    tags: ['Interaction', 'Particles'],
    keywords: ['pixi', '2d', 'webgl', 'particles', 'rendering', 'playground'],
    cat: 'visuals',
    stackIds: ['web'],
  },
  {
    id: 'fireworks',
    label: 'Text Fireworks',
    desc: 'Type → explode → return',
    descEn: 'Text fireworks: the words you type burst into particle fireworks and regroup.',
    icon: '✦',
    group: 'THREE.JS',
    tags: ['Particles', 'Typography'],
    keywords: ['fireworks', 'text', 'particles', 'type', 'celebration'],
    cat: 'visuals',
    stackIds: ['threejs'],
  },
  {
    id: 'ascii-rest',
    label: 'ASCII.Art',
    desc: '245 animated pieces · 15 categories · one tag',
    descEn: 'The ASCII.Art animation collection: frame-by-frame ASCII animations across 15 categories and 245 frames.',
    icon: '🅰',
    group: 'ASCII',
    tags: ['Typography', 'Culture'],
    keywords: ['ASCII', 'ascii art', 'animation', 'frames', 'ascii.rest'],
    cat: 'visuals',
    stackIds: ['web'],
  },
  {
    id: 'ascii-magic',
    label: 'ASCII Magic',
    desc: '734 hand-built pieces · 24 categories · 11 looks',
    descEn: 'ASCII Magic: 734 hand-made ASCII pieces, 24 categories and 11 visual styles.',
    icon: '✦',
    group: 'ASCII',
    tags: ['Typography', 'Culture'],
    keywords: ['ASCII', 'ascii art', 'text art', 'magic', 'ascii magic'],
    cat: 'visuals',
    stackIds: ['web'],
  },
  {
    id: 'ascii',
    label: 'ASCII Ocean',
    desc: '8 ASCII shark species + boids fish (stackedlol)',
    descEn: 'ASCII Ocean: 8 ASCII sharks and Boids fish schools (by stackedlol).',
    icon: '🦈',
    group: 'ASCII',
    tags: ['Typography', 'Nature'],
    keywords: ['ASCII', 'shark', 'fish school', 'ocean', 'boids', 'ascii ocean'],
    cat: 'visuals',
    stackIds: ['web'],
    credit: 'stackedlol',
  },
]

export const LIVE_MAP: Record<string, LiveShowcase> = Object.fromEntries(
  LIVE_SHOWCASES.map((entry) => [entry.id, entry])
)

export function isLiveShowcaseId(id: string | null | undefined): id is string {
  return Boolean(id && LIVE_MAP[id])
}

export const FEATURED_LIVE_IDS = [
  'ascii-3d',
  'nebula',
  'sylva-bloom',
  'mecha',
  'grand-atelier',
  'phoenix',
] as const

/** Convert a LIVE demo into the gallery's unified Work model */
export function buildLiveWork(entry: LiveShowcase, order: number, stackLabels: Map<string, string>): Work {
  const cat = CATEGORY_META_MAP[entry.cat]
  const stacks = entry.stackIds.map((id) => stackLabels.get(id) ?? id)
  const work: Work = {
    kind: 'live',
    key: `live:${entry.id}`,
    collection: 'live',
    rank: order + 1,
    title: entry.label,
    summary: entry.descEn,
    summaryAlt: entry.desc,
    category: entry.cat,
    categoryLabel: cat?.label ?? entry.cat,
    categoryColor: cat?.color ?? LIVE_ACCENT,
    stackIds: [...entry.stackIds],
    stacks,
    forms: ['Live'],
    author: entry.credit ?? 'FXLab',
    credit: entry.credit,
    icon: entry.icon,
    liveId: entry.id,
    keywords: [...entry.keywords, ...entry.tags, entry.group],
    preview: assetUrl(`thumbs/live/${entry.id}.webp`),
    poster: assetUrl(`thumbs/live/${entry.id}.jpg`),
    links: [{ label: 'Live', url: `/live/${entry.id}/` }],
    tools: [],
    authorSays: [],
    searchBlob: normalizeText(
      [
        entry.label,
        entry.desc,
        entry.descEn,
        ...entry.keywords,
        ...entry.tags,
        entry.group,
        entry.credit ?? '',
        'live',
        'interactive',
        'demo',
        'showcase',
        'demo',
        'interactive',
        cat?.label ?? '',
        cat?.labelEn ?? '',
        stacks.join(' '),
      ].join(' ')
    ),
  }
  return work
}

/* Outer container styling for the iframe-hosted demos */
export function LiveShowcaseStage({
  entry,
  onReady,
}: {
  entry: LiveShowcase
  onReady?: () => void
}) {
  if (entry.frame && entry.src) {
    return (
      <div className="absolute inset-0">
        <iframe
          src={entry.src}
          title={`${entry.label}${entry.credit ? ` — ${entry.credit}` : ''}`}
          className="h-full w-full border-0"
          style={{ background: entry.background ?? '#000' }}
          allow="autoplay; fullscreen; webgpu"
          onLoad={onReady}
        />
      </div>
    )
  }

  switch (entry.id) {
    case 'nebula':
      return <NebulaGalaxyShowcase />
    case 'planets':
      return <ThreePlanetsShowcase />
    case 'orbits':
      return <OrbitalViz />
    case 'keyboard':
      return <KeyboardConfigShowcase />
    case 'pixijs':
      return <PixiJSShowcase />
    case 'fireworks':
      return <TextFireworksShowcase />
    case 'mecha':
      return <MechaDisassembly />
    case 'abyss':
      return <AbyssalDescent />
    case 'ascii-rest':
      return <AsciiRestShowcase />
    case 'ascii-magic':
      return <AsciiMagicShowcase />
    case 'ascii':
      return <AsciiSharksShowcase />
    case 'ascii-3d':
      return <Ascii3DShowcase />
    default:
      return null
  }
}