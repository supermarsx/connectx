import dotenv from "dotenv";

dotenv.config();

const isLocal = process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
const configuredBotSecret = process.env.BOT_SERVICE_SECRET;
const botSecret = configuredBotSecret && configuredBotSecret !== "bot-service-dev-secret"
  ? configuredBotSecret
  : isLocal ? "bot-service-dev-secret" : undefined;

export const config = {
  PORT: parseInt(process.env.PORT || "3001", 10),
  HOST: process.env.HOST,
  DB_PROVIDER: (process.env.DB_PROVIDER || "postgres") as "postgres" | "sqlite",
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/connectx",
  SQLITE_PATH: process.env.SQLITE_PATH || "connectx.db",
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  JWT_SECRET: (() => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret === "change-me-to-a-random-secret-in-production") {
      if (process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test") {
        console.error("FATAL: JWT_SECRET must be set outside of development");
        process.exit(1);
      }
      console.warn("[config] WARNING: Using default JWT secret. Set JWT_SECRET env var for production.");
      return "dev-secret-do-not-use-in-production";
    }
    return secret;
  })(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:5173",
  BOT_SERVICE_SECRET: botSecret,
  BOT_SERVICE_ENABLED: process.env.BOT_SERVICE_ENABLED !== "false" && Boolean(botSecret),
  BOT_FALLBACK_ENABLED: process.env.BOT_FALLBACK_ENABLED !== "false",
} as const;
