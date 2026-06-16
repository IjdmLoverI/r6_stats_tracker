import { ok, withApi } from "@/lib/api-helpers";
import { playerSearchSchema } from "@/lib/validation";
import { searchPlayer } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

export const GET = withApi(async (req) => {
  const url = new URL(req.url);
  const { username, platform } = playerSearchSchema.parse({
    username: url.searchParams.get("username") ?? "",
    platform: url.searchParams.get("platform") ?? "PC",
  });

  const { data, cacheHit, provider, stale } = await searchPlayer(username, platform);
  return ok(data, { cacheHit, provider, stale });
});
