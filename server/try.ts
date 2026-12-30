/* The whole live site on this computer: `npm run try`, after building the app with `npm run build:live`. Emails land in the console and at /inbox. */
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { listen } from './node.ts'
import { start } from './test/world.ts'

const SITE = 'http://localhost:8920',
  TYPES: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
  },
  w = await start(SITE, { pg: 54339, mail: 54340 }, undefined, 60)
listen(w.handle, SITE, async (path) => {
  if (path === '/inbox') return Response.json(w.inbox)
  try {
    const f = path === '/' ? '/index.html' : path
    return new Response(new Uint8Array(await readFile(new URL('../dist-live' + f, import.meta.url))), {
      headers: { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' },
    })
  } catch {
    return new Response('Not here', { status: 404 })
  }
}).listen(8920, () => console.log('Tindi is at ' + SITE))
process.on('SIGTERM', () => w.stop().then(() => process.exit()))
