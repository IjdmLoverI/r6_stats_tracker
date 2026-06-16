import { ok, withApi } from "@/lib/api-helpers";
import { getPlayerStats } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

// Note: handler signature is normalized by withApi; we read the id from the URL.
export const GET = withApi(async (req) => {
  const id = decodeURIComponent(new URL(req.url).pathname.split("/").filter(Boolean).pop() ?? "");
  const { data, cacheHit, provider, stale } = await getPlayerStats(id);
  return ok(data, { cacheHit, provider, stale });
});
