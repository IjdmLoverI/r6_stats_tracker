import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Database,
  Gauge,
  Layers,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlayerSearchForm } from "@/components/player/player-search-form";

const FEATURES = [
  { icon: Users, title: "Player Profiles", desc: "Deep dives on K/D, win rate, headshot %, MMR and more.", href: "/search" },
  { icon: Swords, title: "Operator Stats", desc: "Pick, win and ban rates per operator with full sorting.", href: "/operators" },
  { icon: BarChart3, title: "Compare", desc: "Two players side-by-side with radar & bar charts.", href: "/compare" },
  { icon: Trophy, title: "Leaderboards", desc: "Global rankings by K/D, win rate, matches and rank.", href: "/leaderboards" },
];

const PILLARS = [
  { icon: Layers, title: "Provider Architecture", desc: "A pluggable abstraction over R6 Tracker, R6Data, Ubisoft & custom sources. Switching providers is a one-line change." },
  { icon: Database, title: "Resilient Persistence", desc: "Stats are cached and stored locally, so profiles keep working even when an external API goes down." },
  { icon: Gauge, title: "Smart Caching", desc: "Redis-backed caching with per-resource TTLs and background refresh — never hammering third-party APIs." },
  { icon: ShieldCheck, title: "Secure by Default", desc: "IP rate limiting, abuse detection, input validation, secure headers and CSP out of the box." },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="container py-20 md:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow mb-5 text-xs">Provider-agnostic R6 analytics</span>
            <h1 className="mt-2 text-balance text-4xl font-bold uppercase tracking-tight sm:text-6xl">
              Master your <span className="text-gradient">Rainbow Six Siege</span> stats
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-muted-foreground">
              Track ranks, operators, and trends across PC, PlayStation and Xbox. Compare players, climb the
              leaderboards, and never lose your data to a dead API again.
            </p>
            <div className="mx-auto mt-8 max-w-2xl">
              <PlayerSearchForm size="lg" />
              <p className="mt-3 text-xs text-muted-foreground">
                Try a demo: <Link className="text-accent hover:underline" href="/player/PC/Pengu">Pengu</Link>,{" "}
                <Link className="text-accent hover:underline" href="/player/PC/Beaulo">Beaulo</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="container py-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Link key={f.title} href={f.href} className="group">
              <Card className="h-full transition-all hover:border-accent/50 hover:shadow-glow">
                <CardContent className="space-y-3 p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <f.icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">
                    Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Architecture pillars */}
      <section className="border-t border-border bg-surface/30">
        <div className="container py-16">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-3xl font-bold">Built to survive API changes</h2>
            <p className="mt-3 text-muted-foreground">
              SiegeStats never depends on a single data source. The whole app talks to one interface.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {PILLARS.map((p) => (
              <Card key={p.title}>
                <CardContent className="flex gap-4 p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-accent">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{p.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-20">
        <Card className="overflow-hidden border-accent/30 bg-gradient-to-br from-accent/10 to-transparent">
          <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to climb?</h2>
            <p className="max-w-xl text-muted-foreground">
              Search any player, study the meta, and compare your stats against the best in the world.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/search">Find a Player</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/leaderboards">View Leaderboards</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
