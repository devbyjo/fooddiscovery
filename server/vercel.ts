import { photosOnly } from './google.ts'
import { fromSettings } from './setup.ts'

// The one function Vercel runs. With no database it only fetches Google's photos. `npm run api` bundles it into /api/index.js.
let handle: ((r: Request) => Promise<Response>) | undefined
export default {
  fetch: (r: Request) => (handle ??= process.env.DATABASE_URL ? fromSettings().handle : photosOnly())(r),
}
