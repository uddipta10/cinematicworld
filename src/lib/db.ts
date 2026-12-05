import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSQLite3 } from "@prisma/adapter-better-sqlite3";

/**
 * Prisma client using a driver adapter (no Rust query engine; this is the
 * default from Prisma 7 on). Local dev talks to SQLite through better-sqlite3.
 *
 * Moving to Postgres: set the datasource provider to "postgresql" in
 * prisma/schema.prisma, `npm i @prisma/adapter-pg`, and replace the adapter
 * below with `new PrismaPg({ connectionString: process.env.DATABASE_URL })`.
 */
function sqliteUrl() {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  // The Prisma CLI resolves "file:./x.db" relative to prisma/schema.prisma; do the same here.
  if (url.startsWith("file:./") || url.startsWith("file:../")) {
    return `file:${path.join(process.cwd(), "prisma", url.slice(5))}`;
  }
  return url;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ?? new PrismaClient({ adapter: new PrismaBetterSQLite3({ url: sqliteUrl() }) });

// One client per process; Next.js hot reload would otherwise open a new connection on every change.
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
