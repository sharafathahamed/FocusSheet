import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

declare global {
  var __focussheet_pg_client: ReturnType<typeof postgres> | undefined;
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Add it to your .env.local (local dev) or your Vercel project's Environment Variables (production)."
  );
}

if (!/^postgres(ql)?:\/\//.test(connectionString)) {
  throw new Error(
    `DATABASE_URL is set but doesn't look like a valid Postgres connection string (it should start with "postgresql://"). ` +
      `Got: "${connectionString.slice(0, 20)}${connectionString.length > 20 ? "…" : ""}". ` +
      `Double-check you copied the full connection string from Neon/Supabase into .env.local, including the username, password, host, and database name.`
  );
}

// Reuse the connection across hot reloads in dev and across serverless
// invocations where possible, instead of opening a new one every time.
const client =
  global.__focussheet_pg_client ??
  postgres(connectionString, { max: 1, ssl: "require" });

if (process.env.NODE_ENV !== "production") {
  global.__focussheet_pg_client = client;
}

export const db = drizzle(client, { schema });
