import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { PrismaClient } from "@/generated/prisma/client";
import { decrypt, encrypt } from "./crypto";

/**
 * Prisma on Neon. The Neon driver adapter talks to Neon's serverless Postgres API over
 * HTTP/WebSockets, so it works in serverless and edge-style deployments without a TCP pool.
 *
 * OAuth tokens on Account are encrypted on every write and decrypted on every read, so Auth.js
 * (which writes through this client) never stores them in plain text.
 */
// Neon talks over WebSockets. Node 22+ has a global WebSocket; older Node (and some hosts) don't,
// and every query then fails. Fall back to the `ws` package there.
if (typeof globalThis.WebSocket === "undefined") neonConfig.webSocketConstructor = ws;

const TOKEN_FIELDS = ["access_token", "refresh_token", "id_token"] as const;

type Row = Record<string, unknown>;

function mapTokens(row: unknown, fn: (v: string) => string): void {
  if (!row || typeof row !== "object") return;
  const r = row as Row;
  for (const f of TOKEN_FIELDS) {
    const v = r[f];
    if (typeof v === "string") r[f] = fn(v);
    else if (v && typeof v === "object" && typeof (v as Row).set === "string") (v as Row).set = fn((v as Row).set as string);
  }
}

function encryptArgs(args: Row): void {
  for (const k of ["data", "create", "update"]) {
    const d = args[k];
    if (Array.isArray(d)) d.forEach((x) => mapTokens(x, encrypt));
    else mapTokens(d, encrypt);
  }
}

function decryptResult(result: unknown): void {
  if (Array.isArray(result)) result.forEach((r) => mapTokens(r, decrypt));
  else mapTokens(result, decrypt);
}

/** Adds transparent encryption of OAuth tokens to a Prisma client. */
export function withTokenEncryption(base: PrismaClient) {
  return base.$extends({
    name: "encrypt-oauth-tokens",
    query: {
      account: {
        async $allOperations({ args, query }) {
          if (args && typeof args === "object") encryptArgs(args as Row);
          const result = await query(args);
          decryptResult(result);
          return result;
        },
      },
    },
  });
}

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Add your Neon connection string to .env.local.");
  return withTokenEncryption(new PrismaClient({ adapter: new PrismaNeon({ connectionString }) }));
}

export type Db = ReturnType<typeof createClient>;

const globalForDb = globalThis as unknown as { __db?: Db };

/** Lazily created so `next build` works without a database. */
export function db(): Db {
  if (!globalForDb.__db) globalForDb.__db = createClient();
  return globalForDb.__db;
}
