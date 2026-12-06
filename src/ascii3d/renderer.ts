import * as THREE from 'three'
import { buildGlyphAtlas, toneToGlyph, type CharsetName, type GlyphAtlas } from './glyphs'
import { paletteAt, type PaletteName } from './palettes'
import { createScene, SCENES, type SceneData, type SceneName } from './scenes'

export type RenderMode = 'sculpture' | 'classic'

export interface Ascii3DStats {
  fps: number
  chars: number
  grid: [number, number]
}

export interface Ascii3DOptions {
  canvas: HTMLCanvasElement
  scene?: SceneName
  charset?: CharsetName
  palette?: PaletteName
  mode?: RenderMode
  density?: number
  autoRotate?: boolean
  scale?: number
  onStats?: (stats: Ascii3DStats) => void
  onReady?: () => void
}

const GLYPH_VERT = /* glsl */ `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec3 aColor;
  attribute float aGlyph;
  attribute float aSize;
  attribute float aSeed;
  attribute float aDelay;
  uniform float uTime;
  uniform float uProgress;
  uniform float uBurst;
  uniform vec3 uPointer;
  uniform float uScale;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vGlyph;
  varying float vAlpha;

  void main() {
    float p = clamp((uProgress - aDelay * 0.55) / 0.45, 0.0, 1.0);
    p = 1.0 - pow(1.0 - p, 3.0);
    vec3 scatter = vec3(sin(aSeed * 91.7), cos(aSeed * 57.3), sin(aSeed * 33.1)) * (1.0 - p) * 3.4;
    float breath = sin(uTime * 0.85 + aSeed * 13.7) * 0.008;
    vec3 pos = aPos + aNormal * breath + scatter;
    vec3 away = pos - uPointer;
    float dist = length(away);
    vec3 dir = away / max(dist, 0.0001);
    pos += dir * uBurst * (0.35 + aSeed * 1.1) * (1.0 - smoothstep(0.15, 2.8, dist));
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    float sz = aSize * uScale * p;
    mv.xy += position.xy * sz;
    gl_Position = projectionMatrix * mv;
    vUv = uv;
    vColor = aColor;
    vGlyph = aGlyph;
    float depthFade = 1.0 - smoothstep(12.0, 22.0, -mv.z);
    vAlpha = p * depthFade;
  }
`

const GLYPH_FRAG = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec2 uAtlasGrid;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vGlyph;
  varying float vAlpha;

  void main() {
    float col = mod(vGlyph, uAtlasGrid.x);
    float row = floor(vGlyph / uAtlasGrid.x);
    vec2 auv = vec2((col + vUv.x) / uAtlasGrid.x, 1.0 - (row + (1.0 - vUv.y)) / uAtlasGrid.y);
    float a = texture2D(uAtlas, auv).a;
    if (a < 0.26) discard;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`

const FLAT_VERT = /* glsl */ `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute float aTone;
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vTone;

  void main() {
    vec3 pos = aPos + aNormal * sin(uTime * 0.5 + aSeed * 9.0) * 0.006;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    mv.xy += position.xy * aSize * uScale * 0.72;
    gl_Position = projectionMatrix * mv;
    vTone = aTone;
  }
`

const FLAT_FRAG = /* glsl */ `
  varying float vTone;
  void main() {
    gl_FragColor = vec4(vec3(0.055 + vTone * 0.945), 1.0);
  }
`

const CLASSIC_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const CLASSIC_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D uAtlas;
  uniform vec2 uGrid;
  uniform vec2 uAtlasGrid;
  uniform float uCharsetCount;
  uniform vec3 uInk;
  varying vec2 vUv;

  void main() {
    vec2 g = vUv * uGrid;
    vec2 cell = floor(g);
    vec2 suv = (cell + 0.5) / uGrid;
    float lum = texture2D(tScene, suv).r;
    float idx = floor(clamp(lum, 0.0, 1.0) * (uCharsetCount - 1.0) + 0.5);
    float col = mod(idx, uAtlasGrid.x);
    float row = floor(idx / uAtlasGrid.x);
    vec2 cuv = fract(g);
    cuv.x = (cuv.x - 0.5) / 0.62 + 0.5;
    if (cuv.x < 0.0 || cuv.x > 1.0) discard;
    vec2 auv = vec2((col + cuv.x) / uAtlasGrid.x, 1.0 - (row + (1.0 - cuv.y)) / uAtlasGrid.y);
    float a = texture2D(uAtlas, auv).a;
    if (a < 0.2) discard;
    gl_FragColor = vec4(uInk * (0.55 + lum * 0.7), a);
  }
`


const POINT_VERT = /* glsl */ `
  attribute float aTone;
  uniform float uSize;
  varying float vTone;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = uSize;
    gl_Position = projectionMatrix * mv;
    vTone = aTone;
  }
`

const POINT_FRAG = /* glsl */ `
  varying float vTone;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(vec3(0.05 + vTone * 0.95), 1.0);
  }
`

function makeQuad(): { position: THREE.BufferAttribute; uv: THREE.BufferAttribute; index: number[] } {
  return {
    position: new THREE.BufferAttribute(
      new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
      3,
    ),
    uv: new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2),
    index: [0, 1, 2, 0, 2, 3],
  }
}

/**
 * Sculpture renderer: every character is a billboarded glyph quad placed in
 * model space. A single instanced draw call covers all glyphs; the classic
 * mode reuses the same point cloud, renders it at grid resolution and then
 * maps luminance back to characters on a fullscreen pass.
 */
export class Ascii3DRenderer {
  private readonly canvas: HTMLCanvasElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private readonly group = new THREE.Group()
  private readonly glyphMesh: THREE.Mesh
  private readonly flatMesh: THREE.Mesh
  private readonly uniformPointer = new THREE.Vector3()
  private readonly glyphMaterial: THREE.ShaderMaterial
  private readonly flatMaterial: THREE.ShaderMaterial
  private readonly classicScene = new THREE.Scene()
  private readonly classicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly classicMaterial: THREE.ShaderMaterial
  private readonly raycaster = new THREE.Raycaster()
  private readonly ndc = new THREE.Vector2()
  private readonly target = new THREE.Vector3()
  private readonly tmp = new THREE.Vector3()
  private atlas: GlyphAtlas
  private data: SceneData
  private rt: THREE.WebGLRenderTarget | null = null
  private classicPoints: THREE.Points | null = null
  private rtGrid: [number, number] = [1, 1]
  private rtBuffer = new Uint8Array(4)
  private sceneName: SceneName
  private charsetName: CharsetName
  private paletteName: PaletteName
  private mode: RenderMode
  private density: number
  private autoRotate: boolean
  private autoRotateSpeed = 0.2
  private userScale: number
  private azimuth = 0.55
  private polar = 1.22
  private distance = 7.4
  private targetDistance = 7.4
  private progressStart = 0
  private burst = 0
  private startTime = performance.now()
  private lastFrame = performance.now()
  private frameCount = 0
  private statTimer = 0
  private raf = 0
  private disposed = false
  private dragging = false
  private dragDistance = 0
  private lastPointer = { x: 0, y: 0 }
  private pointers = new Map<number, { x: number; y: number }>()
  private lastPinchDistance = 0
  private resizeObserver?: ResizeObserver
  private viewport = { width: 1, height: 1 }
  private reducedMotion = false
  private onStats?: (stats: Ascii3DStats) => void
  private onReady?: () => void
  private readyCalled = false

  constructor(options: Ascii3DOptions) {
    this.canvas = options.canvas
    this.sceneName = options.scene ?? 'torus-knot'
    this.charsetName = options.charset ?? 'classic'
    this.paletteName = options.palette ?? 'phosphor'
    this.mode = options.mode ?? 'sculpture'
    this.density = Math.max(0.12, Math.min(1.1, options.density ?? 0.32))
    this.autoRotate = options.autoRotate ?? true
    this.userScale = options.scale ?? 1
    this.onStats = options.onStats
    this.onReady = options.onReady
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.setClearColor(0x030509, 1)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    this.camera.position.set(0, 0, this.distance)
    this.scene.add(this.group)

    this.atlas = buildGlyphAtlas(this.charsetName)

    this.glyphMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: this.atlas.texture },
        uAtlasGrid: { value: new THREE.Vector2(this.atlas.cols, this.atlas.rows) },
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uBurst: { value: 0 },
        uPointer: { value: this.uniformPointer },
        uScale: { value: this.userScale },
      },
      vertexShader: GLYPH_VERT,
      fragmentShader: GLYPH_FRAG,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
    })

    this.flatMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: this.userScale },
      },
      vertexShader: FLAT_VERT,
      fragmentShader: FLAT_FRAG,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
    })

    this.classicMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        uAtlas: { value: this.atlas.texture },
        uGrid: { value: new THREE.Vector2(1, 1) },
        uAtlasGrid: { value: new THREE.Vector2(this.atlas.cols, this.atlas.rows) },
        uCharsetCount: { value: this.atlas.count },
        uInk: { value: new THREE.Color(0xb7ffcd) },
      },
      vertexShader: CLASSIC_VERT,
      fragmentShader: CLASSIC_FRAG,
      depthTest: false,
      depthWrite: false,
    })

    const quad = makeQuad()
    const baseGeometry = new THREE.BufferGeometry()
    baseGeometry.setAttribute('position', quad.position)
    baseGeometry.setAttribute('uv', quad.uv)
    baseGeometry.setIndex(quad.index)

    this.glyphMesh = new THREE.Mesh(baseGeometry, this.glyphMaterial)
    this.glyphMesh.frustumCulled = false
    this.flatMesh = new THREE.Mesh(baseGeometry, this.flatMaterial)
    this.flatMesh.frustumCulled = false

    this.group.add(this.glyphMesh)
    this.group.add(this.flatMesh)

    const classicQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.classicMaterial)
    classicQuad.frustumCulled = false
    this.classicScene.add(classicQuad)

    this.data = createScene(this.sceneName, this.effectiveDensity())
    this.buildGeometry()
    this.autoRotateSpeed = this.data.autoRotateSpeed
    this.distance = this.data.distance
    this.targetDistance = this.data.distance
    this.target.set(...this.data.target)
    this.polar = this.data.polar
    this.azimuth = this.data.azimuth
    this.progressStart = performance.now() / 1000
    this.mode = options.mode ?? 'sculpture'
    this.applyModeVisibility()
    this.resize()
    this.bindEvents()
    this.lastFrame = performance.now()
    this.startTime = this.lastFrame
    this.loop()
  }

  private effectiveDensity(): number {
    const mobile = window.matchMedia('(max-width: 720px)').matches
    return this.density * (mobile ? 0.68 : 1)
  }

  /** Glyphs must stay legible: enlarge them with the viewport, then cap. */
  private effectiveScale(): number {
    const height = this.viewport.height || 1
    const viewBoost = Math.max(1, Math.min(2.4, 760 / height))
    return this.userScale * 2.0 * viewBoost
  }

  private buildGeometry(): void {
    const data = this.data
    const chars = new Float32Array(data.count)
    const colors = new Float32Array(data.count * 3)
    for (let i = 0; i < data.count; i += 1) {
      chars[i] = toneToGlyph(data.tones[i], this.atlas.count)
      const [r, g, b] = paletteAt(this.paletteName, data.colorT[i])
      colors[i * 3] = r
      colors[i * 3 + 1] = g
      colors[i * 3 + 2] = b
    }

    const quad = makeQuad()
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute('position', quad.position)
    geometry.setAttribute('uv', quad.uv)
    geometry.setIndex(quad.index)
    geometry.setAttribute('aPos', new THREE.InstancedBufferAttribute(data.positions, 3))
    geometry.setAttribute('aNormal', new THREE.InstancedBufferAttribute(data.normals, 3))
    geometry.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3))
    geometry.setAttribute('aGlyph', new THREE.InstancedBufferAttribute(chars, 1))
    geometry.setAttribute('aTone', new THREE.InstancedBufferAttribute(data.tones, 1))
    geometry.setAttribute('aSize', new THREE.InstancedBufferAttribute(data.sizes, 1))
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(data.seeds, 1))
    geometry.setAttribute('aDelay', new THREE.InstancedBufferAttribute(data.delays, 1))
    geometry.instanceCount = data.count

    const old = this.glyphMesh.geometry
    this.glyphMesh.geometry = geometry
    this.flatMesh.geometry = geometry
    old.dispose()
  }

  private updateGlyphAttribute(): void {
    const geometry = this.glyphMesh.geometry as THREE.InstancedBufferGeometry
    const attr = geometry.getAttribute('aGlyph') as THREE.InstancedBufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < this.data.count; i += 1) {
      arr[i] = toneToGlyph(this.data.tones[i], this.atlas.count)
    }
    attr.needsUpdate = true
  }

  private updateColorAttribute(): void {
    const geometry = this.glyphMesh.geometry as THREE.InstancedBufferGeometry
    const attr = geometry.getAttribute('aColor') as THREE.InstancedBufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < this.data.count; i += 1) {
      const [r, g, b] = paletteAt(this.paletteName, this.data.colorT[i])
      arr[i * 3] = r
      arr[i * 3 + 1] = g
      arr[i * 3 + 2] = b
    }
    attr.needsUpdate = true
  }

  private applyModeVisibility(): void {
    this.glyphMesh.visible = this.mode === 'sculpture'
    this.flatMesh.visible = false
    if (this.classicPoints) this.classicPoints.visible = this.mode === 'classic'
  }

  /**
   * Classic mode needs a continuous luminance field, not the sparse glyph
   * billboards. Build the densest point cloud once per scene and render it at
   * grid resolution, then let the fullscreen pass map luminance to glyphs.
   */
  private ensureClassicPoints(): THREE.Points {
    if (this.classicPoints) return this.classicPoints
    const full = createScene(this.sceneName, 1)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(full.positions, 3))
    geometry.setAttribute('aTone', new THREE.BufferAttribute(full.tones, 1))
    const material = new THREE.ShaderMaterial({
      uniforms: { uSize: { value: 1.6 } },
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      depthTest: true,
      depthWrite: true,
    })
    const points = new THREE.Points(geometry, material)
    points.frustumCulled = false
    points.visible = this.mode === 'classic'
    this.group.add(points)
    this.classicPoints = points
    return points
  }

  private ensureTarget(): THREE.WebGLRenderTarget {
    const width = this.viewport.width
    const height = this.viewport.height
    const cols = width < 720 ? 110 : 180
    const rows = Math.max(64, Math.round((cols * height) / width))
    if (this.rt && this.rtGrid[0] === cols && this.rtGrid[1] === rows) return this.rt
    this.rt?.dispose()
    this.disposeClassicPoints()
    this.rt = new THREE.WebGLRenderTarget(cols, rows, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
    })
    this.rtGrid = [cols, rows]
    this.rtBuffer = new Uint8Array(cols * rows * 4)
    this.classicMaterial.uniforms.tScene.value = this.rt.texture
    this.classicMaterial.uniforms.uGrid.value.set(cols, rows)
    return this.rt
  }

  private renderClassic(): void {
    const rt = this.ensureTarget()
    const points = this.ensureClassicPoints()
    const glyphVisible = this.glyphMesh.visible
    const flatVisible = this.flatMesh.visible
    this.glyphMesh.visible = false
    this.flatMesh.visible = false
    points.visible = true
    this.renderer.setRenderTarget(rt)
    this.renderer.setClearColor(0x000000, 1)
    this.renderer.clear()
    this.renderer.render(this.scene, this.camera)
    this.renderer.setRenderTarget(null)
    this.renderer.setClearColor(0x030509, 1)
    this.renderer.clear()
    this.renderer.render(this.classicScene, this.classicCamera)
    this.glyphMesh.visible = glyphVisible && this.mode === 'sculpture'
    this.flatMesh.visible = flatVisible
    points.visible = this.mode === 'classic'
  }

  private renderSculpture(): void {
    this.renderer.setRenderTarget(null)
    this.renderer.setClearColor(0x030509, 1)
    this.renderer.clear()
    this.renderer.render(this.scene, this.camera)
  }

  private loop = (): void => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000)
    this.lastFrame = now

    const elapsed = (now - this.startTime) / 1000
    const progress = Math.min(1, (now / 1000 - this.progressStart) / 1.35)
    const eased = 1 - Math.pow(1 - progress, 3)

    if (this.autoRotate && !this.reducedMotion) {
      this.azimuth += dt * this.autoRotateSpeed * 1.6
    }
    this.distance += (this.targetDistance - this.distance) * Math.min(1, dt * 4)
    this.updateCamera()

    this.burst *= Math.exp(-dt * 5.6)
    if (this.burst < 0.002) this.burst = 0

    this.glyphMaterial.uniforms.uTime.value = elapsed
    this.glyphMaterial.uniforms.uProgress.value = eased
    this.glyphMaterial.uniforms.uBurst.value = this.burst
    this.flatMaterial.uniforms.uTime.value = elapsed
    this.glyphMaterial.uniforms.uScale.value = this.userScale

    if (this.mode === 'classic') this.renderClassic()
    else this.renderSculpture()

    this.frameCount += 1
    this.statTimer += dt
    if (this.statTimer >= 0.5) {
      const fps = Math.round(this.frameCount / this.statTimer)
      const grid = this.mode === 'classic' ? this.rtGrid : ([0, 0] as [number, number])
      this.onStats?.({ fps, chars: this.data.count, grid })
      this.frameCount = 0
      this.statTimer = 0
    }

    if (!this.readyCalled) {
      this.readyCalled = true
      this.onReady?.()
    }
  }

  private updateCamera(): void {
    const sp = Math.sin(this.polar)
    const cp = Math.cos(this.polar)
    const sa = Math.sin(this.azimuth)
    const ca = Math.cos(this.azimuth)
    this.camera.position.set(
      this.target.x + this.distance * sp * sa,
      this.target.y + this.distance * cp,
      this.target.z + this.distance * sp * ca,
    )
    this.camera.lookAt(this.target)
  }

  private bindEvents(): void {
    this.canvas.style.touchAction = 'none'
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('pointercancel', this.onPointerUp)
    this.canvas.addEventListener('pointerleave', this.onPointerUp)
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
    this.canvas.addEventListener('touchstart', this.onTouchStart, { passive: false })
    this.canvas.addEventListener('touchmove', this.onTouchMove, { passive: false })
    this.canvas.addEventListener('touchend', this.onTouchEnd, { passive: false })
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.canvas)
    window.addEventListener('resize', this.resize)
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerup', this.onPointerUp)
    this.canvas.removeEventListener('pointercancel', this.onPointerUp)
    this.canvas.removeEventListener('pointerleave', this.onPointerUp)
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.canvas.removeEventListener('touchstart', this.onTouchStart)
    this.canvas.removeEventListener('touchmove', this.onTouchMove)
    this.canvas.removeEventListener('touchend', this.onTouchEnd)
    this.resizeObserver?.disconnect()
    window.removeEventListener('resize', this.resize)
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.canvas.setPointerCapture(event.pointerId)
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    this.dragging = true
    this.dragDistance = 0
    this.lastPointer = { x: event.clientX, y: event.clientY }
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (this.pointers.has(event.pointerId)) {
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    }
    if (!this.dragging) return
    if (this.pointers.size > 1) return
    const dx = event.clientX - this.lastPointer.x
    const dy = event.clientY - this.lastPointer.y
    this.lastPointer = { x: event.clientX, y: event.clientY }
    this.dragDistance += Math.abs(dx) + Math.abs(dy)
    this.azimuth -= dx * 0.006
    this.polar = Math.max(0.3, Math.min(Math.PI - 0.3, this.polar - dy * 0.005))
  }

  private onPointerUp = (event: PointerEvent): void => {
    if (this.pointers.has(event.pointerId)) this.pointers.delete(event.pointerId)
    const wasDragging = this.dragging
    this.dragging = false
    if (wasDragging && this.dragDistance < 7 && this.pointers.size === 0 && event.type === 'pointerup') {
      this.triggerBurst(event.clientX, event.clientY)
    }
  }

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault()
    const next = this.targetDistance * (1 + event.deltaY * 0.0012)
    this.targetDistance = Math.max(3.1, Math.min(13.5, next))
  }

  private onTouchStart = (event: TouchEvent): void => {
    if (event.touches.length === 2) {
      this.lastPinchDistance = this.getTouchDistance(event)
    }
  }

  private onTouchMove = (event: TouchEvent): void => {
    if (event.touches.length !== 2) return
    event.preventDefault()
    const dist = this.getTouchDistance(event)
    if (this.lastPinchDistance > 0) {
      const ratio = this.lastPinchDistance / dist
      this.targetDistance = Math.max(3.1, Math.min(13.5, this.targetDistance * ratio))
    }
    this.lastPinchDistance = dist
    this.dragDistance = 10
  }

  private onTouchEnd = (): void => {
    this.lastPinchDistance = 0
  }

  private getTouchDistance(event: TouchEvent): number {
    const a = event.touches[0]
    const b = event.touches[1]
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }

  private triggerBurst(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect()
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(this.ndc, this.camera)
    this.raycaster.ray.at(this.distance, this.tmp)
    this.pointerWorld().copy(this.tmp)
    this.group.worldToLocal(this.pointerWorld())
    this.burst = 1
  }

  private pointerWorld(): THREE.Vector3 {
    return this.uniformPointer
  }

  resize = (): void => {
    if (this.disposed) return
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth)
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight)
    this.viewport = { width, height }
    const scale = this.effectiveScale()
    this.glyphMaterial.uniforms.uScale.value = scale
    this.flatMaterial.uniforms.uScale.value = scale
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.ensureTarget()
  }

  setScene(name: SceneName, density = this.density): void {
    this.sceneName = name
    this.density = density
    this.data = createScene(name, this.effectiveDensity())
    this.disposeClassicPoints()
    this.buildGeometry()
    this.autoRotateSpeed = this.data.autoRotateSpeed
    this.target.set(...this.data.target)
    this.polar = this.data.polar
    this.azimuth = this.data.azimuth
    this.targetDistance = this.data.distance
    this.progressStart = performance.now() / 1000
    this.burst = 0
    this.uniformPointer.set(0, 0, 0)
  }

  setCharset(name: CharsetName): void {
    this.charsetName = name
    const old = this.atlas.texture
    this.atlas = buildGlyphAtlas(name)
    this.glyphMaterial.uniforms.uAtlas.value = this.atlas.texture
    this.glyphMaterial.uniforms.uAtlasGrid.value.set(this.atlas.cols, this.atlas.rows)
    this.classicMaterial.uniforms.uAtlas.value = this.atlas.texture
    this.classicMaterial.uniforms.uAtlasGrid.value.set(this.atlas.cols, this.atlas.rows)
    this.classicMaterial.uniforms.uCharsetCount.value = this.atlas.count
    this.updateGlyphAttribute()
    old.dispose()
  }

  setPalette(name: PaletteName): void {
    this.paletteName = name
    this.updateColorAttribute()
    const ink = new THREE.Color(0xb7ffcd)
    if (name === 'amber') ink.set(0xffd7a0)
    else if (name === 'ice') ink.set(0xd8f2ff)
    else if (name === 'spectrum') ink.set(0xf4ecff)
    this.classicMaterial.uniforms.uInk.value.copy(ink)
  }

  setMode(mode: RenderMode): void {
    this.mode = mode
    this.applyModeVisibility()
  }

  setAutoRotate(value: boolean): void {
    this.autoRotate = value
  }

  setDensity(density: number): void {
    this.setScene(this.sceneName, Math.max(0.12, Math.min(1.1, density)))
  }

  setScale(scale: number): void {
    this.userScale = scale
    const effective = this.effectiveScale()
    this.glyphMaterial.uniforms.uScale.value = effective
    this.flatMaterial.uniforms.uScale.value = effective
  }

  burstAtCenter(): void {
    this.triggerBurst(
      this.canvas.getBoundingClientRect().left + this.canvas.clientWidth / 2,
      this.canvas.getBoundingClientRect().top + this.canvas.clientHeight / 2,
    )
  }

  getStats(): { scene: SceneName; count: number; charset: CharsetName; palette: PaletteName } {
    return {
      scene: this.sceneName,
      count: this.data.count,
      charset: this.charsetName,
      palette: this.paletteName,
    }
  }

  exportText(): string {
    const rt = this.ensureTarget()
    const glyphVisible = this.glyphMesh.visible
    const flatVisible = this.flatMesh.visible
    this.glyphMesh.visible = false
    this.flatMesh.visible = true
    this.renderer.setRenderTarget(rt)
    this.renderer.setClearColor(0x000000, 1)
    this.renderer.clear()
    this.renderer.render(this.scene, this.camera)
    this.renderer.readRenderTargetPixels(rt, 0, 0, this.rtGrid[0], this.rtGrid[1], this.rtBuffer)
    this.renderer.setRenderTarget(null)
    this.renderer.setClearColor(0x030509, 1)
    this.glyphMesh.visible = glyphVisible && this.mode === 'sculpture'
    this.flatMesh.visible = flatVisible || this.mode === 'classic'

    const chars = this.atlas.chars
    const cols = this.rtGrid[0]
    const rows = this.rtGrid[1]
    const lines: string[] = []
    for (let y = rows - 1; y >= 0; y -= 1) {
      let line = ''
      for (let x = 0; x < cols; x += 1) {
        const lum = this.rtBuffer[(y * cols + x) * 4] / 255
        const idx = Math.round(lum * (chars.length - 1))
        line += chars[idx]
      }
      lines.push(line.replace(/\s+$/, ''))
    }
    return lines.join('\n')
  }

  private disposeClassicPoints(): void {
    if (!this.classicPoints) return
    this.classicPoints.geometry.dispose()
    ;(this.classicPoints.material as THREE.Material).dispose()
    this.group.remove(this.classicPoints)
    this.classicPoints = null
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.unbindEvents()
    this.glyphMesh.geometry.dispose()
    this.glyphMaterial.dispose()
    this.flatMaterial.dispose()
    this.classicMaterial.dispose()
    this.atlas.texture.dispose()
    this.rt?.dispose()
    this.disposeClassicPoints()
    this.renderer.dispose()
  }
}

export { SCENES }
export type { SceneName, CharsetName, PaletteName }
