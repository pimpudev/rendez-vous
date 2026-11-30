import "server-only";
import { Pool } from "pg";

const globalForPostgres = globalThis as typeof globalThis & { postgresPool?: Pool };

export const db = globalForPostgres.postgresPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

if (process.env.NODE_ENV !== "production") {
  globalForPostgres.postgresPool = db;
}

export function assertDatabaseConfigured() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be configured before using the database.");
  }
}