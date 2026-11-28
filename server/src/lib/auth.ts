import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "./env.js";
import { prisma } from "./prisma.js";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: (request) => {
    const origins = [
      env.CLIENT_URL,
      env.BETTER_AUTH_URL,
      "http://localhost:*",
      "http://127.0.0.1:*",
      "http://[::1]:*",
    ];
    const reqOrigin = request?.headers.get("origin");
    const reqHost = request?.headers.get("host");
    if (reqOrigin) {
      try {
        const parsed = new URL(reqOrigin);
        if (env.NODE_ENV !== "production" || (reqHost && parsed.host === reqHost)) {
          origins.push(reqOrigin);
        }
      } catch {
        // ignore malformed origin
      }
    }
    return origins;
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "agent",
      },
      department: {
        type: "string",
        required: false,
      },
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
