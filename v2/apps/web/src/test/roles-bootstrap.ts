import { Client, type Pool } from "pg";

// Stable two-part key shared with packages/db/src/test-support/roles-bootstrap.ts.
const LOCK_NAMESPACE = 0x47524144;
const LOCK_KEY = 0x49584f4c;
const MAX_RETRIES = 3;

function isConcurrentTupleUpdate(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const pgError = error as { code?: unknown; message?: unknown };
  return pgError.code === "XX000" && pgError.message === "tuple concurrently updated";
}

/**
 * Serialize roles.sql across test processes. Advisory locks are database-scoped, so the
 * lock session is always connected to the shared maintenance database, never the isolated DB.
 * Only PostgreSQL's exact catalog tuple race is retried (at most three retries).
 */
export async function bootstrapTestRoles(
  rootConnectionString: string | URL,
  database: Client | Pool,
  sql: string,
): Promise<void> {
  const lockUrl = new URL(rootConnectionString.toString());
  lockUrl.pathname = "/postgres";
  const lockClient = new Client(lockUrl.toString());
  await lockClient.connect();
  let locked = false;

  try {
    await lockClient.query("SELECT pg_advisory_lock($1::int4, $2::int4)", [LOCK_NAMESPACE, LOCK_KEY]);
    locked = true;

    let retries = 0;
    while (true) {
      try {
        await database.query(sql);
        return;
      } catch (error) {
        if (!isConcurrentTupleUpdate(error) || retries >= MAX_RETRIES) throw error;
        retries += 1;
      }
    }
  } finally {
    try {
      if (locked) {
        await lockClient.query("SELECT pg_advisory_unlock($1::int4, $2::int4)", [LOCK_NAMESPACE, LOCK_KEY]);
      }
    } finally {
      await lockClient.end();
    }
  }
}
