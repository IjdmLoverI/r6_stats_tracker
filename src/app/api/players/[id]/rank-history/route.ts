import { ok, withApi } from "@/lib/api-helpers";
import { getRankHistory } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

export const GET = withApi(async (req) => {
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  // .../players/<id>/rank-history
  const id = decodeURIComponent(parts[parts.length - 2] ?? "");
  const { data, cacheHit, provider, stale } = await getRankHistory(id);
  return ok(data, { cacheHit, provider, stale, available: data.length > 0 });
});
