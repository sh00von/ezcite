import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL is not set. DB will not connect.");
}

// max:1 keeps connection count safe in serverless (each function instance gets one connection)
const client = postgres(
  process.env.DATABASE_URL || "postgres://dummy:dummy@localhost/dummy",
  { max: 1 }
);

export const db = drizzle(client, { schema });
