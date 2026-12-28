import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { createDb } from "./db/client";

export function createTestDb() {
  const db = createDb(":memory:");
  migrate(db, { migrationsFolder: "drizzle" });
  return db;
}
