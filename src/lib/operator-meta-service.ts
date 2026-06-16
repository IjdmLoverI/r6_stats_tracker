import { cache } from "@/lib/cache/redis";
import { getActiveProvider } from "@/lib/providers/registry";
import { getOperatorStats } from "@/lib/stats-service";
import { OPERATORS } from "@/lib/providers/operators-data";
import type { OperatorRosterEntry, OperatorSide, OperatorStats, Platform } from "@/lib/providers/types";

/**
 * Global operator meta.
 *
 * No free R6 source publishes true playerbase-wide operator pick/win/ban rates,
 * so we synthesize an HONEST global view by aggregating REAL per-operator data
 * across a sample of real players (via the active provider). Pick rate is each
 * operator's share of total activity (kills+deaths) across the sample; win rate
 * is activity-weighted. Ban rate isn't exposed by the data source → null ("—").
 *
 * The result is cached (1h) and labelled with its sample size so it's never
 * presented as more than it is.
 *
 * The sample is the current top-ranked players from the live leaderboard — they
 * have complete, reliably-fetchable operator data — so the meta is real and
 * self-sustaining rather than depending on a hand-picked list.
 */

// A true playerbase-wide figure isn't published by any free R6 API, and the
// free tier rate-limits large bursts — so we aggregate the largest sample the
// tier sustains (top ranked players) and cache it for hours to spend quota
// sparingly.
const SAMPLE_SIZE = 25;
const META_TTL_SECONDS = 6 * 3600;

export interface GlobalOperatorStat extends OperatorStats {
  /** Number of sampled players who played this operator. */
  sampleSize: number;
}

export interface GlobalOperatorResult {
  operators: GlobalOperatorStat[];
  players: number; // how many sample players returned data
  source: string;
  cacheHit: boolean;
}

interface Acc {
  kills: number;
  deaths: number;
  wrSum: number;
  wrWeight: number;
  players: number;
  side: OperatorSide;
  role: string;
}

/** Run `fn` over `items` with at most `limit` in flight; never rejects. */
async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results = new Array<PromiseSettledResult<R>>(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      try {
        results[idx] = { status: "fulfilled", value: await fn(items[idx]!) };
      } catch (reason) {
        results[idx] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export async function getGlobalOperatorStats(platform: Platform = "PC"): Promise<GlobalOperatorResult> {
  const ck = `siege:opmeta:${platform}`;
  const cached = await cache.get<GlobalOperatorResult>(ck);
  if (cached) return { ...cached, cacheHit: true };

  const provider = getActiveProvider();

  // Operator roster (with icons) is the baseline so every operator appears even
  // with no sample data. Falls back to the local roster (no icons) if needed.
  let roster: OperatorRosterEntry[] = [];
  if (provider.getOperatorRoster) roster = await provider.getOperatorRoster().catch(() => []);
  const baseline: OperatorRosterEntry[] = roster.length
    ? roster
    : OPERATORS.map((o) => ({ name: o.name, side: o.side, role: o.role, iconUrl: null }));

  // Sample = current top-ranked players from the live leaderboard.
  let sampleNames: string[] = [];
  if (provider.getLeaderboard) {
    const board = await provider.getLeaderboard().catch(() => []);
    sampleNames = board.slice(0, SAMPLE_SIZE).map((r) => r.username);
  }

  // Pull each sample player's operator stats with capped concurrency so we
  // don't hammer the upstream with 100 simultaneous requests. Build playerIds
  // directly so we skip a profile lookup.
  const results = await mapLimit(sampleNames, 8, (name) =>
    getOperatorStats(`${provider.key}:${platform}:${name.toLowerCase()}`),
  );

  const acc = new Map<string, Acc>();
  let players = 0;
  for (const r of results) {
    if (r.status !== "fulfilled" || !r.value.data.length) continue;
    players++;
    for (const op of r.value.data as OperatorStats[]) {
      const cur =
        acc.get(op.name) ?? { kills: 0, deaths: 0, wrSum: 0, wrWeight: 0, players: 0, side: op.side, role: op.role };
      const k = op.kills ?? 0;
      const d = op.deaths ?? 0;
      cur.kills += k;
      cur.deaths += d;
      const weight = k + d;
      if (op.winRate != null && weight > 0) {
        cur.wrSum += op.winRate * weight;
        cur.wrWeight += weight;
      }
      cur.players += 1;
      acc.set(op.name, cur);
    }
  }

  const totalActivity = [...acc.values()].reduce((s, v) => s + v.kills + v.deaths, 0) || 1;

  // Roster baseline so every operator appears (with its icon); those without
  // sample data render all metrics as "—".
  const operators: GlobalOperatorStat[] = baseline.map((meta) => {
    const a = acc.get(meta.name);
    if (!a) {
      return {
        name: meta.name,
        side: meta.side,
        role: meta.role,
        iconUrl: meta.iconUrl,
        pickRate: null,
        winRate: null,
        banRate: null,
        kills: null,
        deaths: null,
        kd: null,
        sampleSize: 0,
      };
    }
    const activity = a.kills + a.deaths;
    return {
      name: meta.name,
      side: meta.side,
      role: meta.role,
      iconUrl: meta.iconUrl,
      pickRate: Number(((activity / totalActivity) * 100).toFixed(1)),
      winRate: a.wrWeight > 0 ? Number((a.wrSum / a.wrWeight).toFixed(1)) : null,
      banRate: null, // not exposed by the data source
      kills: a.kills,
      deaths: a.deaths,
      kd: a.deaths > 0 ? Number((a.kills / a.deaths).toFixed(2)) : null,
      sampleSize: a.players,
    };
  });

  const result: GlobalOperatorResult = { operators, players, source: provider.key, cacheHit: false };
  // Only cache for the full TTL once we actually have data; otherwise cache
  // briefly so a cold/failed fetch retries soon.
  await cache.set(ck, result, players > 0 ? META_TTL_SECONDS : 60);
  return result;
}
