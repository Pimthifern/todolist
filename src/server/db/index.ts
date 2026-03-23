import "server-only";

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as schema from "./schema";

let _db: PostgresJsDatabase<typeof schema> | null = null;
let _client: postgres.Sql | null = null;

export function getDb() {
  if (_db) return _db;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  _client = postgres(url, {
    max: 10,
    idle_timeout: 20,
  });

  _db = drizzle(_client, { schema });
  return _db;
}

export async function closeDb() {
  await _client?.end({ timeout: 5 });
  _client = null;
  _db = null;
}

