import { NextResponse } from "next/server";
import { cache, cacheKind } from "@/lib/cache/redis";
import { isDbEnabled, prisma } from "@/lib/db/prisma";
import { isAuthorizedRequest } from "@/lib/admin-auth";
import { getActiveProvider, getProviderChain, healthCheckAll } from "@/lib/providers/registry";

export const dynamic = "force-dynamic";

/** Admin-only operational snapshot: providers, cache, DB, error rates. */
export async function GET(req: Request) {
  if (!isAuthorizedRequest(req)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const [providers] = await Promise.all([healthCheckAll()]);

  // Cache statistics (best-effort).
  let cacheKeys = 0;
  try {
    cacheKeys = (await cache.keys("siege:*")).length;
  } catch {
    /* ignore */
  }

  // Error-rate snapshot from request logs (if DB enabled).
  let errorRate = null as null | { total: number; errors: number; rate: number };
  let recentLogs: unknown[] = [];
  if (isDbEnabled() && prisma) {
    try {
      const since = new Date(Date.now() - 60 * 60 * 1000);
      const [total, errors, logs] = await Promise.all([
        prisma.requestLog.count({ where: { createdAt: { gte: since } } }),
        prisma.requestLog.count({ where: { createdAt: { gte: since }, statusCode: { gte: 500 } } }),
        prisma.requestLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
      ]);
      errorRate = { total, errors, rate: total ? Number(((errors / total) * 100).toFixed(2)) : 0 };
      recentLogs = logs;
    } catch {
      /* table may not be migrated yet */
    }
  }

  return NextResponse.json({
    ok: true,
    data: {
      activeProvider: getActiveProvider().key,
      providerChain: getProviderChain().map((p) => ({ key: p.key, name: p.displayName })),
      providers,
      cache: { backend: cacheKind(), keys: cacheKeys },
      database: { enabled: isDbEnabled() },
      errorRate,
      recentLogs,
      timestamp: new Date().toISOString(),
    },
  });
}
