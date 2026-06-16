import { z } from "zod";

// All external input is validated through these schemas before touching
// providers or the database.

export const platformSchema = z.enum(["PC", "PSN", "XBOX"]);

export const usernameSchema = z
  .string()
  .trim()
  .min(2, "Username must be at least 2 characters")
  .max(30, "Username too long")
  // Ubisoft usernames: letters, numbers, dot, dash, underscore.
  .regex(/^[a-zA-Z0-9.\-_]+$/, "Username contains invalid characters");

export const playerSearchSchema = z.object({
  username: usernameSchema,
  platform: platformSchema.default("PC"),
});

export const leaderboardQuerySchema = z.object({
  metric: z.enum(["mmr", "kd", "matchesPlayed"]).default("mmr"),
  search: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const operatorQuerySchema = z.object({
  side: z.enum(["ATTACKER", "DEFENDER"]).optional(),
  search: z.string().trim().max(30).optional(),
  sort: z.enum(["winRate", "pickRate", "banRate", "kd", "name"]).default("winRate"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const compareQuerySchema = z.object({
  a: z.string().min(1),
  b: z.string().min(1),
});

export type PlayerSearchInput = z.infer<typeof playerSearchSchema>;
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;
export type OperatorQuery = z.infer<typeof operatorQuerySchema>;
