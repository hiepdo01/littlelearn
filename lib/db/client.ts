import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

type GlobalDb = typeof globalThis & {
  __littlelearnPool?: Pool;
  __littlelearnDb?: Database;
};

const globalForDb = globalThis as GlobalDb;

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Missing DATABASE_URL environment variable");
  }
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
  });
}

export function getDb(): Database {
  if (!globalForDb.__littlelearnPool) {
    globalForDb.__littlelearnPool = createPool();
  }
  if (!globalForDb.__littlelearnDb) {
    globalForDb.__littlelearnDb = drizzle(globalForDb.__littlelearnPool, {
      schema,
    });
  }
  return globalForDb.__littlelearnDb;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__littlelearnPool) {
    await globalForDb.__littlelearnPool.end();
    globalForDb.__littlelearnPool = undefined;
    globalForDb.__littlelearnDb = undefined;
  }
}
