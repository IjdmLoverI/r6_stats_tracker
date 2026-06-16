import pino from "pino";

// Structured JSON logging in production; pretty-ish in dev.
// Avoids transport workers so it stays Edge/serverless friendly.
export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "debug"),
  base: { app: "siegestats" },
  redact: {
    paths: ["req.headers.authorization", "*.password", "*.apiKey", "*.token"],
    censor: "[redacted]",
  },
});

export type LogContext = Record<string, unknown>;
