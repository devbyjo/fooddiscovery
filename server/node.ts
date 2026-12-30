import { createServer } from 'node:http'
/** Lets the same handler run on a plain Node server, for tests and for your own machine. */
export const listen = (
  handle: (r: Request) => Promise<Response>,
  site: string,
  other?: (path: string) => Promise<Response>,
) =>
  createServer(async (req, res) => {
    const parts: Buffer[] = []
    for await (const c of req) parts.push(c)
    const url = new URL(req.url ?? '/', site)
    const out =
      url.pathname.startsWith('/api/') || !other
        ? await handle(
            new Request(url, {
              method: req.method,
              headers: req.headers as Record<string, string>,
              body: ['GET', 'HEAD'].includes(req.method!) ? undefined : Buffer.concat(parts),
            }),
          )
        : await other(url.pathname)
    res.writeHead(out.status, Object.fromEntries(out.headers))
    res.end(Buffer.from(await out.arrayBuffer()))
  })
