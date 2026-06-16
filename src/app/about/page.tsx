import type { Metadata } from "next";
import { Database, GitBranch, Layers, Lock, RefreshCw, Server } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About",
  description: "How SiegeStats is built — provider architecture, caching, and resilience.",
};

const ARCH = [
  { icon: Layers, title: "Provider Abstraction", body: "Every data source implements a single StatsProvider interface (getPlayer, getPlayerStats, getOperatorStats, getRankHistory). The UI and API never reference a concrete provider." },
  { icon: GitBranch, title: "Automatic Fallover", body: "A configurable provider chain tries the primary source first, then fallbacks, and finally a built-in demo provider so the app never hard-fails." },
  { icon: Database, title: "Local Persistence", body: "Successful responses are upserted into PostgreSQL via Prisma, so player stats remain available even if an external provider disappears." },
  { icon: RefreshCw, title: "Layered Caching", body: "Redis caches results with per-resource TTLs (players 15m, operators 1h, leaderboards 30m) and background refresh jobs keep hot data warm." },
  { icon: Lock, title: "Security", body: "IP rate limiting with abuse detection, Zod input validation, secure headers, CSP, and an admin-token gate on operational endpoints." },
  { icon: Server, title: "Deploy Anywhere", body: "Ships with Docker + docker-compose (Postgres + Redis) and is Vercel-compatible with a standalone build target." },
];

export default function AboutPage() {
  return (
    <div className="container max-w-4xl py-12">
      <h1 className="text-3xl font-bold">About SiegeStats</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        SiegeStats is a production-grade Rainbow Six Siege analytics platform engineered around one principle:{" "}
        <span className="text-foreground">never depend on a single statistics provider.</span> R6 has no reliable
        long-term public stats API, so the entire system is built behind a provider abstraction that can be swapped or
        extended without touching the rest of the app.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {ARCH.map((a) => (
          <Card key={a.title}>
            <CardHeader className="flex-row items-center gap-3 space-y-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <a.icon className="h-5 w-5" />
              </span>
              <CardTitle className="text-base">{a.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{a.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-base">Tech Stack</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          {["Next.js 15", "TypeScript", "TailwindCSS", "shadcn/ui", "TanStack Query", "Recharts", "Prisma", "PostgreSQL", "Redis", "Zod", "Docker"].map(
            (t) => (
              <span key={t} className="rounded-full border border-border bg-surface-2 px-3 py-1">
                {t}
              </span>
            ),
          )}
        </CardContent>
      </Card>

      <p className="mt-8 text-xs text-muted-foreground">
        SiegeStats is an independent project and is not affiliated with or endorsed by Ubisoft. Rainbow Six Siege and
        all related marks are trademarks of Ubisoft Entertainment.
      </p>
    </div>
  );
}
