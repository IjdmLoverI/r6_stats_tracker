import { ok, fail, withApi } from "@/lib/api-helpers";
import { platformSchema, usernameSchema } from "@/lib/validation";
import { getOperatorStats, getPlayerStats, searchPlayer } from "@/lib/stats-service";
import type { Platform } from "@/lib/providers/types";

export const dynamic = "force-dynamic";

/** Parse "username|PLATFORM" -> resolve to player + stats + top operators. */
async function resolve(token: string) {
  const [rawName, rawPlatform] = token.split("|");
  const username = usernameSchema.parse(rawName ?? "");
  const platform = platformSchema.parse((rawPlatform ?? "PC") as Platform);

  const { data: player } = await searchPlayer(username, platform);
  const { data: stats } = await getPlayerStats(player.id);
  const { data: operators } = await getOperatorStats(player.id);
  const favorites = [...operators]
    .sort((a, b) => (b.pickRate ?? 0) - (a.pickRate ?? 0))
    .slice(0, 3)
    .map((o) => o.name);
  return { player, stats, favorites };
}

export const GET = withApi(async (req) => {
  const url = new URL(req.url);
  const a = url.searchParams.get("a");
  const b = url.searchParams.get("b");
  if (!a || !b) return fail("Both 'a' and 'b' players are required (format: username|PLATFORM)", 422);

  const [left, right] = await Promise.all([resolve(a), resolve(b)]);
  return ok({ a: left, b: right });
});
