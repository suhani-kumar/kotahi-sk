import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

export function createDb(path: string) {
  const client = new Database(path);
  // SQLite's own default is off, which would silently ignore every foreign key.
  client.pragma("foreign_keys = ON");
  // SQLite's lower() only handles A-Z, so É would never match é.
  client.function("lower_unicode", { deterministic: true }, (value) =>
    typeof value === "string" ? value.toLowerCase() : value,
  );
  return drizzle({ client });
}

export type Db = ReturnType<typeof createDb>;
