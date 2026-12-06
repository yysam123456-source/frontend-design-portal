import type { ProjectMeta } from '../types'

export const projects: ProjectMeta[] = [
  {
    id: 'react-bits',
    name: 'React Bits',
    github: 'https://github.com/DavidHDev/react-bits',
    demoBaseUrl: 'https://reactbits.dev',
    description: 'A large React animation component library with 130+ text effects, UI components, and animated backgrounds across JS/TS and CSS/Tailwind variants.',
    accentColor: '#6366F1',
    tags: ['react', 'animation', 'components', 'text-effects', 'backgrounds'],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'CSS'],
    category: 'animation',
  },
  {
    id: 'animejs',
    name: 'Anime.js',
    github: 'https://github.com/juliangarnier/anime',
    demoBaseUrl: 'https://animejs.com',
    description: 'A lightweight JavaScript animation engine for CSS properties, SVG, DOM attributes, and JavaScript objects with a concise API.',
    accentColor: '#FF4B4B',
    tags: ['javascript', 'animation-engine', 'svg', 'dom'],
    techStack: ['JavaScript', 'ESM', 'UMD'],
    category: 'animation',
  },
  {
    id: 'uiverse',
    name: 'Uiverse',
    github: 'https://github.com/uiverse-io/galaxy',
    demoBaseUrl: 'https://uiverse.io',
    description: 'A community-driven open-source UI element library with 3,000+ copy-ready CSS, HTML, and Tailwind components.',
    accentColor: '#10B981',
    tags: ['css', 'html', 'community', 'buttons', 'cards', 'inputs'],
    techStack: ['HTML', 'CSS', 'Tailwind CSS'],
    category: 'ui-library',
  },
  {
    id: 'animata',
    name: 'Animata',
    github: 'https://github.com/codse/animata',
    demoBaseUrl: 'https://animata.design',
    description: 'A curated collection of handcrafted interactions and visual effects built with Tailwind CSS and React.',
    accentColor: '#F59E0B',
    tags: ['react', 'tailwind', 'framer-motion', 'interactions', 'effects'],
    techStack: ['React', 'Tailwind CSS', 'Framer Motion'],
    category: 'effect',
  },
  {
    id: 'eldoraui',
    name: 'Eldora UI',
    github: 'https://github.com/karthikmudunuri/eldoraui',
    demoBaseUrl: 'https://eldoraui.site',
    description: 'A React UI library for design engineers, built with Next.js and Tailwind CSS in a monorepo architecture.',
    accentColor: '#8B5CF6',
    tags: ['react', 'nextjs', 'tailwind', 'design-engineers', 'monorepo'],
    techStack: ['React', 'Next.js', 'Tailwind CSS', 'TypeScript'],
    category: 'ui-library',
  },
  {
    id: 'zelda-hyrule-ui',
    name: 'Zelda Hyrule UI',
    github: 'https://github.com/chaos-xxl/zelda-hyrule-ui',
    demoBaseUrl: 'https://chaos-xxl.github.io/zelda-hyrule-ui',
    description: 'A Breath of the Wild-inspired React UI component library with 83 dark-theme components and Sheikah-style glow effects.',
    accentColor: '#3CD3FC',
    tags: ['react', 'game-ui', 'zelda', 'dark-theme', 'sheikah'],
    techStack: ['React', 'Vite', 'Less', 'TypeScript'],
    category: 'ui-library',
  },
  {
    id: 'pixel2motion',
    name: 'Pixel2Motion',
    github: 'https://github.com/nolangz/pixel2motion',
    demoBaseUrl: 'https://nolangz.github.io/pixel2motion',
    description: 'An AI logo animation tool that converts pixel logos into smooth SVG artwork and brand motion demos.',
    accentColor: '#EC4899',
    tags: ['python', 'svg', 'logo-animation', 'ai-tool', 'motion'],
    techStack: ['Python', 'SVG', 'CSS Animation'],
    category: 'tool',
  },
  {
    id: 'threeui',
    name: 'ThreeUI',
    github: 'https://github.com/MengTo/threeui',
    demoBaseUrl: 'https://threeui.com',
    description:
      'A Three.js component and template library with interactive shaders, WebGL backgrounds, buttons, text animation, and full landing-page scenes — open-source Community edition with 100+ components.',
    accentColor: '#38BDF8',
    tags: ['threejs', 'webgl', 'shaders', 'landing-pages', 'backgrounds', 'buttons', 'text-animation'],
    techStack: ['React', 'TypeScript', 'Three.js', 'WebGL'],
    category: 'rendering',
  },
  {
    id: 'shaders',
    name: 'Shaders',
    github: 'https://github.com/shader-effects-inc/shaders',
    demoBaseUrl: 'https://shaders.com/docs/components',
    description:
      'A MIT-licensed library of 200 WebGPU effect components for React, Vue, Svelte, Solid and JavaScript. Stack layers, blend and mask them like Figma, then export a component tree from the free editor. Requires WebGPU and client-side rendering.',
    accentColor: '#8B5CF6',
    tags: ['webgpu', 'shader', 'effects', 'react', 'vue', 'svelte', 'mit'],
    techStack: ['WebGPU', 'WGSL', 'React', 'Vue', 'Svelte'],
    category: 'rendering',
  },
  {
    id: 'pixijs',
    name: 'PixiJS',
    github: 'https://github.com/pixijs/pixijs',
    demoBaseUrl: 'https://pixijs.com',
    description: 'The HTML5 Creation Engine: a 2D WebGL rendering library with 500K+ weekly downloads. Features HTML-in-Canvas textures, particle systems, and interactive graphics.',
    accentColor: '#7fd1ff',
    tags: ['webgl', 'canvas', '2d-rendering', 'particles', 'html-in-canvas', 'graphics'],
    techStack: ['TypeScript', 'WebGL', 'Canvas API'],
    category: 'rendering',
  },
  {
    id: 'pixelfx',
    name: 'Pixelfx',
    github: 'https://github.com/patch-gg/pixelfx',
    demoBaseUrl: 'https://patch-gg.github.io/pixelfx/',
    description:
      'A MIT-licensed collection of 244 pixel art effects for canvas games — fire, explosions, magic, lightning, water, weather, transitions and more. Zero dependencies, runtime-rendered on canvas.',
    accentColor: '#FF5D8F',
    tags: ['pixel-art', 'canvas', 'vfx', 'game-dev', 'effects', 'zero-dependency'],
    techStack: ['JavaScript', 'Canvas API', 'ESM'],
    category: 'effect',
  },
  {
    id: 'ascii-rest',
    name: 'ASCII.Art',
    github: 'https://github.com/bas3line/ascii',
    demoBaseUrl: 'https://ascii.rest',
    description:
      'A MIT-licensed library of 245 frame-by-frame ASCII animations across 15 categories — landscapes, logos, Linux distros, physics simulations, creatures and type effects. Each piece is a single <ascii-art> tag, loaded on demand with no build step and no CDN required.',
    accentColor: '#7DD3FC',
    tags: ['ascii-art', 'web-components', 'generative-art', 'animation', 'canvas', 'zero-dependency'],
    techStack: ['JavaScript', 'Web Components', 'Canvas API'],
    category: 'animation',
  },
  {
    id: 'ascii-3d',
    name: 'ASCII 3D',
    github: 'https://github.com/yysam123456-source/frontend-design-portal',
    demoBaseUrl: 'https://frontend-design-portal.pages.dev/ascii-3d/live.html',
    description:
      'Six real-time 3D glyph sculptures built in-house for the portal. Every visible character is an instanced billboard in model space, distributed across a torus knot, terrain, DNA helix, extruded wordmark, Fibonacci shell and a volumetric nebula, with one draw call per scene, four charsets, four palettes, plus a classic screen-space ASCII mode.',
    accentColor: '#7CF7B0',
    tags: ['ascii-art', '3d', 'webgl', 'instanced', 'threejs', 'generative-art', 'sculpture'],
    techStack: ['Three.js', 'WebGL2', 'GLSL', 'TypeScript'],
    category: 'animation',
  },
  {
    id: 'ascii-magic',
    name: 'ASCII Magic',
    github: 'https://github.com/kailashsr38/ascii-magic-art',
    demoBaseUrl: 'https://www.ascii-magic.com/ascii',
    description:
      'A MIT-licensed library of 734 hand-built animated ASCII pieces across 24 categories — landscapes, working interfaces, live charts, explainers, 3D solids, demoscene effects, games and more. Each piece is one ES module and one <ascii-magic-art> tag, with 11 character looks and no build step.',
    accentColor: '#C4B5FD',
    tags: ['ascii-art', 'web-components', 'animated', 'generative-art', 'halftone', 'zero-dependency'],
    techStack: ['JavaScript', 'Web Components', 'Canvas API'],
    category: 'animation',
  },
  {
    id: 'ascii-sharks',
    name: 'Ascii Sharks',
    github: 'https://github.com/stackedlol/ascii-sharks',
    demoBaseUrl: 'https://github.com/stackedlol/ascii-sharks',
    description:
      'A MIT-licensed TypeScript artificial-life demo: schools of tiny ASCII fish (Reynolds boids with alarm contagion and bait-ball milling) hunted by ASCII sharks (hammerhead, thresher, mako, nurse, tiger, zebra and more). Zero dependencies, rendered on canvas.',
    accentColor: '#22D3EE',
    tags: ['ascii-art', 'canvas', 'generative-art', 'boids', 'ocean', 'zero-dependency'],
    techStack: ['TypeScript', 'Canvas API'],
    category: 'animation',
  },
  {
    id: 'pinui',
    name: 'Pin UI',
    github: 'https://github.com/shadcn-labs/Pin-UI',
    demoBaseUrl: 'https://pinui.xyz',
    description:
      'A MIT-licensed library of 30 React components and 11 full-page Blocx, each rebuilt from a design pinned on Pinterest — plain React and CSS with Motion, distributed as shadcn registry files you own.',
    accentColor: '#111111',
    tags: ['react', 'css', 'motion', 'shadcn', 'components', 'page-blocks', 'pinterest'],
    techStack: ['React', 'TypeScript', 'CSS', 'Motion'],
    category: 'ui-library',
  },
  {
    id: 'looseleaf',
    name: 'Looseleaf',
    github: 'https://github.com/kevintngo/looseleaf',
    demoBaseUrl: 'https://kevintngo.github.io/looseleaf/',
    description:
      'A MIT-licensed hand-drawn UI component library: 123 components across 15 categories, 61 blocks, 160 icons and 88 stickers, built on Radix and compatible with shadcn/ui. Every border, shadow and sheet is drawn by an ink engine, with the Kevin Sans handwriting font.',
    accentColor: '#DF6B3C',
    tags: ['hand-drawn', 'sketch', 'ui-components', 'shadcn', 'tailwind', 'design-system'],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Radix UI'],
    category: 'ui-library',
  },
]

export const allTechStacks = Array.from(
  new Set(projects.flatMap((p) => p.techStack))
).sort()

export const allTags = Array.from(
  new Set(projects.flatMap((p) => p.tags))
).sort()

export const allCategories = Array.from(
  new Set(projects.map((p) => p.category))
).sort()
