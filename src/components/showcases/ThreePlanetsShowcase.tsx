import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/* Three.js planet carousel with atmosphere scattering (moved out of the retired ShowcasesPage) */
export default function ThreePlanetsShowcase() {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef(1)
  const hoveredRef = useRef<number | null>(null)
  const [planetName, setPlanetName] = useState('Aether Prime')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030308)

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
    camera.position.set(0, 0.8, 10)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    // Stars
    const starsGeo = new THREE.BufferGeometry()
    const starCount = 3000
    const posArr = new Float32Array(starCount * 3)
    const sizeArr = new Float32Array(starCount)
    for (let i = 0; i < starCount; i++) {
      posArr[i * 3] = (Math.random() - 0.5) * 90
      posArr[i * 3 + 1] = (Math.random() - 0.5) * 60
      posArr[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10
      sizeArr[i] = 0.03 + Math.random() * 0.1
    }
    starsGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
    starsGeo.setAttribute('size', new THREE.BufferAttribute(sizeArr, 1))
    const starsMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `attribute float size; varying float vAlpha; void main(){ vAlpha=0.4+0.6*size*10.0; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*(300.0/-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vAlpha; void main(){ float d=distance(gl_PointCoord,vec2(0.5)); if(d>0.5)discard; float a=smoothstep(0.5,0.2,d)*vAlpha; gl_FragColor=vec4(1.0,1.0,1.0,a); }`,
      transparent: true,
      depthWrite: false,
    })
    scene.add(new THREE.Points(starsGeo, starsMat))

    // Planet shaders — real texture + view-space diffuse + rim light
    const vShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main(){
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `
    const fShader = `
      uniform sampler2D uTex;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main(){
        vec3 texColor = texture2D(uTex, vUv).rgb;
        // Minimal lighting: preserve texture's natural baked appearance
        // while adding subtle spherical depth cue via view-space normal
        float facing = max(dot(normalize(vNormal), normalize(vec3(0.0, 0.0, 1.0))), 0.0);
        vec3 litColor = texColor * (0.55 + facing * 0.45);
        // Refined rim light — thin edge glow only
        vec3 viewDir = normalize(vViewPosition);
        float rim = 1.0 - max(dot(normalize(vNormal), viewDir), 0.0);
        rim = pow(rim, 4.0) * uRimStrength * 0.5;
        vec3 finalColor = litColor + uRimColor * rim;
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `

    const geo = new THREE.SphereGeometry(1, 80, 80)

    const texLoader = new THREE.TextureLoader()
    const data = [
      { name: 'Aether Prime', rim: new THREE.Vector3(0.25, 0.6, 1.0), texPath: '/assets/showcases/planet-tex-1.jpg' },
      { name: 'Crimson Nova', rim: new THREE.Vector3(1.0, 0.45, 0.15), texPath: '/assets/showcases/planet-tex-2.jpg' },
      { name: 'Void Echo', rim: new THREE.Vector3(0.7, 0.25, 1.0), texPath: '/assets/showcases/planet-tex-3.jpg' },
    ]

    type Ball = { m: THREE.Mesh; s: number; t: THREE.Vector3; ts: number }
    const balls: Ball[] = []
    let loadedCount = 0

    // 3D arc layout: center ball is front & large, side balls are back & small
    function getLayout(active: number) {
      // active ball: center front
      // left ball: back-left, right ball: back-right
      const layouts: Record<number, { x: number; y: number; z: number; scale: number }[]> = {
        1: [
          { x: 0, y: 0, z: 1.8, scale: 1.3 },   // 0 active
          { x: -3.6, y: 0.25, z: -1.2, scale: 0.82 }, // 1 left-back
          { x: 3.6, y: 0.25, z: -1.2, scale: 0.82 },  // 2 right-back
        ],
        2: [
          { x: 3.6, y: 0.25, z: -1.2, scale: 0.82 },  // 0 right-back
          { x: 0, y: 0, z: 1.8, scale: 1.3 },   // 1 active
          { x: -3.6, y: 0.25, z: -1.2, scale: 0.82 }, // 2 left-back
        ],
        3: [
          { x: -3.6, y: 0.25, z: -1.2, scale: 0.82 }, // 0 left-back
          { x: 3.6, y: 0.25, z: -1.2, scale: 0.82 },  // 1 right-back
          { x: 0, y: 0, z: 1.8, scale: 1.3 },   // 2 active
        ],
      }
      return layouts[active] || layouts[1]
    }

    function setPos(active: number) {
      const layout = getLayout(active)
      balls.forEach((b, i) => {
        b.t.set(layout[i].x, layout[i].y, layout[i].z)
        b.ts = layout[i].scale
      })
      setPlanetName(data[active - 1].name)
    }

    data.forEach((d, i) => {
      texLoader.load(d.texPath, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace
        const mat = new THREE.ShaderMaterial({
          vertexShader: vShader,
          fragmentShader: fShader,
          uniforms: {
            uTex: { value: tex },
            uRimColor: { value: d.rim },
            uRimStrength: { value: 0.7 },
          },
        })
        const mesh = new THREE.Mesh(geo, mat)
        mesh.userData.idx = i + 1
        scene.add(mesh)
        const layout = getLayout(1)[i]
        balls.push({ m: mesh, s: 0.0015 + i * 0.0008, t: new THREE.Vector3(layout.x, layout.y, layout.z), ts: layout.scale })
        mesh.scale.setScalar(layout.scale)
        mesh.position.copy(balls[balls.length - 1].t)

        loadedCount++
        if (loadedCount === data.length) {
          setLoaded(true)
          setPos(1)
        }
      })
    })

    const ray = new THREE.Raycaster()
    const mouse = new THREE.Vector2()

    const onMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
      ray.setFromCamera(mouse, camera)
      const hits = ray.intersectObjects(balls.map(b => b.m))
      hoveredRef.current = hits.length ? hits[0].object.userData.idx : null
      container.style.cursor = hits.length ? 'pointer' : 'default'
    }
    const onClick = () => {
      if (hoveredRef.current) {
        activeRef.current = hoveredRef.current
        setPos(activeRef.current)
      }
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('click', onClick)

    const timer = setInterval(() => {
      activeRef.current = activeRef.current >= 3 ? 1 : activeRef.current + 1
      setPos(activeRef.current)
    }, 6000)

    let raf = 0
    const clock = new THREE.Clock()
    const animate = () => {
      const elapsed = clock.getElapsedTime()
      starsMat.uniforms.uTime.value = elapsed

      balls.forEach((b, i) => {
        b.m.rotation.y += b.s
        // Smooth position lerp
        b.m.position.lerp(b.t, 0.035)
        // Smooth scale lerp
        const cs = b.m.scale.x
        const hoverScale = hoveredRef.current === i + 1 ? 1.12 : 1.0
        const targetScale = b.ts * hoverScale
        const ns = cs + (targetScale - cs) * 0.05
        b.m.scale.setScalar(ns)
        // Subtle floating motion
        b.m.position.y += Math.sin(elapsed * 0.8 + i * 2.1) * 0.0008
      })

      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }
    animate()

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', onResize)

    return () => {
      clearInterval(timer)
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('click', onClick)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className="relative w-full overflow-hidden" style={{ height: '100vh' }}>
      <div ref={containerRef} className="absolute inset-0" />
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center z-20">
          <div className="text-white/50 text-sm tracking-[0.3em]">LOADING WORLDS...</div>
        </div>
      )}
      <div className="absolute top-[8%] left-1/2 -translate-x-1/2 text-center pointer-events-none z-10">
        <h2 className="text-4xl font-black tracking-[0.2em] text-white/90 drop-shadow-lg">THREE PLANETS</h2>
        <p className="mt-2 text-sm tracking-[0.3em] text-cyan-200/50">CLICK TO SWITCH · REAL TEXTURES · 3D ARC</p>
      </div>
      <div className="absolute bottom-[12%] left-1/2 -translate-x-1/2 text-center pointer-events-none z-10">
        <div className="text-2xl font-bold tracking-wider text-white/80 drop-shadow-md">{planetName}</div>
        <div className="mt-1 text-xs tracking-[0.2em] text-white/30">ACTIVE SPHERE</div>
      </div>
    </div>
  )
}
