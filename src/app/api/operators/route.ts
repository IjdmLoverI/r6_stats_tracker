import { ok, withApi } from "@/lib/api-helpers";
import { platformSchema } from "@/lib/validation";
import { getGlobalOperatorStats } from "@/lib/operator-meta-service";

export const dynamic = "force-dynamic";
// Aggregating several players can take a few seconds on a cold cache.
export const maxDuration = 60;

export const GET = withApi(async (req) => {
  const url = new URL(req.url);
  const platform = platformSchema.catch("PC").parse(url.searchParams.get("platform") ?? "PC");
  const result = await getGlobalOperatorStats(platform);
  return ok(
    { operators: result.operators, players: result.players },
    { source: result.source, cacheHit: result.cacheHit },
  );
});
