import { defineConfig } from "drizzle-kit";
import fs from "fs";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  // La tabella "sessions" (accessi) è gestita da connect-pg-simple, non da Drizzle
  tablesFilter: ["!sessions"],
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
