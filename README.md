# FindMarket

FindMarket makes a physical market searchable. Shoppers search products and shops, see
prices that a merchant confirmed in the last seven days, follow an Atlas route from the
gate, and then walk the last stretch with live in-app distance, direction and voice cues
to the exact stall. Merchants get a workspace to publish listings, edit prices and confirm
stock in one tap.

The repository ships with **no demo data**. Every market, section, shop, price, review
and route in the database was created by a real registration or API call.

## Stack

| Layer | Choice |
| --- | --- |
| Web app | Next.js 15 App Router, React 19, TypeScript (strict) |
| Styling | Tailwind CSS with CSS-variable design tokens, automatic dark mode, Apple-inspired surfaces |
| API | Node.js + Express 4 (separate process on port 4000) |
| Database | MongoDB 6+ with Mongoose |
| Sessions | MongoDB-backed sessions + HTTP-only cookie |
| Passwords | Node.js built-in `scrypt` (no native dependency) |
| Search cache | Redis when `REDIS_URL` is set, otherwise an in-process map |

### Deviation from the specification

The implementation spec describes PostgreSQL with Prisma. This build uses **MongoDB with
Mongoose** and a **separate Node.js/Express API tier**, as requested. The domain model,
freshness rule, API surface and acceptance criteria are otherwise preserved. Prisma and
PostgreSQL are not dependencies.

## Requirements

- Node.js **20.9+**
- MongoDB **6+** running locally, a MongoDB Atlas URI, or Docker

## Quick start

```bash
npm install

# If MongoDB is already running on 127.0.0.1:27017, skip this line.
# docker compose up -d mongo

# Optional: use a different database (local or Atlas)
# copy .env.example .env.local   (Windows: Copy-Item .env.example .env.local)
# then edit MONGODB_URI

npm run dev
```

Docker is **not** required. Any reachable MongoDB works — set `MONGODB_URI` in
`.env.local` to a local instance or an Atlas connection string. The API prints a clear
error at startup if MongoDB is unreachable.

Open <http://localhost:3000>. The first run is empty by design.

1. Go to **Merchant → Create your shop** (`/merchant/register`).
2. Register with a real phone number and PIN, a clear storefront photo, and your stall
   pin (tap **Use my current location** while standing at the stall, or type the
   coordinates). This creates the market (if new), a section, the shop, the merchant
   account and a session.
3. Add listings from the workspace. Each listing can carry a product photo; listings
   appear in search immediately.
4. Open the public shop page. Shoppers see the storefront photo, an OpenStreetMap pin and
   a **Guide me inside** button that starts live walking guidance inside FindMarket.

The API listens on <http://127.0.0.1:4000> by default (or `API_PORT` from `.env.local`).
The browser calls same-origin `/api/*`; Next rewrites those requests to the API tier, so
cookies and CORS behave normally.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the Next app and the API together |
| `npm run dev:web` | Next.js only (port 3000) |
| `npm run dev:api` | Express API only (port 4000, watch mode) |
| `npm run build` | Production build of the Next app |
| `npm start` | Runs the production build: Next on `$PORT`, API on `API_PORT` |
| `npm run typecheck` | TypeScript with `--noEmit` |
| `npm run lint` | ESLint |
| `npm run db:clear` | **Destructive:** empties every domain collection and deletes uploaded photos |

### Deployment

See [DEPLOY.md](DEPLOY.md) for a Render + MongoDB Atlas setup, a ready-made
`render.yaml`, persistent uploads, custom domains, a VPS/Caddy alternative and the
Vercel caveats. In short: one Node service serves Next on the host’s `$PORT`, the Express
API stays private on `127.0.0.1:4000`, MongoDB lives on Atlas, and `UPLOAD_DIR` points at
a persistent volume.

## Architecture

```text
Browser
  │  same-origin /api/* and /uploads/*
  ▼
Next.js (port 3000)
  ├─ Server Components ──► http://127.0.0.1:4000 (API_ORIGIN)
  ├─ /api/* rewrite ─────► http://127.0.0.1:4000
  └─ /uploads/* rewrite ─► http://127.0.0.1:4000
                              │
                              ▼
                        Express API (port 4000)
                              │
                              ├─ MongoDB (source of truth)
                              ├─ uploads/ (merchant photos, served statically)
                              └─ Redis (optional search cache)
```

- Server Components read through `lib/api.ts`, which calls the API origin directly.
- Client Components call `lib/client.ts`, which uses same-origin `/api/*`.
- The API is stateless. Sessions live in MongoDB with a TTL index, so any API instance
  can serve any request.
- Search responses are never CDN-cached (`Cache-Control: no-store`) because the
  freshness rule must take effect immediately. A short-lived Redis/in-process cache sits
  in front of MongoDB and is purged on merchant writes.

### Data model

| Collection | Purpose |
| --- | --- |
| `markets` | Market name, city, slug, tagline, address, map center |
| `sections` | Ordered sections inside a market |
| `shops` | Storefront photo, section, phone, description, hours, stall latitude/longitude, tags, contact count |
| `listings` | Product, price in kobo, stock, photo, `updatedAt` freshness clock |
| `reviews` | Shopper rating and body for a shop |
| `contactintents` | Logged call / WhatsApp / visit intents |
| `merchants` | Shop owner, phone, scrypt password hash, role |
| `sessions` | Hashed session token, merchant id, TTL expiry |
| `routes` | Atlas route metadata (name, description, walk time) |
| `medianodes` | Ordered Atlas steps with image URL and caption |

Prices are stored in **kobo** (integer). The search API accepts naira for
`minPrice`/`maxPrice` and converts them server-side.

### Freshness rule

A listing is fresh when:

```text
listing.updatedAt >= now - LISTING_FRESHNESS_DAYS (default 7)
```

- Search filters on the cutoff, so stale listings disappear automatically.
- Shop pages return only fresh listings and report how many stale ones are hidden.
- `POST /api/merchant/listings/:id/touch` resets `updatedAt` (confirm stock / confirm
  fresh) and purges the search cache.
- The merchant workspace shows days remaining and lets the owner restore an expired
  listing with one tap.

### Search, local names and voice

Shoppers often know the sound of a word, not its spelling. Search therefore runs the
query through `server/lexicon.ts` before it touches MongoDB:

- **Local vocabulary.** A curated lexicon maps Nigerian market terms and their common
  spellings to a canonical term: `ankra → ankara`, `okirika → okrika`,
  `bend down select → okrika`, `tokumbo → tokunbo`, `shadda → guinea brocade`,
  `garri/gari`, `aso oke/asooke`, `gele`, `adire`, `agbada`, `egusi`, `zobo`, `suya`
  and similar fabric, food, electronics and household words. It is vocabulary, not
  sample products or prices.
- **Pidgin and framing.** Leading phrases such as “i wan buy”, “how much is”, “wetin
  be”, “abeg” and trailing “please/jare” are removed before matching.
- **Fuzzy matching.** Normalisation strips accents, case and punctuation, then optimal
  string alignment distance (Levenshtein plus adjacent swaps) scores each alias. A
  product noun may follow a known term (“tokumbo iphone” → tokunbo), and a word may be
  completed (“gener” → generator), while short generic words are not inflated
  (“phone” stays phone).
- **Expansion.** The canonical term, the shopper’s own words and the common aliases are
  all searched, so a listing titled “Tokunbo iPhone 12” is found by “tokumbo iphone”.
- **Correction banner.** `meta.interpretation` carries the input, corrected term,
  confidence, a one-line gloss and alternatives. The search page explains the match
  and offers one tap to search the canonical spelling.

When the fresh market index returns nothing, the API asks Wikipedia for a short
plain-text summary and returns it as `meta.web`. The lookup is keyless, cached for six
hours, limited to two seconds (`WEB_LOOKUP_TIMEOUT_MS`) and can be disabled with
`SEARCH_WEB_LOOKUP=off`. A relevance guard drops pages that do not share enough words
with the query, so a bad search-engine guess never becomes a misleading result. The
search page shows it as a clearly labelled “From the web” card with a link to the
source, never mixed into merchant listings.

Voice search uses the browser’s Web Speech API (`SpeechRecognition` /
`webkitSpeechRecognition`) with English (Nigeria) as the default and Yorùbá, Igbo,
Hausa, Nigerian Pidgin and plain English options. The transcript is editable before
searching, so a misheard word can be fixed without retyping. Browsers without the API
get a typed fallback in the same sheet. Recognition happens in the browser or its
speech service; FindMarket only receives the final text the shopper chooses to search.

### Live in-app walking navigation

The shop page’s **Guide me inside** button opens `/navigate/[shop]`, which keeps the whole
trip inside FindMarket instead of handing the shopper to a map app:

- **Live distance and direction.** `watchPosition` streams the phone’s GPS fix. The phone
  position is compared with the merchant’s stall pin using haversine distance and initial
  bearing (`lib/geo.ts`), so the screen shows metres remaining, a walking ETA and the turn
  to take. The display updates as the shopper moves; nothing is stored on the server.
- **Radar.** A market-floor radar draws the stall relative to the shopper, a calibrated
  range ring, the GPS accuracy circle and a heading-up compass when the device exposes
  one. Without a compass it stays north-up and still works.
- **Spoken cues.** Speech synthesis announces each milestone (200, 100, 50, 20, 10 m) and
  the arrival, with a mute button. A polite `aria-live` region carries the same text for
  screen readers, and a short vibration fires on arrival where supported.
- **Arrival detection.** The navigator stops the GPS watch, releases the screen wake lock
  and shows the storefront photo, call/WhatsApp buttons, the Atlas link and “Navigate
  again”. The arrival radius grows with GPS accuracy so a noisy fix does not claim
  arrival too early.
- **Resilience.** A screen wake lock keeps the phone awake while walking. Blocked
  permission, weak GPS and timeout each get their own recovery message. Google Maps and
  OpenStreetMap remain available as secondary links, and merchants without a pin get an
  honest empty state instead of a fake route.

GPS is only available on HTTPS or `localhost`. FindMarket never uploads the shopper’s
position; the coordinates stay in the browser tab.

### Photos and location

Merchants upload photos from the registration form and the workspace. The browser never
writes a file path directly: `POST /api/uploads?kind=shop|listing|atlas` decodes the
multipart file with `sharp`, enforces the quality gate, re-encodes it to WebP and stores
it in `uploads/`. The API serves it at `/uploads/<uuid>.webp`; Next rewrites `/uploads/*`
to the API tier, so the URL works in development and in production.

| Kind | Minimum | Notes |
| --- | --- | --- |
| `shop` | 1000 × 750 | Storefront; required at registration |
| `listing` | 600 × 600 | Product photo; optional, neutral fallback |
| `atlas` | 1000 × 750 | Atlas step media |

Every upload must be JPEG, PNG or WebP, under 10 MB and a still image. The server also
rejects low-resolution files, very dark or washed-out frames, and blurry photos
(Laplacian variance below `UPLOAD_MIN_SHARPNESS`, default 15). Accepted photos are
downscaled to at most 1600 px on the long edge and stored at WebP quality 86. The client
checks dimensions first for instant feedback, but the server is the source of truth.
Files go to `UPLOAD_DIR` (default `./uploads`); point it at a persistent volume in
production.

Storefront photo and pin can be changed later from the workspace
(`POST /api/merchant/shop`). The public shop page shows a large 4:3 storefront image, an
OpenStreetMap embed and the **Guide me inside** button that starts live walking guidance
from the shopper’s own GPS position. If a merchant has not set a pin, the page says so
instead of pretending to know the route.

Good photo sources, in order: photos you or the merchant take (with permission), then
free commercial-use libraries such as Unsplash, Pexels, Pixabay, Burst, Nappy and
Wikimedia Commons. Unsplash/Pexels/Pixabay/CC0 need no attribution; CC BY images need a
credit line. Do not use Google Images, Street View, social media or marketplace listings.

### Design system

The interface follows an Apple-inspired monochrome system: strong type hierarchy, soft
surfaces, restrained colour, and one signature component — the seven-day freshness ring.
Every colour is a CSS variable in `app/globals.css`, so light and dark appearance switch
together without duplicated classes.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | `#FFFFFF` | `#000000` | Page background |
| `surface` | `#F5F5F7` | `#1C1C1E` | Section bands, muted panels |
| `surface-2` | `#FFFFFF` | `#2C2C2E` | Cards and raised panels |
| `ink` | `#1D1D1F` | `#F5F5F7` | Primary text, primary buttons |
| `ink-2` | `#6E6E73` | `#98989D` | Secondary text |
| `ink-3` | `#E5E5EA` | `#38383A` | Hairlines and borders |
| `accent` | `#0071E3` | `#0A84FF` | Focus ring and selection |
| `fresh` | `#1A7F37` | `#30D158` | Fresh price, in stock |
| `warn` | `#B25000` | `#FF9F0A` | Expired price, form errors |
| `invert` | `#1D1D1F` | `#18181A` | Inverted editorial panels |
| `on-invert` | `#FFFFFF` | `#F5F5F7` | Text on inverted panels |

- **Type:** Inter for body, Inter Tight for display headings, loaded with `next/font`.
- **Radii:** 14 px fields, 18 px cards, 28 px panels, full pills.
- **Materials:** the sticky header and mobile tab bar use a blurred `.glass` surface. A
  `prefers-reduced-transparency` fallback removes the blur; `prefers-contrast: more`
  strengthens secondary text and borders.
- **Motion:** short spring easings (`ease-spring`) and rise/fade entrances. All motion is
  disabled under `prefers-reduced-motion`.
- **Signature:** `components/FreshnessRing.tsx` drains over the seven-day window and is
  always paired with a text label, so meaning never depends on colour alone.
- **Accessibility:** primary actions and form controls are at least 44 px tall, secondary
  chips use a 32 px pill with clear spacing, focus-visible uses a two-pixel accent ring,
  and the skip link is the first focusable element.

### Metadata and crawlability

`app/layout.tsx` owns the title template, description and Open Graph tags; individual
pages add their own titles. `htmlLimitedBots: /.*/` in `next.config.ts` makes dynamic
pages resolve metadata before the shell flushes, so the title and description are always
inside `<head>` for crawlers and social previews. `app/robots.ts` keeps `/merchant` and
`/api/` out of search results, and `app/manifest.ts` supplies the installable app
manifest.

## API

All responses use `{ "data": ..., "meta"?: ... }`. Errors use
`{ "error": { "code", "message", "details"? } }`.

### Public

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/health` | Database state, uptime, freshness window |
| `GET` | `/api/markets` | Markets with section/shop/fresh-listing counts |
| `GET` | `/api/markets/:slug/sections` | Section picker used during onboarding |
| `GET` | `/api/search` | `q`, `market`, `section`, `minPrice`, `maxPrice`, `inStock`, `sort`, `limit`, `offset`; meta includes `interpretation` and `web` |
| `GET` | `/api/shops/:id` | Shop profile by id or slug, fresh listings, reviews |
| `POST` | `/api/shops/:id/contact` | `{ "channel": "call" \| "whatsapp" \| "visit" }` |
| `GET` | `/api/atlas/routes/:market` | Atlas routes and ordered media steps |
| `POST` | `/api/uploads?kind=shop` | Multipart `file`; anonymous allowed for registration, rate limited |

### Merchant (cookie session)

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/api/merchant/register` | Creates market/section/shop/account/session; `photoUrl` required |
| `POST` | `/api/merchant/login` | Phone + PIN |
| `POST` | `/api/merchant/logout` | Deletes the session |
| `GET` | `/api/merchant/me` | Current merchant and shop (photo, pin) |
| `POST` | `/api/merchant/shop` | Update `photoUrl`, `description`, `latitude`, `longitude` |
| `GET` | `/api/merchant/listings` | All listings with freshness metadata |
| `POST` | `/api/merchant/listings` | Create a listing; include `id` to update one |
| `POST` | `/api/merchant/listings/:id/touch` | Confirm fresh / toggle stock |
| `POST` | `/api/uploads?kind=listing\|atlas` | Multipart `file`; session required |

Example registration — upload the storefront photo first:

```bash
curl -X POST "http://127.0.0.1:4000/api/uploads?kind=shop" \
  -F "file=@storefront.jpg"
# => {"data":{"url":"/uploads/….webp","width":1600,"height":1200,…}}
```

Then create the shop with that URL and an optional stall pin:

```bash
curl -X POST http://127.0.0.1:4000/api/merchant/register \
  -H "content-type: application/json" \
  -d '{
    "merchantName": "Kola Adeyemi",
    "phone": "08030000001",
    "password": "1234",
    "shopName": "Kola Phones",
    "photoUrl": "/uploads/REPLACE-WITH-UPLOADED-FILE.webp",
    "latitude": 6.5965,
    "longitude": 3.3421,
    "marketName": "Computer Village",
    "marketCity": "Lagos",
    "sectionName": "Phones & Accessories"
  }'
```

Then sign in with `08030000001` / `1234` at `/merchant`.

## Project structure

```text
app/                    Next.js App Router pages
  atlas/                Atlas index + market route viewer
  merchant/             Login, onboarding, workspace
  navigate/[shop]/      In-app live walking navigation
  search/               Search and filters
  shop/[id]/            Public shop profile
components/             UI components (server + client)
  LiveNavigator.tsx     GPS guidance, radar, voice cues, arrival
lib/                    DTO types, API clients, formatters, geodesy
server/
  index.ts              Express entrypoint, CORS, logging, health
  models.ts             Mongoose schemas and indexes
  routes/public.ts      Markets, search, shops, contact, Atlas
  routes/merchant.ts    Register, login, shop profile, listings, touch
  routes/uploads.ts     Multipart upload endpoint + anonymous rate limit
  uploads.ts            sharp validation, blur/exposure checks, WebP encoding
  auth.ts               scrypt hashing, sessions, cookies
  cache.ts              Redis or in-process search cache
  dto.ts                Wire DTO mappers
  validation.ts         Zod schemas
  clear.ts              Destructive database + upload reset
uploads/                Merchant photos (served at /uploads, git-ignored)
public/                 Static assets (neutral image placeholder)
```

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

API smoke test:

```bash
curl http://127.0.0.1:4000/api/health
curl "http://127.0.0.1:4000/api/search?q=phone"
```

## Troubleshooting

**“The API tier is not running.”** Start both processes with `npm run dev`, and check
that MongoDB is reachable at `MONGODB_URI`.

**Port already in use.** Change `API_PORT` in `.env.local` and update the rewrite target
in `next.config.ts` if the API port changes.

**Sessions disappear after a restart.** Sessions are in MongoDB, not memory. Check that
MongoDB is reachable and that the `sessions` TTL index exists (created on first connect).

**Stale listings are not showing.** That is the freshness rule. Sign in as the merchant
and use **Confirm fresh**, or raise `LISTING_FRESHNESS_DAYS` for local testing.

**“That photo looks blurry.”** The server measures Laplacian variance on a 600 px
greyscale copy. Retake the photo in good light, tap to focus, and keep the phone still.
A shop photo needs at least 1000 × 750 px, a product photo 600 × 600 px. If good photos
are still rejected, lower `UPLOAD_MIN_SHARPNESS` in `.env.local` (default 15) and restart
the API.

**The map is blank.** The embed loads OpenStreetMap tiles from the internet. Offline, the
storefront photo and live in-app guidance still work from the stall pin.

**Port 4000 is already in use.** Create `.env.local` with both `API_PORT` and `API_ORIGIN`
pointing at the same free port, for example:

```dotenv
API_PORT=4010
API_ORIGIN="http://127.0.0.1:4010"
```

Restart `npm run dev`; Next rewrites `/api/*` and `/uploads/*` to that origin.

**Docker is not installed.** You do not need it. Run MongoDB locally, or put an Atlas
connection string in `MONGODB_URI`, then run `npm run dev`.

## Docker

`docker-compose.yml` provides MongoDB and an optional Redis profile:

```bash
docker compose up -d mongo            # MongoDB on 27017
docker compose --profile cache up -d  # MongoDB + Redis on 6379
```

Data is stored in named volumes. The app itself runs on the host with `npm run dev`.
