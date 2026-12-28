import { afterEach, beforeEach, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { profile, submissionStatuses } from "./db/schema";
import { startTestApi, type TestApi } from "./testUtils";

let api: TestApi;

beforeEach(async () => {
  api = await startTestApi();
});
afterEach(() => api.close());

it("lists the statuses by sort order, not insertion order", async () => {
  api.db
    .update(submissionStatuses)
    .set({ sortOrder: 0 })
    .where(eq(submissionStatuses.code, "PUBLISHED"))
    .run();

  const { status, body } = await api.request("GET", "/submission-statuses");

  expect(status).toBe(200);
  expect(body).toEqual([
    { code: "PUBLISHED", label: "Published" },
    { code: "UNSUBMITTED", label: "Unsubmitted" },
    { code: "SUBMITTED", label: "Submitted" },
    { code: "UNDER_REVIEW", label: "Under Review" },
    { code: "REVISE", label: "Revise" },
  ]);
});

it("lists the research object types", async () => {
  const { status, body } = await api.request("GET", "/research-object-types");

  expect(status).toBe(200);
  expect(body).toEqual([
    { code: "SOFTWARE", label: "Software" },
    { code: "DATASET", label: "Dataset" },
    { code: "ARTICLE", label: "Article" },
    { code: "PREPRINT", label: "Preprint" },
  ]);
});

it("returns the profile, or 404 without one", async () => {
  expect(await api.request("GET", "/me")).toEqual({
    status: 200,
    body: { name: "Max Bacon", role: "Author" },
  });

  api.db.delete(profile).run();

  expect(await api.request("GET", "/me")).toMatchObject({
    status: 404,
    body: { error: { code: "NOT_FOUND" } },
  });
});

it("returns the standard error for an unknown route", async () => {
  expect(await api.request("GET", "/nope")).toMatchObject({
    status: 404,
    body: { error: { code: "NOT_FOUND" } },
  });
});
