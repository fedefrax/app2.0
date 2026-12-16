import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

// Il database è opzionale: se DATABASE_URL non è impostata l'app parte comunque
// con l'archivio in memoria (vedi server/storage.ts), ma i dati non vengono salvati.
// Driver PostgreSQL standard: funziona con Neon, Supabase, Render, Railway o un Postgres locale.
export const hasDatabase = Boolean(process.env.DATABASE_URL);

export const pool = hasDatabase
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
  : null;

export const db = pool ? drizzle(pool, { schema }) : null;

export function getDb() {
  if (!db) {
    throw new Error(
      "DATABASE_URL must be set. Did you forget to provision a database?",
    );
  }
  return db;
}
