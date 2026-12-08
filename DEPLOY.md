# Deploying FindMarket

FindMarket is one Next.js web app plus one Node/Express API. The browser only talks to
the Next origin: `/api/*` and `/uploads/*` are rewritten to the API. That keeps merchant
session cookies first-party and means **one public HTTPS origin** serves everything.

The recommended deployment is:

- **Render** (one Node web service) for Next.js + the Express API
- **MongoDB Atlas** for the database
- **A persistent disk** for merchant photos
- **A custom domain** with automatic HTTPS (needed for GPS)

`render.yaml` in the repo describes the Render service, and `npm start` now honours the
host's `$PORT` while keeping the API private on port 4000.

---

## 1. Create the MongoDB database

1. Sign in at <https://cloud.mongodb.com> and create a free **M0** cluster.
2. **Database Access** → add a user, e.g. `findmarket`, with a strong password.
3. **Network Access** → add `0.0.0.0/0` (simplest), or the static outbound IPs of your
   host on a paid plan.
4. **Connect → Drivers** → copy the SRV string and add the database name:

```text
mongodb+srv://findmarket:<password>@cluster0.xxxxx.mongodb.net/findmarket?retryWrites=true&w=majority
```

URL-encode special characters in the password (`@` → `%40`, `#` → `%23`, and so on).
This is the value for `MONGODB_URI`.

---

## 2. Deploy on Render

### Blueprint route (recommended)

1. Push the repo to GitHub (already at `https://github.com/ebubexo1/FindMarket`).
2. In Render, choose **New → Blueprint**, pick the repository, and apply.
3. Render reads `render.yaml` and asks for the values marked `sync: false`:
   - `MONGODB_URI`
   - `WEB_ORIGIN`
   - `NEXT_PUBLIC_SITE_URL`
4. Set both origins to the URL Render gives you, e.g.
   `https://findmarket.onrender.com`. You can change them to the custom domain later.
5. Apply the Blueprint. The first deploy runs:

```text
npm ci --include=dev && npm run build
npm start
```

### Manual route

Create a **Web Service** with:

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Instance type | Starter or higher (needed for a disk) |

Add a **Disk** mounted at `/data` (1 GB is enough to start), then set the environment
variables below.

### Environment variables

| Key | Value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Makes session cookies `Secure` |
| `MONGODB_URI` | Atlas SRV string | Required |
| `API_ORIGIN` | `http://127.0.0.1:4000` | Private API on loopback |
| `API_HOST` | `127.0.0.1` | Keep private; see the Vercel section |
| `WEB_ORIGIN` | `https://your-domain` | CORS allow-list |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain` | Metadata and canonical URLs |
| `UPLOAD_DIR` | `/data/uploads` | Persistent merchant photos |
| `SEARCH_WEB_LOOKUP` | `on` | Wikipedia fallback for unknown terms |
| `UPLOAD_MAX_MB` | `10` | Optional |
| `LISTING_FRESHNESS_DAYS` | `7` | Optional |

Do **not** set `PORT`; Render injects it. `npm start` passes it to Next and keeps the API
on 4000. Do not set `API_PORT` in production unless you also change `API_ORIGIN`.

### First deploy checklist

- `https://your-domain/api/health` returns `{ "data": { "status": "ok", "database": "up" } }`
- The home page loads with an empty state (no demo data)
- **Merchant → Create your shop** works
- A storefront photo uploads and the image URL under `/uploads/...` loads after a redeploy
- Search works, including `ankra` → `ankara`
- **Guide me inside** opens and the phone asks for location permission
- Sign in, restart the service, and confirm the merchant is still signed in

---

## 3. Custom domain and HTTPS

1. Render → your service → **Settings → Custom Domains** → add
   `findmarket.yourdomain.com`.
2. Create the CNAME Render shows at your DNS provider.
3. Wait for the certificate, then update `WEB_ORIGIN` and `NEXT_PUBLIC_SITE_URL` to the
   custom domain.

`NEXT_PUBLIC_*` values are baked in at build time, so **redeploy after changing
`NEXT_PUBLIC_SITE_URL`**. `WEB_ORIGIN` is read at runtime, but redeploy keeps everything
consistent.

GPS (live navigation) only works on HTTPS or `localhost`. The custom domain is therefore
part of the feature, not just branding.

---

## 4. Persistent uploads

The API writes accepted photos to `UPLOAD_DIR` and serves them from `/uploads/*`.
`render.yaml` mounts a disk at `/data` and sets `UPLOAD_DIR=/data/uploads`.

- The folder is created automatically.
- Without a persistent disk, uploads disappear on deploy/restart.
- A Render free instance has no disk. Use a paid instance, or add S3/Cloudinary support
  before relying on photos in production.
- Back up the disk (or the object bucket) separately; MongoDB backups do not include
  image files.

---

## Alternative: a VPS with Caddy

This is the cheapest way to keep one origin, local disk uploads and full control.

```bash
# on Ubuntu, as a deploy user
git clone https://github.com/ebubexo1/FindMarket.git /srv/findmarket
cd /srv/findmarket
npm ci --include=dev
npm run build
```

`/srv/findmarket/.env`:

```dotenv
NODE_ENV=production
PORT=3000
MONGODB_URI="mongodb+srv://..."
API_ORIGIN="http://127.0.0.1:4000"
WEB_ORIGIN="https://findmarket.example.com"
NEXT_PUBLIC_SITE_URL="https://findmarket.example.com"
UPLOAD_DIR="/var/lib/findmarket/uploads"
```

`/etc/systemd/system/findmarket.service`:

```ini
[Unit]
Description=FindMarket
After=network.target

[Service]
WorkingDirectory=/srv/findmarket
EnvironmentFile=/srv/findmarket/.env
ExecStart=/usr/bin/npm start
Restart=always
User=findmarket

[Install]
WantedBy=multi-user.target
```

`/etc/caddy/Caddyfile`:

```caddyfile
findmarket.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo systemctl enable --now findmarket
sudo systemctl reload caddy
```

Keep ports 3000 and 4000 closed to the internet; only Caddy exposes 80/443.

---

## Alternative: Vercel for the web app

Possible, but more moving parts:

- Vercel hosts Next.js.
- Render/Railway hosts the API with a persistent disk.
- Atlas hosts MongoDB.

On Vercel set `API_ORIGIN=https://api.your-domain` and `NEXT_PUBLIC_SITE_URL`; on the API
set `WEB_ORIGIN=https://your-vercel-app`, `API_HOST=0.0.0.0` (so Render can route to it)
and a public HTTPS URL. Vercel rewrites `/api/*` and `/uploads/*` to the API, so cookies
stay first-party.

The API service must run API-only, not the combined entrypoint:

| Setting | Value |
| --- | --- |
| Build command | `npm ci` |
| Start command | `npm run start:api` |
| Health check path | `/api/health` |

`start:api` binds to Render's `$PORT` on `0.0.0.0`, while the combined `npm start` keeps
the API private on 4000. On the API host also set `NODE_ENV=production`,
`MONGODB_URI`, and `UPLOAD_DIR` (with a disk mounted, for example at `/data`).

Caveats:

- Vercel's request-body limit can reject 10 MB photo uploads. Test a real upload; if you
  get a 413, lower `UPLOAD_MAX_MB` or move both processes to one Node host.
- `next.config.ts` reads `API_ORIGIN` at build time, so set it before the first build and
  redeploy after changing it.
- Free hosting usually has no persistent disk. Uploads will be lost unless you add object
  storage.
- MongoDB Atlas must allow `0.0.0.0/0` (or both hosts' egress IPs) because Vercel and
  Render addresses change.

For most installations, the single Render/VPS service is simpler and keeps uploads,
cookies and rewrites in one place.

---

## Production notes

- **One instance only for now.** Uploads are local and the search cache is in-process.
  To scale horizontally, move photos to S3/Cloudinary, set `REDIS_URL`, and use shared
  storage before adding instances.
- **Sessions** live in MongoDB with a TTL index, so they survive restarts.
- **Backups:** enable Atlas backups or run `mongodump` on a schedule. Back up the uploads
  volume too.
- **Search web lookup** calls Wikipedia only when the local index has no fresh result.
  Set `SEARCH_WEB_LOOKUP=off` for a fully offline install.
- **Health checks:** `/api/health` returns 503 when MongoDB is down, so the platform can
  restart or hold traffic.
- **Security:** keep `.env.local` and real credentials out of git. The repo ignores
  `.env`, `.env.local`, uploads and build output.

## Troubleshooting

**Deploy starts but the site 502s.** Check the Render logs for `FindMarket API listening`.
If the API cannot reach MongoDB, fix `MONGODB_URI` and Atlas network access.

**“Port already in use” or the service never becomes healthy.** Do not set `PORT` or
`API_PORT` manually on Render. `npm start` uses the injected `PORT` for Next and 4000 for
the API.

**Images disappear after a deploy.** The disk is missing or `UPLOAD_DIR` does not point at
it. Check the mount path and that the service is on a paid instance.

**Merchant sign-in works, then drops.** `NODE_ENV` must be `production` and the site must
be served over HTTPS; otherwise the secure session cookie is not stored. Check the cookie
in DevTools.

**GPS says permission blocked.** Use HTTPS (not a raw IP over HTTP) and allow location for
the site. iOS also requires a tap on **Start live guidance** before it will prompt.

**Build fails with `Cannot find module 'typescript'`.** Setting `NODE_ENV=production` makes
`npm install` skip `devDependencies`, but `next.config.ts` needs TypeScript at build time.
Use `npm ci --include=dev && npm run build` (or `npm install --include=dev && npm run build`)
as the build command. Runtime still installs production dependencies only.

**`ankra` finds nothing.** The market database is empty. Register a merchant and add a
listing; there is intentionally no demo data.
