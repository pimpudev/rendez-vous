import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";

async function main() {
  loadEnvConfig(process.cwd());

  if (!process.env.DATABASE_URL) {
    throw new Error("Set DATABASE_URL in .env.local before running the database migration.");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const schema = await readFile(resolve(process.cwd(), "db/schema.sql"), "utf8");
    await pool.query(schema);
    console.log("PostgreSQL schema applied successfully.");
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});