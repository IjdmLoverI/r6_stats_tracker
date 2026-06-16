import { BaseHttpProvider } from "./base";
import {
  type OperatorStats,
  type Platform,
  type Player,
  type PlayerStats,
  type RankHistory,
  ProviderUnavailableError,
  UnsupportedOperationError,
} from "./types";

/**
 * Ubisoft official API adapter (template / placeholder).
 *
 * Ubisoft's stats endpoints require an authenticated session (email/password ->
 * ticket) and are unofficial/unstable. This adapter is intentionally left as a
 * guarded stub: it advertises the interface and fails fast & gracefully until a
 * compliant auth flow is implemented. Because everything depends on the
 * StatsProvider interface, wiring real Ubisoft auth later requires no changes
 * outside this file + the registry.
 */
export class UbisoftProvider extends BaseHttpProvider {
  readonly key = "ubisoft";
  readonly displayName = "Ubisoft (Official)";
  protected readonly baseUrl = "https://public-ubiservices.ubi.com";

  isConfigured(): boolean {
    return Boolean(process.env.UBISOFT_EMAIL && process.env.UBISOFT_PASSWORD && process.env.UBISOFT_APP_ID);
  }

  // A real implementation would: POST credentials to /v3/profiles/sessions,
  // cache the ticket+expiry, and attach `Authorization: Ubi_v1 t=<ticket>`.
  private async ensureSession(): Promise<void> {
    throw new ProviderUnavailableError(this.key, "Ubisoft session auth not implemented in this template");
  }

  async getPlayer(_username: string, _platform: Platform): Promise<Player> {
    await this.ensureSession();
    throw new ProviderUnavailableError(this.key, "not implemented");
  }
  async getPlayerStats(_playerId: string): Promise<PlayerStats> {
    await this.ensureSession();
    throw new ProviderUnavailableError(this.key, "not implemented");
  }
  async getOperatorStats(_playerId: string): Promise<OperatorStats[]> {
    throw new UnsupportedOperationError(this.key, "operator stats");
  }
  async getRankHistory(_playerId: string): Promise<RankHistory[]> {
    throw new UnsupportedOperationError(this.key, "rank history");
  }
}
