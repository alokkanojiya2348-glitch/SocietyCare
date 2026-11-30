import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const require = createRequire(import.meta.url);
const prismaEntry = require.resolve("prisma/build/index.js");

const schemaPath = path.resolve(__dirname, "../prisma/schema.prisma");
const rawArgs = process.argv.slice(2);
const hasSchema = rawArgs.some((a) => a.startsWith("--schema"));
const args = hasSchema ? rawArgs : [...rawArgs, `--schema=${schemaPath}`];

const result = spawnSync(process.execPath, [prismaEntry, ...args], {
  stdio: "inherit",
  env: process.env,
});

process.exit(result.status ?? 1);
