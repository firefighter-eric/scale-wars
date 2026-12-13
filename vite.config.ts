import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(manifest.version) },
  build: {
    target: ['es2022', 'safari16'],
    license: { fileName: 'licenses.md' },
  },
})
