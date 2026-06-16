-- SiegeStats initial schema migration

-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('PC', 'PSN', 'XBOX');
CREATE TYPE "OperatorSide" AS ENUM ('ATTACKER', 'DEFENDER');
CREATE TYPE "ProviderStatus" AS ENUM ('ACTIVE', 'DEGRADED', 'DOWN', 'DISABLED');
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateTable: users
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateTable: players
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "avatarUrl" TEXT,
    "level" INTEGER,
    "currentRank" TEXT,
    "currentMmr" INTEGER,
    "kd" DOUBLE PRECISION,
    "winRate" DOUBLE PRECISION,
    "matchesPlayed" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastFetched" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "players_provider_providerId_key" ON "players"("provider", "providerId");
CREATE UNIQUE INDEX "players_platform_username_key" ON "players"("platform", "username");
CREATE INDEX "players_kd_idx" ON "players"("kd");
CREATE INDEX "players_winRate_idx" ON "players"("winRate");
CREATE INDEX "players_matchesPlayed_idx" ON "players"("matchesPlayed");
CREATE INDEX "players_currentMmr_idx" ON "players"("currentMmr");

-- CreateTable: favorite_players
CREATE TABLE "favorite_players" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    CONSTRAINT "favorite_players_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "favorite_players_userId_playerId_key" ON "favorite_players"("userId", "playerId");

-- CreateTable: player_stats
CREATE TABLE "player_stats" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "season" TEXT,
    "rank" TEXT,
    "mmr" INTEGER,
    "rp" INTEGER,
    "kills" INTEGER NOT NULL DEFAULT 0,
    "deaths" INTEGER NOT NULL DEFAULT 0,
    "assists" INTEGER NOT NULL DEFAULT 0,
    "kd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "winRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "headshotPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "matchesPlayed" INTEGER NOT NULL DEFAULT 0,
    "hoursPlayed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "player_stats_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "player_stats_playerId_season_key" ON "player_stats"("playerId", "season");

-- CreateTable: operator_stats
CREATE TABLE "operator_stats" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "side" "OperatorSide" NOT NULL,
    "role" TEXT,
    "pickRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "winRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "banRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "kills" INTEGER NOT NULL DEFAULT 0,
    "deaths" INTEGER NOT NULL DEFAULT 0,
    "kd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "operator_stats_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "operator_stats_playerId_name_key" ON "operator_stats"("playerId", "name");
CREATE INDEX "operator_stats_playerId_idx" ON "operator_stats"("playerId");

-- CreateTable: rank_history
CREATE TABLE "rank_history" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "season" TEXT NOT NULL,
    "rank" TEXT NOT NULL,
    "mmr" INTEGER NOT NULL,
    "rp" INTEGER,
    "kd" DOUBLE PRECISION,
    "winRate" DOUBLE PRECISION,
    "recordedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "rank_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "rank_history_playerId_recordedAt_idx" ON "rank_history"("playerId", "recordedAt");

-- CreateTable: cached_responses
CREATE TABLE "cached_responses" (
    "id" TEXT NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cached_responses_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "cached_responses_cacheKey_key" ON "cached_responses"("cacheKey");
CREATE INDEX "cached_responses_provider_endpoint_idx" ON "cached_responses"("provider", "endpoint");
CREATE INDEX "cached_responses_expiresAt_idx" ON "cached_responses"("expiresAt");

-- CreateTable: api_providers
CREATE TABLE "api_providers" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "baseUrl" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 100,
    "status" "ProviderStatus" NOT NULL DEFAULT 'ACTIVE',
    "lastCheckedAt" TIMESTAMP(3),
    "lastLatencyMs" INTEGER,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "api_providers_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "api_providers_key_key" ON "api_providers"("key");

-- CreateTable: request_logs
CREATE TABLE "request_logs" (
    "id" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "durationMs" INTEGER NOT NULL,
    "ip" TEXT,
    "provider" TEXT,
    "cacheHit" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "request_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "request_logs_createdAt_idx" ON "request_logs"("createdAt");
CREATE INDEX "request_logs_path_idx" ON "request_logs"("path");

-- Foreign keys
ALTER TABLE "favorite_players" ADD CONSTRAINT "favorite_players_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorite_players" ADD CONSTRAINT "favorite_players_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "player_stats" ADD CONSTRAINT "player_stats_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "operator_stats" ADD CONSTRAINT "operator_stats_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rank_history" ADD CONSTRAINT "rank_history_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
