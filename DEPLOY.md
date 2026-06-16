# Deploying SiegeStats for free

Free stack: **Vercel** (app) + **Upstash Redis** (shared cache). **No database needed.**

Why Redis is required here: Vercel runs the app as serverless functions whose
in-memory cache does **not** persist between requests. Without a shared cache the
app would call R6Data on every page load and quickly hit its free-tier rate
limit. Upstash gives a persistent shared cache and makes rate-limiting work
across all function instances. (`ioredis` connects to Upstash directly — no code
change.)

---

## 1. Put the code on GitHub

```bash
git init
git add -A
git commit -m "SiegeStats"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<you>/siegestats.git
git branch -M main
git push -u origin main
```

`.env` is gitignored — your API key is **not** committed. 

## 2. Create a free Upstash Redis database

1. Sign up at https://upstash.com (free tier, no card).
2. **Create Database** → any region close to your Vercel region → Free.
3. Open the database → **Connect** → copy the **`ioredis`** connection string
   (looks like `rediss://default:<password>@<host>:6379`).

## 3. Import the repo into Vercel

1. Sign up at https://vercel.com with your GitHub account (Hobby = free,
   non-commercial).
2. **Add New → Project** → import the `siegestats` repo. Framework auto-detects
   as Next.js. Leave build settings default.
3. Add **Environment Variables** (Production + Preview):

   | Key | Value |
   |-----|-------|
   | `STATS_PROVIDER` | `r6data` |
   | `STATS_PROVIDER_FALLBACKS` | *(leave empty)* |
   | `R6DATA_API_KEY` | your R6Data key |
   | `R6DATA_BASE_URL` | `https://api.r6data.com` |
   | `REDIS_URL` | the Upstash `rediss://…` string |
   | `ADMIN_TOKEN` | a long random string |
   | `CRON_SECRET` | a long random string |
   | `NEXT_PUBLIC_SITE_URL` | `https://<your-app>.vercel.app` |

4. **Deploy.** First build takes ~2 min.

## 4. (Already configured) Cache-warming cron

`vercel.json` schedules `/api/cron/refresh` to pre-warm the leaderboard and
operator meta so users hit cache and upstream call volume stays low.

> Note: on the **Hobby** plan Vercel runs crons about **once per day** even if
> the schedule says more often — that's fine, the caches also refresh on demand.
> Vercel injects the `CRON_SECRET` as a Bearer token automatically.

---

## Notes & limits

- **No Postgres required** — persistence is optional and disabled gracefully.
  (If you later add one, set `DATABASE_URL` to a free Neon database and run
  `npm run prisma:deploy`.)
- **R6Data free tier is rate-limited.** With the shared cache + cron warming,
  normal traffic stays well within it. Heavy public traffic may need a paid
  R6Data tier or a second key.
- **Custom domain / commercial use:** Vercel Hobby is non-commercial; use a Pro
  plan for production/business use.
