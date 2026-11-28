import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toNodeHandler } from "better-auth/node";
import * as Sentry from "@sentry/node";
import cors from "cors";
import express from "express";
import { auth } from "./lib/auth.js";
import { env } from "./lib/env.js";
import { startQueue, stopQueue } from "./lib/queue.js";
import { analyticsRouter } from "./routes/analytics.js";
import { publicComplaintsRouter } from "./routes/public-complaints.js";
import { ticketsRouter } from "./routes/tickets.js";
import { usersRouter } from "./routes/users.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: 1.0,
  });
}

const app = express();

app.use(
  cors({
    origin:
      env.NODE_ENV !== "production"
        ? true
        : [env.CLIENT_URL, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/],
    credentials: true,
  }),
);

// Better Auth handler MUST be mounted before express.json()
app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "SocietyCare", society: env.SOCIETY_NAME });
});

// Application Routes
app.use("/api/public/complaints", publicComplaintsRouter);
app.use("/api/tickets", ticketsRouter);
app.use("/api/users", usersRouter);
app.use("/api/analytics", analyticsRouter);

// Serve built React frontend in production
const clientDistPath = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

// Sentry test endpoint
app.get("/api/debug-sentry", () => {
  throw new Error("SocietyCare Sentry Backend Verification Error");
});

// Setup Sentry Express error monitoring
if (env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}

// Error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error("[Server Error]", err);
    if (env.SENTRY_DSN) {
      Sentry.captureException(err);
    }
    res.status(500).json({ error: err.message || "Internal server error" });
  },
);

async function bootstrap() {
  try {
    await startQueue();
  } catch (err) {
    console.warn(
      "[Startup] PgBoss could not connect to PostgreSQL yet. Check DATABASE_URL:",
      (err as Error).message,
    );
  }

  const server = app.listen(env.PORT, () => {
    console.log(`SocietyCare Server running on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    await stopQueue();
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap();
