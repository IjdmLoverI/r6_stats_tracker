import { NextResponse } from "next/server";
import { cache } from "@/lib/cache/redis";
import { isDbEnabled, prisma } from "@/lib/db/prisma";
import { getActiveProviderSafe } from "@/lib/providers/registry";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for load balancers, Docker, and uptime monitors. */
export async function GET() {
  const checks: Record<string, { status: "up" | "down" | "disabled"; detail?: string }> = {};

  // Cache
  try {
    checks.cache = { status: (await cache.isHealthy()) ? "up" : "down", detail: cache.kind };
  } catch {
    checks.cache = { status: "down" };
  }

  // Database
  if (isDbEnabled() && prisma) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.database = { status: "up" };
    } catch (err) {
      checks.database = { status: "down", detail: err instanceof Error ? err.message : "error" };
    }
  } else {
    checks.database = { status: "disabled", detail: "DATABASE_URL not set" };
  }

  // Active provider
  const active = getActiveProviderSafe();
  checks.provider = active
    ? { status: "up", detail: active.key }
    : { status: "down", detail: "no provider configured" };

  const healthy = Object.values(checks).every((c) => c.status !== "down");
  return NextResponse.json(
    { status: healthy ? "healthy" : "degraded", timestamp: new Date().toISOString(), checks },
    { status: healthy ? 200 : 503 },
  );
}
