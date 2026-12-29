import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const files = (n: string) => fileURLToPath(new URL(`./src/art/${n}.ts`, import.meta.url))
// Two builds of the same app. The prototype is one self-contained file. `--mode live` is the website that talks to /api.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'live' ? [] : [viteSingleFile()])],
  resolve: { alias: { '#files': files(mode === 'live' ? 'files.live' : 'files') } },
  define: { 'import.meta.env.VITE_LIVE': JSON.stringify(mode === 'live' ? '1' : '') },
  build: mode === 'live' ? { outDir: 'dist-live', assetsInlineLimit: 0 } : { assetsInlineLimit: 100_000_000 },
}))
