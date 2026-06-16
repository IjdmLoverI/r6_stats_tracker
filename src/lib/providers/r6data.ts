import { BaseHttpProvider } from "./base";
import { cache } from "@/lib/cache/redis";
import { mmrToRank, OPERATORS } from "./operators-data";
import {
  type LeaderboardRow,
  type OperatorRosterEntry,
  type OperatorStats,
  type Platform,
  type Player,
  type PlayerStats,
  type RankHistory,
  PlayerNotFoundError,
} from "./types";

/**
 * R6Data provider — https://r6data.com (API host https://api.r6data.com).
 *
 * REAL free data source. Create a free key at https://r6data.com/dashboard and
 * set R6DATA_API_KEY; the key is sent in the `api-key` header. Verified against
 * live responses (Jun 2026). Endpoints used:
 *   - /api/stats?type=accountInfo    -> level, avatar, canonical name
 *   - /api/stats?type=fullStats      -> data.segments[] (overview + per-season)
 *   - /api/stats?type=operatorStats  -> { operators: [...] }
 *
 * Stats R6Data does not expose (e.g. operator ban rate) are returned as `null`
 * and render as "—" — never fabricated. Pick rate is COMPUTED from each
 * operator's share of rounds played (real data, not a guess).
 */
export class R6DataProvider extends BaseHttpProvider {
  readonly key = "r6data";
  readonly displayName = "R6Data";
  protected readonly baseUrl = process.env.R6DATA_BASE_URL || "https://api.r6data.com";
  protected healthProbePath = "/api/servicestatus";

  protected headers(): Record<string, string> {
    const h = super.headers();
    if (process.env.R6DATA_API_KEY) h["api-key"] = process.env.R6DATA_API_KEY;
    return h;
  }

  isConfigured(): boolean {
    return Boolean(this.baseUrl && process.env.R6DATA_API_KEY);
  }

  private platformType(p: Platform): string {
    return ({ PC: "uplay", PSN: "psn", XBOX: "xbl" } as const)[p];
  }

  /** Request with a short shared-cache dedup so a profile load that touches
   * fullStats/operatorStats from several methods only hits upstream once. */
  private async getJson<T>(type: string, username: string, platform: Platform): Promise<T> {
    const path = `/api/stats?type=${type}&nameOnPlatform=${encodeURIComponent(username)}&platformType=${this.platformType(platform)}`;
    const ck = `r6data:req:${type}:${platform}:${username.toLowerCase()}`;
    const hit = await cache.get<T>(ck);
    if (hit) return hit;
    const data = await this.request<T>(path);
    await cache.set(ck, data, 60);
    return data;
  }

  async getPlayer(username: string, platform: Platform): Promise<Player> {
    const acc = await this.getJson<any>("accountInfo", username, platform);
    const exists = acc && (acc.level != null || (acc.profiles?.length ?? 0) > 0);
    if (!exists) throw new PlayerNotFoundError(this.key, username);

    const canonical = acc.profiles?.[0]?.nameOnPlatform ?? username;
    const id = `${this.key}:${platform}:${canonical.toLowerCase()}`;

    // Enrich with rank/MMR/K-D summary from fullStats (best-effort).
    let currentMmr: number | null = null;
    let kd: number | null = null;
    let winRate: number | null = null;
    let matches: number | null = null;
    try {
      const fs = parseFullStats(await this.getJson<any>("fullStats", username, platform));
      currentMmr = fs.latestSeason ? segNum(fs.latestSeason.stats, "mmr") : null;
      kd = segNum(fs.overview?.stats, "kdRatio");
      winRate = winRateOf(fs.overview?.stats);
      matches = segNum(fs.overview?.stats, "matchesPlayed");
    } catch {
      /* summary stays null → renders as "—" */
    }

    return {
      id,
      providerId: profileIdFromAvatar(acc.profilePicture) ?? id,
      provider: this.key,
      username: canonical,
      platform,
      avatarUrl: acc.profilePicture ?? null,
      level: numOrNull(acc.level ?? acc.profile?.level),
      currentRank: currentMmr != null ? mmrToRank(currentMmr) : null,
      currentMmr,
      kd,
      winRate,
      matchesPlayed: matches,
      lastFetched: new Date().toISOString(),
    };
  }

  async getPlayerStats(playerId: string): Promise<PlayerStats> {
    const [, platform, username] = playerId.split(":");
    const plat = platform as Platform;
    const fs = parseFullStats(await this.getJson<any>("fullStats", username!, plat));
    if (!fs.overview && !fs.latestSeason) throw new PlayerNotFoundError(this.key, username!);

    const ov = fs.overview?.stats;
    const seasonStats = fs.latestSeason?.stats;
    const mmr = seasonStats ? segNum(seasonStats, "mmr") : null;

    // headshot %, assists and hours aren't in the overview — aggregate them
    // from operator data (real, just summed across operators).
    const agg = await this.aggregateFromOperators(username!, plat);

    return {
      playerId,
      username: fs.canonicalName ?? username!,
      platform: plat,
      rank: mmr != null ? mmrToRank(mmr) : null,
      mmr,
      rp: mmr,
      kills: segNum(ov, "kills"),
      deaths: segNum(ov, "deaths"),
      assists: agg.assists,
      kd: segNum(ov, "kdRatio"),
      wins: segNum(ov, "matchesWon"),
      losses: segNum(ov, "matchesLost"),
      winRate: winRateOf(ov),
      headshotPct: agg.headshotPct,
      matchesPlayed: segNum(ov, "matchesPlayed"),
      hoursPlayed: agg.hours,
      seasonal: fs.latestSeason
        ? {
            season: fs.latestSeason.metadata?.shortName ?? "Current",
            rank: mmr != null ? mmrToRank(mmr) : null,
            mmr,
            kd: segNum(seasonStats, "kdRatio"),
            winRate: winRateOf(seasonStats),
            wins: segNum(seasonStats, "matchesWon"),
            losses: segNum(seasonStats, "matchesLost"),
          }
        : null,
    };
  }

  async getOperatorStats(playerId: string): Promise<OperatorStats[]> {
    const [, platform, username] = playerId.split(":");
    const json = await this.getJson<any>("operatorStats", username!, platform as Platform);
    const list: any[] = Array.isArray(json?.operators) ? json.operators : [];
    if (!list.length) return [];

    const icons = await this.iconMap();

    // Pick rate = this operator's share of total rounds played (real metric).
    const totalRounds = list.reduce((s, o) => s + (numOrNull(o.roundsPlayed) ?? 0), 0) || 0;

    return list.map((o) => {
      const name = o.operator ?? "Unknown";
      const meta = OPERATORS.find((m) => m.name.toLowerCase() === String(name).toLowerCase());
      const rounds = numOrNull(o.roundsPlayed) ?? 0;
      return {
        name,
        side: String(o.side ?? "").toLowerCase().startsWith("def") ? "DEFENDER" : "ATTACKER",
        role: meta?.role ?? "—",
        iconUrl: icons.get(String(name).toLowerCase()) ?? null,
        pickRate: totalRounds > 0 ? Number(((rounds / totalRounds) * 100).toFixed(1)) : null,
        winRate: numOrNull(o.winPercent),
        banRate: null, // not exposed by R6Data → renders as "—"
        kills: numOrNull(o.kills),
        deaths: numOrNull(o.deaths),
        kd: numOrNull(o.kd),
      } satisfies OperatorStats;
    });
  }

  /** Full operator roster with icon URLs (cached 24h). */
  async getOperatorRoster(): Promise<OperatorRosterEntry[]> {
    const ck = "r6data:req:operators-roster";
    let list = await cache.get<any[]>(ck);
    if (!list) {
      list = await this.request<any[]>("/api/operators");
      await cache.set(ck, list, 86400);
    }
    if (!Array.isArray(list)) return [];
    return list.map((o) => ({
      name: o.name ?? "Unknown",
      side: String(o.side ?? "").toLowerCase().startsWith("def") ? "DEFENDER" : "ATTACKER",
      role: Array.isArray(o.roles) ? o.roles.join(" · ") : (o.role ?? "—"),
      iconUrl: o.icon_url ?? null,
    }));
  }

  /** name(lower) -> iconUrl map, derived from the cached roster. */
  private async iconMap(): Promise<Map<string, string>> {
    const roster = await this.getOperatorRoster().catch(() => [] as OperatorRosterEntry[]);
    const m = new Map<string, string>();
    for (const r of roster) if (r.iconUrl) m.set(r.name.toLowerCase(), r.iconUrl);
    return m;
  }

  async getRankHistory(playerId: string): Promise<RankHistory[]> {
    const [, platform, username] = playerId.split(":");
    const fs = parseFullStats(await this.getJson<any>("fullStats", username!, platform as Platform));
    const seasons = fs.seasonSegments
      .slice()
      .sort((a, b) => (a.attributes?.season ?? 0) - (b.attributes?.season ?? 0));
    const now = Date.now();

    return seasons
      .map((seg, i) => {
        const mmr = segNum(seg.stats, "mmr") ?? 0;
        return {
          season: seg.metadata?.shortName ?? seg.metadata?.seasonName ?? `S${seg.attributes?.season ?? i}`,
          rank: mmrToRank(mmr),
          mmr,
          rp: mmr,
          kd: segNum(seg.stats, "kdRatio") ?? undefined,
          winRate: winRateOf(seg.stats) ?? undefined,
          // No timestamp in the payload; order by season for the chart's X axis.
          recordedAt: new Date(now - (seasons.length - i) * 90 * 86400000).toISOString(),
        } satisfies RankHistory;
      })
      .filter((h) => h.mmr > 0);
  }

  /** Real global leaderboard (top ranked players by rank points). */
  async getLeaderboard(): Promise<LeaderboardRow[]> {
    const ck = "r6data:req:leaderboards";
    let list = await cache.get<any[]>(ck);
    if (!list) {
      list = await this.request<any[]>("/api/stats?type=leaderboards");
      await cache.set(ck, list, 600);
    }
    if (!Array.isArray(list)) return [];
    return list.map((e) => ({
      username: e.id ?? "Unknown",
      position: numOrNull(e.position) ?? 0,
      mmr: numOrNull(e.rankPoints),
      kd: numOrNull(e.kd),
      matchesPlayed: numOrNull(e.matchesPlayed),
    }));
  }

  /** Sum operator-level fields for stats the overview omits. */
  private async aggregateFromOperators(
    username: string,
    platform: Platform,
  ): Promise<{ headshotPct: number | null; assists: number | null; hours: number | null }> {
    try {
      const json = await this.getJson<any>("operatorStats", username, platform);
      const list: any[] = Array.isArray(json?.operators) ? json.operators : [];
      if (!list.length) return { headshotPct: null, assists: null, hours: null };
      let headshots = 0,
        kills = 0,
        assists = 0,
        ms = 0;
      for (const o of list) {
        headshots += numOrNull(o.headshots) ?? 0;
        kills += numOrNull(o.kills) ?? 0;
        assists += numOrNull(o.assists) ?? 0;
        ms += numOrNull(o.timePlayedMs) ?? 0;
      }
      return {
        headshotPct: kills > 0 ? Number(((headshots / kills) * 100).toFixed(1)) : null,
        assists: assists || null,
        hours: ms > 0 ? Number((ms / 3_600_000).toFixed(1)) : null,
      };
    } catch {
      return { headshotPct: null, assists: null, hours: null };
    }
  }
}

// ── parsing helpers ─────────────────────────────────────────────────────
interface Segment {
  type: string;
  stats: Record<string, { value: number } | undefined>;
  metadata?: { name?: string; shortName?: string; seasonName?: string };
  attributes?: { season?: number; gamemode?: string };
}

function parseFullStats(json: any): {
  overview: Segment | undefined;
  seasonSegments: Segment[];
  latestSeason: Segment | undefined;
  canonicalName: string | null;
} {
  const segments: Segment[] = json?.data?.segments ?? [];
  const overview = segments.find((s) => s.type === "overview");
  const seasonSegments = segments.filter((s) => s.type === "season" && s.attributes?.gamemode === "pvp_ranked");
  const pool = seasonSegments.length ? seasonSegments : segments.filter((s) => s.type === "season");
  const latestSeason = pool.slice().sort((a, b) => (b.attributes?.season ?? 0) - (a.attributes?.season ?? 0))[0];
  return { overview, seasonSegments: pool, latestSeason, canonicalName: null };
}

/** Read a numeric `stats[key].value`, or null. */
function segNum(stats: Record<string, { value: number } | undefined> | undefined, key: string): number | null {
  const v = stats?.[key]?.value;
  return numOrNull(v);
}

/** Win rate from matchesWon / matchesPlayed, rounded; null if unavailable. */
function winRateOf(stats: Record<string, { value: number } | undefined> | undefined): number | null {
  const won = segNum(stats, "matchesWon");
  const played = segNum(stats, "matchesPlayed");
  if (won == null || !played) return null;
  return Number(((won / played) * 100).toFixed(1));
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "string" ? parseFloat(v) : Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Ubisoft avatar URLs embed the profile UUID: avatars.ubisoft.com/<uuid>/... */
function profileIdFromAvatar(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const m = url.match(/avatars\.ubisoft\.com\/([0-9a-f-]{36})/i);
  return m ? m[1]! : null;
}
