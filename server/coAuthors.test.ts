import { afterEach, beforeEach, expect, it } from "vitest";
import type { CoAuthorSuggestion } from "@shared/api";
import { coAuthors, submissions } from "./db/schema";
import { startTestApi, type TestApi } from "./testUtils";

type Person = Omit<typeof coAuthors.$inferInsert, "id" | "submissionId">;

const jane = {
  firstName: "Jane",
  lastName: "Smith",
  email: "jane@example.com",
  affiliation: "UIUC",
};
const zoe = {
  firstName: "Zoë",
  lastName: "Élan",
  email: "z_e@uni.edu",
  affiliation: null,
};

let api: TestApi;

beforeEach(async () => {
  api = await startTestApi();
});
afterEach(() => api.close());

function addPaper(updatedAt: string, people: Person[]) {
  const { id } = api.db
    .insert(submissions)
    .values({ createdAt: updatedAt, updatedAt })
    .returning()
    .get();
  api.db
    .insert(coAuthors)
    .values(people.map((person) => ({ ...person, submissionId: id })))
    .run();
}

async function search(text: string) {
  const { status, body } = await api.request<CoAuthorSuggestion[]>(
    "GET",
    `/co-authors?search=${encodeURIComponent(text)}`,
  );
  expect(status).toBe(200);
  return body;
}

it("matches first, last and full name or email, ignoring case", async () => {
  addPaper("2026-01-01", [jane, zoe]);

  for (const text of ["JAN", "smith", "jane smi", " example.com "]) {
    expect(await search(text)).toEqual([jane]);
  }
  expect(await search("élan")).toEqual([zoe]);
  expect(await search("nobody")).toEqual([]);
});

it("treats % and _ as plain text", async () => {
  addPaper("2026-01-01", [jane, zoe]);

  expect(await search("%%")).toEqual([]);
  expect(await search("z_")).toEqual([zoe]);
  expect(await search("j_ne")).toEqual([]);
});

it("returns each email once, with details from the most recently updated paper", async () => {
  const renamed = { ...jane, lastName: "Doe", affiliation: "MIT" };
  addPaper("2026-02-01", [renamed]);
  addPaper("2026-01-01", [jane]);

  expect(await search("jane")).toEqual([renamed]);
  expect(await search("smith")).toEqual([]);
});

it("skips people missing a name or email, even on a newer paper", async () => {
  addPaper("2026-01-01", [jane]);
  addPaper("2026-02-01", [
    { ...jane, lastName: null },
    { ...jane, email: null },
    { ...zoe, firstName: null },
  ]);

  expect(await search("jane")).toEqual([jane]);
  expect(await search("élan")).toEqual([]);
});

it("returns at most 8 people, most recently used first", async () => {
  for (let day = 1; day <= 9; day++) {
    addPaper(`2026-01-0${day}`, [{ ...jane, email: `jane${day}@example.com` }]);
  }

  expect((await search("jane")).map((person) => person.email)).toEqual(
    [9, 8, 7, 6, 5, 4, 3, 2].map((day) => `jane${day}@example.com`),
  );
});

it.each(["", "?search=", "?search=j", "?search=%20j%20"])(
  "rejects a search under 2 characters: %s",
  async (query) => {
    expect(await api.request("GET", `/co-authors${query}`)).toMatchObject({
      status: 400,
      body: { error: { fields: { search: "Enter at least 2 characters" } } },
    });
  },
);
