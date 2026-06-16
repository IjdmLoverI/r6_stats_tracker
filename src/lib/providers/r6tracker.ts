import { BaseHttpProvider } from "./base";
import {
  type OperatorStats,
  type Platform,
  type Player,
  type PlayerStats,
  type RankHistory,
  PlayerNotFoundError,
  UnsupportedOperationError,
} from "./types";

/**
 * R6 Tracker (tracker.gg) provider.
 *
 * This is a real-shaped adapter: it shows exactly where live HTTP calls and
 * response mapping go. It is intentionally guarded behind `isConfigured()` so
 * the app never attempts calls without an API key. Endpoint paths/response
 * shapes will need to be confirmed against the provider's current API — they
 * are isolated to the private `map*` methods so a provider API change is a
 * localized edit, never an app-wide rewrite.
 */
export class R6TrackerProvider extends BaseHttpProvider {
  readonly key = "r6tracker";
  readonly displayName = "R6 Tracker";
  protected readonly baseUrl = process.env.R6TRACKER_BASE_URL;
  protected healthProbePath = "/standard/leaderboards";

  private platformSegment(p: Platform): string {
    return ({ PC: "ubi", PSN: "psn", XBOX: "xbl" } as const)[p];
  }

  protected headers(): Record<string, string> {
    const h = super.headers();
    if (process.env.R6TRACKER_API_KEY) h["TRN-Api-Key"] = process.env.R6TRACKER_API_KEY;
    return h;
  }

  isConfigured(): boolean {
    return Boolean(this.baseUrl && process.env.R6TRACKER_API_KEY);
  }

  async getPlayer(username: string, platform: Platform): Promise<Player> {
    type Resp = { data?: { platformInfo?: { platformUserHandle?: string; avatarUrl?: string }; segments?: any[] } };
    const json = await this.request<Resp>(
      `/standard/profile/${this.platformSegment(platform)}/${encodeURIComponent(username)}`,
    );
    if (!json?.data?.platformInfo) throw new PlayerNotFoundError(this.key, username);

    const overview = json.data.segments?.find((s) => s.type === "overview")?.stats ?? {};
    const id = `${this.key}:${platform}:${username.toLowerCase()}`;
    return {
      id,
      providerId: id,
      provider: this.key,
      username: json.data.platformInfo.platformUserHandle ?? username,
      platform,
      avatarUrl: json.data.platformInfo.avatarUrl ?? null,
      level: overview.level?.value ?? null,
      currentRank: overview.rankName?.metadata?.name ?? overview.rankName?.value ?? null,
      currentMmr: overview.rankPoints?.value ?? overview.mmr?.value ?? null,
      kd: overview.kd?.value ?? null,
      winRate: overview.wlPercentage?.value ?? null,
      matchesPlayed: overview.matchesPlayed?.value ?? null,
      lastFetched: new Date().toISOString(),
    };
  }

  async getPlayerStats(playerId: string): Promise<PlayerStats> {
    const [, platform, username] = playerId.split(":");
    type Resp = { data?: { segments?: any[] } };
    const json = await this.request<Resp>(
      `/standard/profile/${this.platformSegment(platform as Platform)}/${encodeURIComponent(username!)}`,
    );
    const s = json.data?.segments?.find((seg) => seg.type === "overview")?.stats;
    if (!s) throw new PlayerNotFoundError(this.key, username!);
    const v = (k: string) => s[k]?.value ?? 0;
    return {
      playerId,
      username: username!,
      platform: platform as Platform,
      rank: s.rankName?.metadata?.name ?? "Unranked",
      mmr: v("rankPoints"),
      rp: v("rankPoints"),
      kills: v("kills"),
      deaths: v("deaths"),
      assists: v("assists"),
      kd: v("kd"),
      wins: v("wins"),
      losses: v("losses"),
      winRate: v("wlPercentage"),
      headshotPct: v("headshotPct"),
      matchesPlayed: v("matchesPlayed"),
      hoursPlayed: v("timePlayed") / 3600,
      seasonal: null,
    };
  }

  async getOperatorStats(playerId: string): Promise<OperatorStats[]> {
    const [, platform, username] = playerId.split(":");
    type Resp = { data?: { segments?: any[] } };
    const json = await this.request<Resp>(
      `/standard/profile/${this.platformSegment(platform as Platform)}/${encodeURIComponent(username!)}/segments/operator`,
    );
    const segs = json.data?.segments ?? [];
    return segs.map((seg: any) => {
      const s = seg.stats ?? {};
      const v = (k: string) => s[k]?.value ?? 0;
      return {
        name: seg.metadata?.name ?? "Unknown",
        side: (seg.metadata?.role ?? "ATTACKER").toUpperCase().includes("DEF") ? "DEFENDER" : "ATTACKER",
        role: seg.metadata?.category ?? "—",
        pickRate: v("pickRate"),
        winRate: v("wlPercentage"),
        banRate: 0,
        kills: v("kills"),
        deaths: v("deaths"),
        kd: v("kd"),
      } satisfies OperatorStats;
    });
  }

  async getRankHistory(_playerId: string): Promise<RankHistory[]> {
    // Tracker.gg does not expose a stable historical-MMR endpoint on the
    // standard tier. Signal this clearly so callers can fall back gracefully.
    throw new UnsupportedOperationError(this.key, "rank history");
  }
}
