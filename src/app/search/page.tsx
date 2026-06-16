import type { Metadata } from "next";
import { Search } from "lucide-react";
import { PlayerSearchForm } from "@/components/player/player-search-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Player Search",
  description: "Search any Rainbow Six Siege player by Ubisoft username and platform.",
};

export default function SearchPage() {
  return (
    <div className="container max-w-3xl py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <Search className="h-6 w-6" />
        </span>
        <h1 className="text-3xl font-bold">Find a Player</h1>
        <p className="mt-2 text-muted-foreground">Enter a Ubisoft username and pick a platform.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <PlayerSearchForm size="lg" />
        </CardContent>
      </Card>

      <div className="mt-8 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Tips</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>Usernames are case-sensitive on some platforms.</li>
          <li>PlayStation uses your PSN ID; Xbox uses your Gamertag.</li>
          <li>Profiles are cached for 15 minutes for fast loading.</li>
        </ul>
      </div>
    </div>
  );
}
