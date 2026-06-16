/**
 * Background refresh job — warms leaderboard caches so user requests are
 * always served from cache (external APIs are never hit on page load).
 *
 * Run on a schedule (cron, GitHub Actions, Vercel Cron, or a sidecar):
 *   * /30 * * * *  npm run refresh:leaderboards
 *
 * Because getLeaderboard() writes to the shared cache, invoking it here
 * pre-populates every metric/platform combination.
 */
import { getLeaderboard, type LeaderboardMetric } from "../src/lib/leaderboard-service";

const METRICS: LeaderboardMetric[] = ["mmr", "kd", "matchesPlayed"];

async function main() {
  let warmed = 0;
  for (const metric of METRICS) {
    await getLeaderboard({ metric, page: 1, pageSize: 25 });
    warmed++;
  }
  console.log(`Warmed ${warmed} leaderboard cache entries at ${new Date().toISOString()}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Leaderboard refresh failed:", err);
    process.exit(1);
  });
