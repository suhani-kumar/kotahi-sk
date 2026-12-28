import type { AddressInfo } from "node:net";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { createApp } from "./app";
import { createDb } from "./db/client";

export function createTestDb() {
  const db = createDb(":memory:");
  migrate(db, { migrationsFolder: "drizzle" });
  return db;
}

/** Starts the API on a random port with its own empty database. */
export async function startTestApi() {
  const db = createTestDb();
  const server = createApp(db).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    db,
    async request<T = unknown>(method: string, path: string, body?: unknown) {
      const response = await fetch(`http://localhost:${port}/api${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        // A string is sent as is, so tests can send malformed JSON.
        body: typeof body === "string" ? body : JSON.stringify(body),
      });
      return { status: response.status, body: (await response.json()) as T };
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export type TestApi = Awaited<ReturnType<typeof startTestApi>>;
