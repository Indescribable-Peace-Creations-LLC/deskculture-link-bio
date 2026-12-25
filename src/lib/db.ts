import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbReady?: Promise<void>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureReady();
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

async function ensureReady(): Promise<void> {
  cache.dbReady ??= prepare().catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}

async function prepare(): Promise<void> {
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    await applyMigrations({
      exec: async (statement) => {
        await cache.dbPool!.query(statement);
      },
      query: async <T,>(statement: string, params: unknown[] = []) =>
        (await cache.dbPool!.query(statement, params)).rows as T[],
    });
    return;
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  await cache.dbLocal;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  try {
    await applyMigrations({
      exec: async (statement) => {
        await db.exec(statement);
      },
      query: async <T,>(statement: string, params: unknown[] = []) =>
        (await db.query<T>(statement, params)).rows,
      transaction: async (fn) => {
        await db.transaction(async (tx) => {
          await fn({
            exec: async (statement) => {
              await tx.exec(statement);
            },
            query: async <T,>(statement: string, params: unknown[] = []) =>
              (await tx.query<T>(statement, params)).rows,
          });
        });
      },
    });
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

type Migrator = {
  exec: (statement: string) => Promise<void>;
  query: <T>(statement: string, params?: unknown[]) => Promise<T[]>;
  transaction?: (fn: (tx: Migrator) => Promise<void>) => Promise<void>;
};

async function applyMigrations(db: Migrator): Promise<void> {
  await db.exec("create table if not exists schema_migrations (name text primary key)");
  const done = new Set((await db.query<{ name: string }>("select name from schema_migrations")).map((r) => r.name));
  const files = (await readdir("migrations").catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files.filter((f) => !done.has(f))) {
    const migration = await readFile(`migrations/${file}`, "utf8");
    const run = async (tx: Migrator) => {
      await tx.exec(migration);
      await tx.query("insert into schema_migrations (name) values ($1)", [file]);
    };
    if (db.transaction) {
      await db.transaction(run);
    } else {
      await db.exec("begin");
      try {
        await run(db);
        await db.exec("commit");
      } catch (error) {
        await db.exec("rollback");
        throw error;
      }
    }
  }
}
