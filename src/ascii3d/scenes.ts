import * as THREE from 'three'
import { fbm2, fbm3, mulberry32 } from './noise'

export type SceneName =
  | 'torus-knot'
  | 'terrain'
  | 'dna-helix'
  | 'glyph-logo'
  | 'sphere-field'
  | 'nebula-volume'

export interface SceneData {
  name: SceneName
  label: string
  positions: Float32Array
  normals: Float32Array
  tones: Float32Array
  colorT: Float32Array
  sizes: Float32Array
  seeds: Float32Array
  delays: Float32Array
  count: number
  distance: number
  target: [number, number, number]
  autoRotateSpeed: number
  polar: number
  azimuth: number
}

export const SCENES: Record<SceneName, { label: string; hint: string }> = {
  'torus-knot': { label: 'Torus Knot', hint: 'A trefoil knot sampled along its own surface' },
  terrain: { label: 'Terrain', hint: 'Procedural ridgelines read as a contour map' },
  'dna-helix': { label: 'DNA Helix', hint: 'Two phosphate strands with base-pair rungs' },
  'glyph-logo': { label: 'Glyph Logo', hint: 'The word ASCII, extruded from its own glyphs' },
  'sphere-field': { label: 'Sphere Field', hint: 'A Fibonacci shell with latitude banding' },
  'nebula-volume': { label: 'Nebula Volume', hint: 'A dust cloud carved out of noise' },
}

export const SCENE_ORDER: SceneName[] = [
  'torus-knot',
  'terrain',
  'dna-helix',
  'glyph-logo',
  'sphere-field',
  'nebula-volume',
]

type Builder = () => {
  positions: number[]
  normals: number[]
  tones: number[]
  colorT: number[]
  sizes: number[]
  seeds: number[]
  delays: number[]
  distance: number
  target: [number, number, number]
  autoRotateSpeed: number
  polar: number
  azimuth: number
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

function finalize(name: SceneName, built: ReturnType<Builder>, density: number): SceneData {
  const count = built.positions.length / 3
  const max = Math.max(400, Math.floor(count * density))
  const stride = count > max ? count / max : 1
  const positions: number[] = []
  const normals: number[] = []
  const tones: number[] = []
  const colorT: number[] = []
  const sizes: number[] = []
  const seeds: number[] = []
  const delays: number[] = []

  for (let i = 0; i < max; i += 1) {
    const src = Math.min(count - 1, Math.floor(i * stride))
    for (let k = 0; k < 3; k += 1) {
      positions.push(built.positions[src * 3 + k])
      normals.push(built.normals[src * 3 + k])
    }
    tones.push(built.tones[src])
    colorT.push(built.colorT[src])
    sizes.push(built.sizes[src])
    seeds.push(built.seeds[src])
    delays.push(built.delays[src])
  }

  return {
    name,
    label: SCENES[name].label,
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    tones: new Float32Array(tones),
    colorT: new Float32Array(colorT),
    sizes: new Float32Array(sizes),
    seeds: new Float32Array(seeds),
    delays: new Float32Array(delays),
    count: max,
    distance: built.distance,
    target: built.target,
    autoRotateSpeed: built.autoRotateSpeed,
    polar: built.polar,
    azimuth: built.azimuth,
  }
}

function torusKnot(): ReturnType<Builder> {
  const geometry = new THREE.TorusKnotGeometry(1.36, 0.42, 340, 96, 2, 3)
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute
  const nor = geometry.getAttribute('normal') as THREE.BufferAttribute
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute
  const rng = mulberry32(7)
  const out: ReturnType<Builder> = {
    positions: [],
    normals: [],
    tones: [],
    colorT: [],
    sizes: [],
    seeds: [],
    delays: [],
    distance: 7.1,
    target: [0, 0, 0],
    autoRotateSpeed: 0.22,
    polar: 1.2,
    azimuth: 0.55,
  }

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const nx = nor.getX(i)
    const ny = nor.getY(i)
    const nz = nor.getZ(i)
    const u = uv.getX(i)
    out.positions.push(x, y, z)
    out.normals.push(nx, ny, nz)
    // Top-facing ribbon reads brighter, so the knot keeps a lit edge.
    const tone = clamp01(0.34 + 0.52 * (ny * 0.5 + 0.5) + 0.1 * Math.sin(u * Math.PI * 6))
    out.tones.push(tone)
    out.colorT.push(clamp01(u * 0.85 + 0.12 * (ny * 0.5 + 0.5)))
    out.sizes.push(0.052 + rng() * 0.012)
    out.seeds.push(rng())
    out.delays.push(rng())
  }

  geometry.dispose()
  return out
}

function terrain(): ReturnType<Builder> {
  const geometry = new THREE.PlaneGeometry(7.4, 7.4, 200, 200)
  geometry.rotateX(-Math.PI / 2)
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute
  const rng = mulberry32(21)
  const out: ReturnType<Builder> = {
    positions: [],
    normals: [],
    tones: [],
    colorT: [],
    sizes: [],
    seeds: [],
    delays: [],
    distance: 9.4,
    target: [0, 0, 0],
    autoRotateSpeed: 0.14,
    polar: 0.96,
    azimuth: 0.5,
  }

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const base = (fbm2(x * 0.92 + 4.1, z * 0.92 + 2.7, 5) - 0.5) * 1.95
    const dome = 0.32 * Math.exp(-(x * x + z * z) / 5.2)
    const ripple = 0.06 * Math.sin(x * 3.2 + z * 1.7)
    const y = base + dome + ripple
    pos.setY(i, y)
  }
  pos.needsUpdate = true
  geometry.computeVertexNormals()
  const nor = geometry.getAttribute('normal') as THREE.BufferAttribute

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    out.positions.push(x, y, z)
    out.normals.push(nor.getX(i), nor.getY(i), nor.getZ(i))
    const ridge = y / 1.1
    const tone = clamp01(0.26 + 0.5 * (ridge * 0.5 + 0.5) + 0.12 * (0.5 + 0.5 * nor.getY(i)))
    out.tones.push(tone)
    out.colorT.push(clamp01(0.18 + 0.62 * (ridge * 0.5 + 0.5)))
    out.sizes.push(0.043 + rng() * 0.01)
    out.seeds.push(rng())
    out.delays.push(rng())
  }

  geometry.dispose()
  return out
}

function dnaHelix(): ReturnType<Builder> {
  const rng = mulberry32(33)
  const out: ReturnType<Builder> = {
    positions: [],
    normals: [],
    tones: [],
    colorT: [],
    sizes: [],
    seeds: [],
    delays: [],
    distance: 7.2,
    target: [0, 0, 0],
    autoRotateSpeed: 0.3,
    polar: 1.16,
    azimuth: 0.4,
  }
  const turns = 3
  const perStrand = 3000
  const radius = 0.92
  const height = 5.5

  const point = (t: number, phase: number) => {
    const a = t * Math.PI * 2 * turns + phase
    return {
      x: Math.cos(a) * radius,
      y: (t - 0.5) * height,
      z: Math.sin(a) * radius,
      nx: Math.cos(a),
      nz: Math.sin(a),
      a,
    }
  }

  for (let strand = 0; strand < 2; strand += 1) {
    const phase = strand * Math.PI
    for (let i = 0; i < perStrand; i += 1) {
      const t = i / (perStrand - 1)
      const p = point(t, phase)
      out.positions.push(p.x, p.y, p.z)
      out.normals.push(p.nx, 0, p.nz)
      out.tones.push(clamp01(0.4 + 0.45 * Math.sin(t * Math.PI * 9 + strand * 1.7)))
      out.colorT.push(clamp01(0.15 + t * 0.7))
      out.sizes.push(0.042 + rng() * 0.008)
      out.seeds.push(rng())
      out.delays.push(clamp01(t * 0.7 + rng() * 0.3))
    }
  }

  // Base pairs: rungs between the two backbones.
  const pairs = 130
  const perRung = 12
  for (let i = 0; i < pairs; i += 1) {
    const t = i / (pairs - 1)
    for (let j = 0; j < perRung; j += 1) {
      const f = j / (perRung - 1)
      const a = t * Math.PI * 2 * turns
      const x1 = Math.cos(a) * radius
      const z1 = Math.sin(a) * radius
      const x2 = Math.cos(a + Math.PI) * radius
      const z2 = Math.sin(a + Math.PI) * radius
      const x = x1 + (x2 - x1) * f
      const z = z1 + (z2 - z1) * f
      out.positions.push(x, (t - 0.5) * height, z)
      out.normals.push(0, 1, 0)
      out.tones.push(clamp01(0.3 + 0.4 * Math.sin(f * Math.PI)))
      out.colorT.push(clamp01(0.55 + 0.2 * f))
      out.sizes.push(0.032 + rng() * 0.006)
      out.seeds.push(rng())
      out.delays.push(rng())
    }
  }

  return out
}

function glyphLogo(): ReturnType<Builder> {
  const rng = mulberry32(51)
  const out: ReturnType<Builder> = {
    positions: [],
    normals: [],
    tones: [],
    colorT: [],
    sizes: [],
    seeds: [],
    delays: [],
    distance: 7.4,
    target: [0, 0, 0],
    autoRotateSpeed: 0.035,
    polar: 1.2,
    azimuth: 0,
  }

  const w = 1200
  const h = 360
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas is unavailable for the logo sampler')
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 250px ui-monospace, "Arial Black", Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ASCII', w / 2, h / 2 + 4)
  const pixels = ctx.getImageData(0, 0, w, h).data

  const step = 4
  const layers = [-0.1, 0, 0.1]
  for (let layer = 0; layer < layers.length; layer += 1) {
    const z = layers[layer]
    for (let py = 0; py < h; py += step) {
      for (let px = 0; px < w; px += step) {
        const alpha = pixels[(py * w + px) * 4 + 3]
        if (alpha < 70) continue
        const x = (px / w - 0.5) * 6.6
        const y = -(py / h - 0.5) * 2.3
        out.positions.push(x, y, z)
        out.normals.push(0, 0, 1)
        const tone = clamp01(0.55 + (alpha / 255) * 0.38 + (layer === 1 ? 0.08 : 0))
        out.tones.push(tone)
        out.colorT.push(clamp01(0.55 + (px / w) * 0.4 + layer * 0.04))
        out.sizes.push(0.0105 + rng() * 0.0025)
        out.seeds.push(rng())
        out.delays.push(clamp01(px / w * 0.6 + rng() * 0.3))
      }
    }
  }

  return out
}

function sphereField(): ReturnType<Builder> {
  const rng = mulberry32(67)
  const out: ReturnType<Builder> = {
    positions: [],
    normals: [],
    tones: [],
    colorT: [],
    sizes: [],
    seeds: [],
    delays: [],
    distance: 7.3,
    target: [0, 0, 0],
    autoRotateSpeed: 0.24,
    polar: 1.18,
    azimuth: 0.55,
  }
  const n = 11000
  const golden = Math.PI * (3 - Math.sqrt(5))
  const radius = 1.95

  for (let i = 0; i < n; i += 1) {
    const y = 1 - (i / (n - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    const x = Math.cos(theta) * r
    const z = Math.sin(theta) * r
    out.positions.push(x * radius, y * radius, z * radius)
    out.normals.push(x, y, z)
    const band = i % 19 === 0 ? 0.16 : 0
    out.tones.push(clamp01(0.3 + 0.45 * (y * 0.5 + 0.5) + band))
    out.colorT.push(clamp01(0.5 + 0.45 * (y * 0.5 + 0.5) + 0.05 * Math.sin(theta * 3)))
    out.sizes.push(0.042 + rng() * 0.009)
    out.seeds.push(rng())
    out.delays.push(clamp01((y * 0.5 + 0.5) * 0.5 + rng() * 0.5))
  }

  return out
}

function nebulaVolume(): ReturnType<Builder> {
  const rng = mulberry32(83)
  const out: ReturnType<Builder> = {
    positions: [],
    normals: [],
    tones: [],
    colorT: [],
    sizes: [],
    seeds: [],
    delays: [],
    distance: 7.6,
    target: [0, 0, 0],
    autoRotateSpeed: 0.19,
    polar: 1.1,
    azimuth: 0.6,
  }
  const target = 26000
  const maxTries = 130000
  const radius = 3.1

  for (let i = 0; i < maxTries && out.positions.length / 3 < target; i += 1) {
    const x = (rng() * 2 - 1) * radius
    const y = (rng() * 2 - 1) * radius * 0.55
    const z = (rng() * 2 - 1) * radius * 0.85
    const r = Math.sqrt(x * x + y * y + z * z) / radius
    if (r > 1) continue
    const density = fbm3(x * 1.8 + 2.4, y * 1.8 + 1.1, z * 1.8 + 3.6, 5)
    if (density < 0.5 + rng() * 0.05) continue
    out.positions.push(x, y, z)
    out.normals.push(x / (r || 1), y / (r || 1), z / (r || 1))
    out.tones.push(clamp01(0.12 + density * 0.9 + rng() * 0.08))
    out.colorT.push(clamp01(0.25 + r * 0.5 + density * 0.3))
    out.sizes.push(0.03 + density * 0.05 + rng() * 0.02)
    out.seeds.push(rng())
    out.delays.push(rng())
  }

  return out
}

const BUILDERS: Record<SceneName, Builder> = {
  'torus-knot': torusKnot,
  terrain,
  'dna-helix': dnaHelix,
  'glyph-logo': glyphLogo,
  'sphere-field': sphereField,
  'nebula-volume': nebulaVolume,
}

export function createScene(name: SceneName, density = 1): SceneData {
  return finalize(name, BUILDERS[name](), density)
}

export function nextScene(current: SceneName): SceneName {
  return SCENE_ORDER[(SCENE_ORDER.indexOf(current) + 1) % SCENE_ORDER.length]
}
