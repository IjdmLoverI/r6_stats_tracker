import { ok, withApi } from "@/lib/api-helpers";
import { leaderboardQuerySchema } from "@/lib/validation";
import { getLeaderboard } from "@/lib/leaderboard-service";

export const dynamic = "force-dynamic";

export const GET = withApi(async (req) => {
  const url = new URL(req.url);
  const q = leaderboardQuerySchema.parse({
    metric: url.searchParams.get("metric") ?? undefined,
    search: url.searchParams.get("search") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
  });

  const result = await getLeaderboard(q);
  return ok(
    { entries: result.entries, total: result.total, page: result.page, pageSize: result.pageSize, available: result.available },
    { cacheHit: result.cacheHit, source: result.source, metric: result.metric },
  );
});
