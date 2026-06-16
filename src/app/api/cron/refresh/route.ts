import { NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/leaderboard-service";
import { getGlobalOperatorStats } from "@/lib/operator-meta-service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cache-warming cron (wired via vercel.json). Recomputes the leaderboard and
 * global operator meta off-peak so user requests are always served from cache —
 * this is what keeps third-party (R6Data) call volume low and avoids tripping
 * its free-tier rate limit.
 *
 * Protected by CRON_SECRET when set (Vercel Cron sends it as a Bearer token).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  const results: Record<string, unknown> = {};
  try {
    const lb = await getLeaderboard({ metric: "mmr", page: 1, pageSize: 25 });
    results.leaderboard = { available: lb.available, total: lb.total };
  } catch (err) {
    results.leaderboardError = err instanceof Error ? err.message : String(err);
  }
  try {
    const ops = await getGlobalOperatorStats("PC");
    results.operators = { players: ops.players, count: ops.operators.length };
  } catch (err) {
    results.operatorsError = err instanceof Error ? err.message : String(err);
  }

  return NextResponse.json({ ok: true, warmedAt: new Date().toISOString(), results });
}
