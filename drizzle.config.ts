import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

// drizzle-kit runs outside of Next.js, so it doesn't automatically read
// .env.local the way `next dev` does — load it explicitly here.
config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  strict: true,
  verbose: true,
});
