import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// This handles the error if the environment variable isn't set yet.
if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL is not set. Analytics DB will not connect.");
}

const sql = neon(
  process.env.DATABASE_URL || "postgres://dummy:dummy@localhost/dummy",
);
export const db = drizzle(sql, { schema });
