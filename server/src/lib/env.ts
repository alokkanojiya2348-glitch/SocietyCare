import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env if present (works both in dev and built dist)
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const env = {
  PORT: Number(process.env.PORT || 3001),
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5433/societycare?schema=public",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ||
    "societycare-dev-secret-key-change-in-production-32chars",
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-3-flash-preview",
  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY || "",
  SENDGRID_FROM_EMAIL: process.env.SENDGRID_FROM_EMAIL || "",
  GMAIL_USER: process.env.GMAIL_USER || "",
  GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD || "",
  ADMIN_ALERT_EMAIL: process.env.ADMIN_ALERT_EMAIL || "",
  SOCIETY_NAME: process.env.SOCIETY_NAME || "Greenwood Residency CHS",
  SENTRY_DSN:
    process.env.SENTRY_DSN ||
    "https://d7b9edeca333e911ad0d477b8c05e212@o4512490926833664.ingest.de.sentry.io/4512503441653840",
};
