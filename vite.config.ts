import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(manifest.version) },
  build: {
    target: ['es2022', 'safari16'],
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// },
            { name: 'three-core', test: /three\/build\/three\.core\.js/ },
            { name: 'three-webgl', test: /three\/build\/three\.module\.js/ },
          ],
        },
      },
    },
    license: { fileName: 'licenses.md' },
  },
})
