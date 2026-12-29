import { fromSettings } from './setup.ts'

// The one function Vercel runs. `npm run api` bundles it into /api/index.js.
let handle: ((r: Request) => Promise<Response>) | undefined
export default { fetch: (r: Request) => (handle ??= fromSettings().handle)(r) }
