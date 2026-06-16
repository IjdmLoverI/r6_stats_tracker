import { ok, withApi } from "@/lib/api-helpers";
import { getOperatorStats } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

export const GET = withApi(async (req) => {
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  // .../players/<id>/operators
  const id = decodeURIComponent(parts[parts.length - 2] ?? "");
  const { data, cacheHit, provider, stale } = await getOperatorStats(id);
  // `data` may be [] when the active provider doesn't expose operator stats —
  // that's an intentional graceful fallback, not an error.
  return ok(data, { cacheHit, provider, stale, available: data.length > 0 });
});
