# Tindi

A food discovery community for Bengaluru. React, TypeScript, Tailwind CSS, Base UI and Phosphor icons.

## Run it

```
npm install
npm run dev
npm run build
```

`npm run build` writes one self-contained file, `dist/index.html`, that you can host anywhere.

## Where things are

| Path | What it holds |
|---|---|
| `src/styles/tokens.css` | Campaign Room's raw colour: five brand colours and seven 12-step scales. The only file with hex values |
| `src/styles/themes.css` | What each colour is for, in light and dark, plus the shadcn/ui names and the few tokens the map and passport need |
| `src/index.css` | Hands those names to Tailwind, and holds type, radius, motion and the glass materials |
| `src/components/ui.tsx`, `src/components/controls.tsx` | The component kit: buttons, fields, choices, navigation, overlays, feedback |
| `src/design/` | The design system page at `#design`, and the list of colour pairs that must stay readable |
| `src/lib/shade.ts` | Light or dark. Light unless someone picks dark on their profile |
| `src/lib/data.ts` | Content types and all sample content |
| `src/screens/Onboard.tsx` | First visit, joining and profile editing, all one flow |
| `src/lib/look.ts`, `src/components/Character.tsx` | The fourteen avatars and seven moods, and how each food and its face are stacked and cropped |
| `src/art/avatars` | The avatar drawings: `<name>.body.svg` is the food, `<name>.<mood>.svg` is its face in one mood |
| `src/lib/taste.ts` | Food answers, and how well a place or person fits them |
| `src/lib/buzz.ts` | Places named outside Tindi, with the source and date of each mention. A snapshot, not live |
| `src/game/rules.ts` | Every stamp, level and challenge, what each one asks for, and the wording when something doesn't count |
| `src/game/engine.ts` | The rules at work, on a history that is only added to. Used by the app and the server |
| `src/game/play.ts` | Turns posts, saves and visits into facts for the engine, and makes the sample histories |
| `src/components/progress.tsx` | The Food Passport and everything around it: stamps, the reveal, levels, challenges, and the line after you post |
| `server` | The API, sign-in and Postgres database behind the live version. `api/index.js` is this folder, bundled |
| `src/lib/guess.ts` | Area and category detection, typo-tolerant place search, similar questions |
| `src/lib/store.tsx` | All state and actions, kept in the browser for the prototype and sent through `src/lib/live.ts` in the live version |
| `src/components/posts.tsx` | One post component with four shapes: ask, recommendation, collection, visit |
| `src/components/Composer.tsx` | One composer for everything a person can post, and the place picker |
| `src/components/Art.tsx` | Shows the 3D objects: dishes, faces, reactions and the plate character, and the colour field behind each |
| `src/components/Machine.tsx` | The pick-for-me machine and its reels |
| `src/art` | The finished pictures. `machine.json` says where the holes in the machine are |
| `art` | How the pictures are made: `decals.py` prints the labels, `kit.py` has the modelling tools, `food.py` and `extra.py` hold the models, `run.py` renders them and `export.py` trims them for the app. Needs Python with `bpy` (Blender). `avatars` redraws the characters from the original sheet: `parts.py` has the shapes, `fit.py` matches the colours and `moods.py` has the faces and `emit.py` writes the files. Point `AVATAR_SHEET` and `MOOD_SHEET` at the two sheets first |
| `src/screens/MapHome.tsx` | The home screen: the map, the kinds row, the strip of place cards that moves with it, spin or shake to pick, and what the map shows for each sheet |
| `src/components/Nav.tsx` | Map, Discover, add, Saved and You: a bar on phones, a rail on wide screens |
| `src/components/cards.tsx` | The map's cards, the swipe stack, shelves, and the one save button used everywhere |
| `src/components/Photos.tsx`, `server/google.ts` | Photos from Google: the full-screen gallery, and the part that holds the key |
| `src/components/Slots.tsx` | Lets a page put its actions in the sheet's top bar and its main button at the bottom |
| `src/components/RouteSheet.tsx` | The one sheet every page opens in. Drag, snap and close live here |
| `src/components/CityMap.tsx` | The map itself: drag, pinch, one-thumb edge zoom, stickers, faces and speech bubbles |
| `src/lib/feel.ts` | Vibration, shake and reduced motion |
| `src/lib/geo.ts` | Place positions, distances and reading the device's location |
| `src/lib/streets.ts`, `streets.json` | Paints the streets, lakes, parks and road names. Both colour palettes are here |
| `src/lib/map.json` | Metro lines and stations |
| `tools/streets.py` | How `streets.json` was made. Needs the two source repositories named below |
| `src/screens` | The pages that open in the sheet: asks, search, places, collections, activity and profile |

## Code style

`npm run format` lays the code out with Prettier, and `npm run lint` runs oxlint. The warnings lint still shows are React Compiler advice. Most come from two habits used on purpose: refs that hold the latest value for gestures and animation, and effects that run on one change without listing everything they read.

## Colour rules

- Components use semantic names (`bg-primary`, `text-muted-foreground`), never a raw step or a hex value. `test/contrast.test.ts` fails if one slips in.
- Orange is the one thing to do next, with near-black text on it. Blue is second choices, links and whatever is selected. Peach is warm surfaces.
- `bg-danger` is the fill and `text-danger` is the version that reads as words. The same goes for success and warning.
- Using a new pair of colours? Add it to `src/design/pairs.ts`, so it is checked in both themes.

## Two versions of the same app

| | Prototype | Live |
|---|---|---|
| Build | `npm run build` → one file in `dist` | `npm run build:live` → `dist-live`, plus `npm run api` → `api/index.js` |
| Data | Kept in the browser, with invented people | Postgres, with real people only |
| Sign-in | None | A link by email, works once, for 20 minutes |

`src/lib/live.ts` is the only door to the server. `src/lib/store.tsx` holds the same actions for both.

## Try the live version on your computer

```
npm install && npm run build:live
cd server && npm install && npm run try
```

Open http://localhost:8920. It starts a throwaway database and mail server; emails show up at http://localhost:8920/inbox.

## Tests

```
npm test                          # the passport rules, colour contrast and avatars
cd server && npm test             # the API, on a real Postgres with real emails
```

## Put it online

Vercel runs `vercel.json`: it builds the app, prepares the database, and serves `/api` from `api/index.js`. After changing anything in `server` or `src/game`, run `npm run api` before pushing.

| Setting | What it is |
|---|---|
| `DATABASE_URL` | A Postgres address. Neon from the Vercel Marketplace fills this in by itself |
| `SMTP_URL` | Your email service, such as `smtps://user:password@smtp.example.com:465` |
| `EMAIL_FROM` | `Tindi <hello@yourdomain>` |
| `SITE_URL` | The address people visit, with https. Requests from anywhere else are refused |
| `ADMIN_EMAILS` | Who can see and settle reported posts, separated by commas |

## Google's photos

The place page has "See photos". Inside claude.ai it opens Google Maps, because a page there can't call anyone. On a website of its own, Tindi shows the photos itself through `/api/google`, and the key never leaves the server.

The quickest way online is **without** a database: leave `DATABASE_URL` empty and `npm run deploy:build` publishes the prototype, sample people and all, with `/api` doing nothing but photos.

| Setting | What it is |
|---|---|
| `GOOGLE_MAPS_KEY` | A key limited to Places API (New). No key, no photos |
| `GOOGLE_PHOTOS_A_MONTH` | Stop asking after this many. 900 if you don't say |

- Set a daily limit for photo requests in Google Cloud too. Without a database, the monthly count starts over whenever the server goes to sleep, so Google's own limit is the one to rely on.
- Google lets us keep a place's ID and nothing else, so photos are fetched when looked at, one at a time, with the photographer's name and a link back.
- They fill the screen instead of sitting beside our map, because Google's results may only be shown on a Google map or away from any map. That is our reading of the rules: check it before you promote the app. Google also asks for terms of use and a privacy policy that mention Google Maps.
- A place is only matched when both its name and its spot on the map agree. Otherwise it shows nothing.

## How trust works

- Clients say what happened. The server looks up everything that decides what counts itself, and refuses requests that carry anything extra.
- `xp_events` only grows. Deleting a post adds a line that takes back what it counted for. Stamps and levels are worked out from it. The points in it only cap how much one day can count; nobody sees them.
- Links and sessions are stored as fingerprints. Email addresses sit in their own table and are only ever sent to their owner.
- Three reports hide a post until an admin decides. Deleting an account deletes the posts, photos and passport with it.

## Not done yet

- No blocking of individual people, and no email or phone notifications.
- Everything is read in one go, which suits hundreds of posts, not tens of thousands.
- Buzzing is still a one-time snapshot.
- Place details and map pins need checking before you promote the app.

## Map data

- Streets, lakes, parks and rail: © OpenStreetMap contributors, ODbL. Taken from the extracts in `nehalgajraj/bangaloreTraffic` and, for the larger lakes, `Tailapa/bengaluru_lakes`. The credit on the map has to stay.
- Small streets cover the middle of the city. Further out only main roads are included.
- Metro lines and stations: `geohacker/namma-metro` (MIT), from The Metro Rail Guy.
- Pins were placed by street address and checked against the street of that name in OpenStreetMap. Treat them as close, not exact.

Reading the device's location needs the app on its own HTTPS address. Inside a preview frame the browser blocks it, and the app falls back to pointing on the map or picking an area.
