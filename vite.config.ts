import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const files = (n: string) => fileURLToPath(new URL(`./src/art/${n}.ts`, import.meta.url))
// Three builds of the same app. The prototype is one self-contained file. `--mode live` is the website that talks to /api.
// `--mode web` is the prototype on a website of its own, where /api only fetches Google's photos.
export default defineConfig(({ mode }) => {
  const site = mode === 'live' || mode === 'web'
  return {
    plugins: [react(), tailwindcss(), ...(site ? [] : [viteSingleFile()])],
    resolve: { alias: { '#files': files(site ? 'files.live' : 'files') } },
    define: {
      'import.meta.env.VITE_LIVE': JSON.stringify(mode === 'live' ? '1' : ''),
      'import.meta.env.VITE_SITE': JSON.stringify(site ? '1' : ''),
    },
    build: site ? { outDir: 'dist-live', assetsInlineLimit: 0 } : { assetsInlineLimit: 100_000_000 },
  }
})
