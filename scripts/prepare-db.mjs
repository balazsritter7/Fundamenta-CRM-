import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceSchema = resolve(root, "prisma/schema.prisma");
const generatedSchema = resolve(root, "prisma/schema.runtime.prisma");

function run(command, args, extraEnv = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const rawUrl = process.env.DATABASE_URL?.trim() ?? "";
const postgres = rawUrl.startsWith("postgres://") || rawUrl.startsWith("postgresql://");
const databaseUrl = postgres ? rawUrl : rawUrl || "file:./dev.db";

if (!postgres) {
  mkdirSync(resolve(root, "prisma"), { recursive: true });
}

let schema = readFileSync(sourceSchema, "utf8");
if (postgres) {
  schema = schema.replace('provider = "sqlite"', 'provider = "postgresql"');
}

mkdirSync(dirname(generatedSchema), { recursive: true });
writeFileSync(generatedSchema, schema);

const env = { DATABASE_URL: databaseUrl };
run("npx", ["prisma", "generate", "--schema", generatedSchema], env);
run("npx", ["prisma", "db", "push", "--schema", generatedSchema, "--skip-generate", "--accept-data-loss"], env);

const seedMarker = postgres ? "postgres" : "sqlite";
const shouldSeed = process.env.FUNDAMENTA_SKIP_SEED !== "1";
if (shouldSeed) {
  run("npx", ["tsx", "prisma/seed.ts"], { ...env, FUNDAMENTA_DB: seedMarker });
}

if (!existsSync(generatedSchema)) {
  console.error("prepare-db: schema missing");
  process.exit(1);
}

console.log(`prepare-db: ready (${postgres ? "postgresql" : "sqlite"})`);
