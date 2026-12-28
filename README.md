# SiegeStats 🎯

A production-ready, **provider-agnostic** Rainbow Six Siege statistics platform.

Rainbow Six Siege has no reliable long-term public stats API, and third-party
providers come and go. SiegeStats is therefore architected so that **the
application never depends on a single statistics provider.** Every data source
implements one interface; swapping or adding providers is a localized change.

Built with Next.js 15, TypeScript, TailwindCSS, shadcn/ui, TanStack Query,
Recharts, Prisma/PostgreSQL and Redis.

---

## ✨ Highlights

- **Provider architecture** — `StatsProvider` interface + registry with an
  automatic fallover chain (`primary → fallbacks → mock`).
- **Runs with zero setup** — ships with a deterministic `MockProvider` and an
  in-memory cache fallback, so `npm run dev` works with **no DB, no Redis, no
  API keys**.
- **Resilient** — successful provider responses are persisted to PostgreSQL, so
  stats stay available even when every external provider is down.
- **Smart caching** — Redis with per-resource TTLs (player 15m, operators 1h,
  leaderboards 30m) + a background refresh job.
- **Secure** — IP rate limiting with abuse detection, Zod validation, secure
  headers + CSP, admin-token gate.
- **Full feature set** — player search, rich profiles, operator stats
  (search/sort/filter/paginate), player compare (radar + bars), leaderboards,
  admin dashboard.
- **SEO** — metadata, OpenGraph, JSON-LD structured data, `robots.txt`,
  `sitemap.xml`.
- **Deployable** — Docker + docker-compose (app + Postgres + Redis), Vercel
  compatible.

---

## 🚀 Quick start

### Option A — local, zero dependencies (mock data)

```bash
npm install
cp .env.example .env      # optional; defaults are fine
npm run dev               # http://localhost:3000
```

No database or Redis required — the app uses the in-memory cache and the
`MockProvider`. Try `/player/PC/Pengu`.

### Option B — full stack with Docker

```bash
cp .env.example .env      # set ADMIN_TOKEN at minimum
docker compose up --build
```

This starts the app, PostgreSQL and Redis, runs `prisma migrate deploy`
automatically, and serves on http://localhost:3000.

To seed demo players into the database:

```bash
docker compose exec app npm run db:seed
```

### Option C — local with your own Postgres + Redis

```bash
npm install
# set DATABASE_URL and REDIS_URL in .env
npm run prisma:migrate    # create schema
npm run db:seed           # optional demo data
npm run dev
```

---

## 🧩 Provider architecture

The core abstraction lives in [`src/lib/providers`](src/lib/providers):

```ts
interface StatsProvider {
  getPlayer(username: string, platform: Platform): Promise<Player>;
  getPlayerStats(playerId: string): Promise<PlayerStats>;
  getOperatorStats(playerId: string): Promise<OperatorStats[]>;
  getRankHistory(playerId: string): Promise<RankHistory[]>;
  // + isConfigured() / healthCheck()
}
```

| File | Responsibility |
|------|----------------|
| `types.ts` | Domain types, the `StatsProvider` contract, typed errors |
| `base.ts` | `BaseHttpProvider` — throttled/timed fetch + default health check |
| `mock.ts` | `MockProvider` — deterministic demo data (default) |
| `r6tracker.ts` | R6 Tracker adapter (guarded by API key) |
| `r6data.ts` | R6Data adapter (guarded by API key) |
| `ubisoft.ts` | Ubisoft official adapter (template stub) |
| `registry.ts` | Resolves the active provider + fallover chain |

The rest of the app only calls the **`StatsService`**
([`src/lib/stats-service.ts`](src/lib/stats-service.ts)), which layers caching,
fallover and DB persistence on top of the chain. Frontend and API routes never
know which provider produced the data.

### Adding a provider

1. Create `src/lib/providers/my-provider.ts` implementing `StatsProvider`
   (extend `BaseHttpProvider` for HTTP sources).
2. Register it in `ALL_PROVIDERS` in `registry.ts`.
3. Set `STATS_PROVIDER=my-provider` (and optionally add to
   `STATS_PROVIDER_FALLBACKS`).

That's the entire change. No UI, route, or schema edits required.

### Enable real data (free) — R6Data

R6 has no zero-credential public stats API, but **R6Data** offers a free tier:

1. Create a free account + API key at **https://r6data.com/dashboard**.
2. In `.env` set:
   ```bash
   STATS_PROVIDER=r6data
   R6DATA_API_KEY=your_key_here
   # optional: leave fallbacks empty so real-data failures surface instead of
   # silently serving demo data
   STATS_PROVIDER_FALLBACKS=
   ```
3. Restart. Search a real player.

Any stat the free tier doesn't return is mapped to `null` and renders as **"—"**
— no fabricated numbers. The exact R6Data JSON field names in
[`r6data.ts`](src/lib/providers/r6data.ts) are mapped defensively from their
docs; verify them against a live response and adjust the `pick(...)` keys if a
field shows "—" that should have data. All mapping lives in that one file.

---

## ⚙️ Configuration

All configuration is via environment variables — see
[`.env.example`](.env.example). Key ones:

| Variable | Default | Purpose |
|----------|---------|---------|
| `STATS_PROVIDER` | `mock` | Primary provider key |
| `STATS_PROVIDER_FALLBACKS` | `mock` | Comma-separated fallback chain |
| `DATABASE_URL` | _(unset)_ | PostgreSQL; persistence disabled if unset |
| `REDIS_URL` | _(unset)_ | Redis; in-memory cache used if unset |
| `ADMIN_TOKEN` | _(unset)_ | Bearer token for `/admin` + `/api/admin/*`; required by Docker |
| `CRON_SECRET` | _(unset)_ | Bearer token for `/api/cron/refresh`; closed if unset |
| `CACHE_TTL_PLAYER` | `900` | Player cache TTL (seconds) |
| `RATE_LIMIT_MAX_REQUESTS` | `60` | Requests per IP per window |

---

## 🗄️ Database

Prisma schema: [`prisma/schema.prisma`](prisma/schema.prisma). Models:
`User`, `FavoritePlayer`, `Player`, `PlayerStats`, `OperatorStat`,
`RankHistory`, `CachedResponse`, `ApiProvider`, `RequestLog`.

```bash
npm run prisma:migrate     # dev migration
npm run prisma:deploy      # apply committed migrations (prod/Docker)
npm run prisma:studio      # browse data
npm run db:seed            # demo data
```

The initial migration is committed at
[`prisma/migrations/0001_init`](prisma/migrations/0001_init).

---

## 🌐 API

| Endpoint | Description |
|----------|-------------|
| `GET /api/players/search?username&platform` | Resolve a player |
| `GET /api/players/:id` | Aggregate + seasonal stats |
| `GET /api/players/:id/operators` | Operator stats (may be empty → graceful) |
| `GET /api/players/:id/rank-history` | Rank/MMR time series |
| `GET /api/leaderboards?metric&platform&search&page` | Leaderboards |
| `GET /api/compare?a&b` | Two-player comparison (`username\|PLATFORM`) |
| `GET /api/health` | Liveness/readiness probe |
| `GET /api/admin/status` | Ops snapshot (auth required) |

Every public endpoint is IP rate-limited and returns
`X-RateLimit-*` headers. Responses follow `{ ok, data, meta }`.

---

## 🔄 Caching & background jobs

Caching is cache-aside via [`src/lib/cache/redis.ts`](src/lib/cache/redis.ts)
(Redis backend, in-memory fallback). External APIs are never hit on every page
load. Warm the leaderboard caches on a schedule:

```bash
npm run refresh:leaderboards     # wire to cron / Vercel Cron / GitHub Actions
```

---

## 📊 Admin dashboard

`/admin` (sign in with `ADMIN_TOKEN`) shows the active provider, per-provider
health + latency, the fallover chain, cache backend/size and the 1-hour error
rate. Auto-refreshes every 15s.

---

## 🧱 Project structure

```
src/
├─ app/                    # App Router pages + API routes
│  ├─ api/                 # players, leaderboards, compare, health, admin
│  ├─ player/[platform]/[username]/
│  ├─ operators/ compare/ leaderboards/ about/ admin/
│  ├─ robots.ts  sitemap.ts  layout.tsx  globals.css
├─ components/             # ui/ (shadcn), charts/, player/, layout/, admin/…
├─ hooks/                  # TanStack Query hooks
├─ lib/
│  ├─ providers/          # ← provider architecture
│  ├─ cache/              # Redis + memory cache
│  ├─ db/                 # Prisma client
│  ├─ stats-service.ts    # app-facing facade (cache + fallover + persistence)
│  ├─ leaderboard-service.ts
│  ├─ rate-limit.ts  validation.ts  api-helpers.ts  logger.ts
└─ middleware.ts          # CSP + admin edge gate
prisma/                    # schema, migrations, seed
scripts/                   # background jobs
```

---

## 🔐 Security

- Input validation with Zod on every endpoint.
- IP-based fixed-window rate limiting + temporary blocking on repeated abuse.
- Per-provider throttle so third-party APIs are never overloaded.
- Secure headers (`next.config.mjs`) + CSP (`middleware.ts`).
- Admin endpoints gated by bearer token / httpOnly cookie.
- Secrets only via environment variables.

---

## 📦 Deployment

- **Docker:** `docker compose up --build` (includes Postgres + Redis).
- **Vercel:** import the repo, add `DATABASE_URL`, `REDIS_URL` (e.g. Upstash),
  `ADMIN_TOKEN`, and provider keys. The build runs `prisma generate`
  automatically. Add a Vercel Cron hitting the refresh job.

---

## ⚠️ Disclaimer

SiegeStats is an independent project, **not affiliated with or endorsed by
Ubisoft**. Rainbow Six Siege and related marks are trademarks of Ubisoft
Entertainment. The bundled `MockProvider` returns synthetic demo data; wire a
real provider (and ensure you comply with its Terms of Service) for live stats.

## 📄 License

MIT
