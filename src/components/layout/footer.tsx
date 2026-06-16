import Link from "next/link";
import { Crosshair } from "lucide-react";
import { SITE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface/40">
      <div className="container flex flex-col gap-6 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm space-y-3">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <Crosshair className="h-4 w-4" />
            </span>
            Siege<span className="-ml-1.5 text-accent">Stats</span>
          </div>
          <p className="text-sm text-muted-foreground">{SITE.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
          <div className="space-y-2">
            <p className="font-semibold">Explore</p>
            <Link href="/search" className="block text-muted-foreground hover:text-foreground">Player Search</Link>
            <Link href="/operators" className="block text-muted-foreground hover:text-foreground">Operators</Link>
            <Link href="/leaderboards" className="block text-muted-foreground hover:text-foreground">Leaderboards</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">Tools</p>
            <Link href="/compare" className="block text-muted-foreground hover:text-foreground">Compare Players</Link>
            <Link href="/about" className="block text-muted-foreground hover:text-foreground">About</Link>
            <Link href="/admin" className="block text-muted-foreground hover:text-foreground">Admin</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">Status</p>
            <Link href="/api/health" className="block text-muted-foreground hover:text-foreground">Health</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-border py-4">
        <div className="container flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} {SITE.name}. Not affiliated with Ubisoft.</p>
          <p>Rainbow Six Siege is a trademark of Ubisoft Entertainment.</p>
        </div>
      </div>
    </footer>
  );
}
