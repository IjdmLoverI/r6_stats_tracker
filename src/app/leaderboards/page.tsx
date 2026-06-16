import type { Metadata } from "next";
import { LeaderboardExplorer } from "@/components/leaderboards/leaderboard-explorer";

export const metadata: Metadata = {
  title: "Leaderboards",
  description: "Global Rainbow Six Siege leaderboards — highest K/D, win rate, most matches and top ranks.",
};

export default function LeaderboardsPage() {
  return (
    <div className="container py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Leaderboards</h1>
        <p className="mt-2 text-muted-foreground">The best of the best, ranked by the metrics that matter.</p>
      </div>
      <LeaderboardExplorer />
    </div>
  );
}
