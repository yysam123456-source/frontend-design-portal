import { build } from 'vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Bundles the self-contained live element (Three.js included) into
// public/ascii-3d/runtime.js so both the standalone live page and the card
// iframes can run without a build step or a CDN.
await build({
  root,
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: 'public/ascii-3d',
    emptyOutDir: false,
    target: 'es2020',
    minify: true,
    lib: {
      entry: path.join(root, 'src/ascii3d/live-entry.ts'),
      formats: ['es'],
      fileName: () => 'runtime.js',
    },
  },
})

console.log('[ascii-3d] bundled public/ascii-3d/runtime.js')
