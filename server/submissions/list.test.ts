import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SubmissionListResponse } from "@shared/api";
import { submissions } from "../db/schema";
import { startTestApi, type TestApi } from "../testUtils";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

let api: TestApi;

beforeEach(async () => {
  api = await startTestApi();
});
afterEach(() => api.close());

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

function add(values: Partial<typeof submissions.$inferInsert> = {}) {
  api.db
    .insert(submissions)
    .values({ createdAt: ago(0), updatedAt: ago(0), ...values })
    .run();
}

async function list(query = "") {
  const { status, body } = await api.request<SubmissionListResponse>(
    "GET",
    `/submissions${query}`,
  );
  expect(status).toBe(200);
  return body;
}

const titles = (body: SubmissionListResponse) =>
  body.items.map((item) => item.title);
const ids = (body: SubmissionListResponse) => body.items.map((item) => item.id);

describe("pagination", () => {
  it("returns 6 per page, newest created first, with no repeats when dates tie", async () => {
    const createdAt = ago(DAY_MS);
    for (let i = 0; i < 7; i++) add({ createdAt });
    add({ createdAt: ago(2 * DAY_MS) });

    const first = await list();

    expect(first).toMatchObject({
      total: 8,
      page: 1,
      pageSize: 6,
      pageCount: 2,
    });
    expect(ids(first)).toEqual([7, 6, 5, 4, 3, 2]);
    expect(ids(await list("?page=2"))).toEqual([1, 8]);
  });

  it.each([
    ["99", 2],
    ["0", 1],
    ["-1", 1],
    ["1.5", 1],
    ["abc", 1],
    ["", 1],
  ])("corrects page=%s to %i", async (page, expected) => {
    for (let i = 0; i < 7; i++) add();

    expect((await list(`?page=${page}`)).page).toBe(expected);
  });

  it("returns page 1 and a total of 0 when nothing matches", async () => {
    expect(await list("?q=nothing&page=3")).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageSize: 6,
      pageCount: 1,
      filters: { q: "nothing" },
    });
  });
});

describe("items", () => {
  it("include labels, the manuscript number and the full DOI", async () => {
    add({ typeCode: "DATASET", doiSuffix: "abc", statusCode: "UNDER_REVIEW" });
    add();

    const [draft, dataset] = (await list()).items;

    expect(draft).toMatchObject({ title: null, type: null, doi: null });
    expect(dataset).toMatchObject({
      manuscriptNumber: "KT-1001",
      type: { code: "DATASET", label: "Dataset" },
      status: { code: "UNDER_REVIEW", label: "Under Review" },
      doi: "10.35884/abc",
    });
  });
});

describe("title search", () => {
  it("ignores case, including accented letters, and surrounding spaces", async () => {
    add({ title: "Étude of Rivers" });
    add({ title: "Something else" });
    add({ title: null });

    expect(titles(await list("?q=étude"))).toEqual(["Étude of Rivers"]);
    expect(titles(await list("?q=%20RIVERS%20"))).toEqual(["Étude of Rivers"]);
  });

  it("treats % and _ as plain text", async () => {
    add({ title: "A 50% gain" });
    add({ title: "snake_case names" });
    add({ title: "Plain" });

    expect(titles(await list("?q=%25"))).toEqual(["A 50% gain"]);
    expect(titles(await list("?q=_"))).toEqual(["snake_case names"]);
  });
});

describe("filters", () => {
  it.each([
    ["week", 7],
    ["month", 30],
    ["3months", 90],
  ])("updated=%s covers the last %i days", async (updated, days) => {
    add({ title: "inside", updatedAt: ago(days * DAY_MS - MINUTE_MS) });
    add({ title: "outside", updatedAt: ago(days * DAY_MS + MINUTE_MS) });

    expect(titles(await list(`?updated=${updated}`))).toEqual(["inside"]);
  });

  it("combine with each other and with search", async () => {
    const match = { title: "Rivers", statusCode: "REVISE" };
    add(match);
    add({ ...match, title: "Lakes" });
    add({ ...match, statusCode: "PUBLISHED" });
    add({ ...match, updatedAt: ago(8 * DAY_MS) });

    const body = await list("?q=river&status=REVISE&updated=week");

    expect(ids(body)).toEqual([1]);
    expect(body.total).toBe(1);
    expect(body.filters).toEqual({
      q: "river",
      status: "REVISE",
      updated: "week",
    });
  });

  it("are ignored when unknown or blank", async () => {
    add();

    for (const query of [
      "?status=NOPE&updated=year&q=%20",
      "?status=&updated=&q=",
      "?status=REVISE&status=PUBLISHED",
    ]) {
      expect(await list(query)).toMatchObject({ total: 1, filters: {} });
      expect((await list(query)).filters).toEqual({});
    }
  });
});
