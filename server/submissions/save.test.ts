import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ApiErrorBody, SubmissionDetail } from "@shared/api";
import { DOI_TAKEN_MESSAGE } from "@shared/config";
import { submissions } from "../db/schema";
import { startTestApi, type TestApi } from "../testUtils";

const old = "2020-01-01T00:00:00.000Z";
const jane = {
  firstName: "Jane",
  lastName: "Smith",
  email: "jane@example.com",
  affiliation: null,
};
const complete = {
  action: "submit",
  typeCode: "ARTICLE",
  title: "A complete paper",
  doiSuffix: "complete.1",
  abstract: "An abstract that is long enough to submit.",
  coAuthors: [jane],
};

let api: TestApi;

beforeEach(async () => {
  api = await startTestApi();
});
afterEach(() => api.close());

async function create(body: object) {
  const response = await api.request<SubmissionDetail>(
    "POST",
    "/submissions",
    body,
  );
  expect(response.status).toBe(201);
  return response.body;
}

function setStatus(id: number, statusCode: string) {
  api.db
    .update(submissions)
    .set({ statusCode, createdAt: old, updatedAt: old })
    .where(eq(submissions.id, id))
    .run();
}

describe("creating", () => {
  it("saves an empty draft", async () => {
    expect(await create({ action: "draft" })).toMatchObject({
      id: 1,
      manuscriptNumber: "KT-1001",
      title: null,
      type: null,
      status: { code: "UNSUBMITTED", label: "Unsubmitted" },
      doiSuffix: null,
      doi: null,
      abstract: null,
      coAuthors: [],
    });
  });

  it("submits a complete paper and returns the same details afterwards", async () => {
    const created = await create(complete);

    expect(created).toMatchObject({
      type: { code: "ARTICLE", label: "Article" },
      status: { code: "SUBMITTED", label: "Submitted" },
      doi: "10.35884/complete.1",
      coAuthors: [jane],
    });
    expect(await api.request("GET", `/submissions/${created.id}`)).toEqual({
      status: 200,
      body: created,
    });
  });

  it("ignores a status, version or timestamp sent by the client", async () => {
    const created = await create({
      action: "draft",
      status: "PUBLISHED",
      statusCode: "PUBLISHED",
      version: 9,
      createdAt: old,
      updatedAt: old,
    });

    expect(created).toMatchObject({
      status: { code: "UNSUBMITTED" },
      version: 1,
    });
    expect(created.createdAt).not.toBe(old);
    expect(created.updatedAt).not.toBe(old);
  });
});

describe("updating", () => {
  it.each([
    ["UNSUBMITTED", "SUBMITTED"],
    ["REVISE", "SUBMITTED"],
    ["SUBMITTED", "SUBMITTED"],
    ["UNDER_REVIEW", "UNDER_REVIEW"],
    ["PUBLISHED", "PUBLISHED"],
  ])("submitting from %s gives %s", async (from, to) => {
    const { id } = await create(complete);
    setStatus(id, from);

    const { status, body } = await api.request<SubmissionDetail>(
      "PUT",
      `/submissions/${id}`,
      complete,
    );

    expect(status).toBe(200);
    expect(body.status.code).toBe(to);
    expect(body.createdAt).toBe(old);
    expect(body.updatedAt).not.toBe(old);
  });

  it("keeps a draft unsubmitted and replaces its co-authors", async () => {
    const { id } = await create({ action: "draft", coAuthors: [jane] });
    const sam = { ...jane, firstName: "Sam", email: "sam@example.com" };

    const { status, body } = await api.request("PUT", `/submissions/${id}`, {
      action: "draft",
      coAuthors: [sam],
    });

    expect(status).toBe(200);
    expect(body).toMatchObject({
      status: { code: "UNSUBMITTED" },
      coAuthors: [sam],
    });
  });

  it.each(["SUBMITTED", "UNDER_REVIEW", "REVISE", "PUBLISHED"])(
    "refuses to save a draft from %s",
    async (from) => {
      const { id } = await create(complete);
      setStatus(id, from);

      expect(
        await api.request("PUT", `/submissions/${id}`, { action: "draft" }),
      ).toMatchObject({
        status: 409,
        body: { error: { code: "INVALID_STATUS" } },
      });
    },
  );

  it("needs full validation after submitting", async () => {
    const { id } = await create(complete);
    setStatus(id, "PUBLISHED");

    expect(
      await api.request("PUT", `/submissions/${id}`, {
        ...complete,
        title: " ",
      }),
    ).toMatchObject({
      status: 400,
      body: { error: { fields: { title: expect.any(String) } } },
    });
  });

  it("changes nothing when the save fails", async () => {
    await create({ action: "draft", doiSuffix: "taken" });
    const before = await create(complete);

    const { status } = await api.request("PUT", `/submissions/${before.id}`, {
      ...complete,
      title: "New title",
      doiSuffix: "taken",
      coAuthors: [],
    });

    expect(status).toBe(409);
    expect(await api.request("GET", `/submissions/${before.id}`)).toEqual({
      status: 200,
      body: before,
    });
  });
});

describe("unsafe input", () => {
  const sqlText = "' OR '1'='1";
  const text = `<script>alert("hi")</script> ${sqlText}`;

  it("returns HTML and SQL exactly as typed", async () => {
    const fields = {
      title: text,
      abstract: text,
      coAuthors: [
        { ...jane, firstName: text, lastName: text, affiliation: text },
      ],
    };
    const { id } = await create({ action: "draft", ...fields });

    expect((await api.request("GET", `/submissions/${id}`)).body).toMatchObject(
      fields,
    );
  });

  it("finds nothing when searching for SQL that is always true", async () => {
    // Joined into the query, this search would become 1, so the data has a 1.
    await create({
      action: "draft",
      title: "Paper 1",
      coAuthors: [{ ...jane, email: "jane1@example.com" }],
    });
    const search = encodeURIComponent(sqlText);

    expect(
      (await api.request("GET", `/submissions?q=${search}`)).body,
    ).toMatchObject({ items: [], total: 0 });
    expect(
      (await api.request("GET", `/co-authors?search=${search}`)).body,
    ).toEqual([]);
  });
});

describe("DOI suffix", () => {
  it("is refused when another submission has it, whatever its case", async () => {
    await create(complete);
    const other = await create({ action: "draft" });
    const draft = { action: "draft", doiSuffix: " COMPLETE.1 " };
    const taken = {
      status: 409,
      body: {
        error: {
          code: "DOI_TAKEN",
          fields: { doiSuffix: DOI_TAKEN_MESSAGE },
        },
      },
    };

    expect(await api.request("POST", "/submissions", draft)).toMatchObject(
      taken,
    );
    expect(
      await api.request("PUT", `/submissions/${other.id}`, draft),
    ).toMatchObject(taken);
  });

  it("can be blank on several drafts", async () => {
    await create({ action: "draft", doiSuffix: "" });
    await create({ action: "draft", doiSuffix: "  " });
  });

  it("can be checked for availability", async () => {
    const { id } = await create(complete);
    const check = (query: string) =>
      api.request("GET", `/doi-availability?${query}`);

    expect((await check("suffix=free")).body).toEqual({ available: true });
    expect((await check("suffix=Complete.1")).body).toEqual({
      available: false,
    });
    expect((await check(`suffix=complete.1&excludeId=${id}`)).body).toEqual({
      available: true,
    });
  });

  it.each(["", "suffix=", "suffix=a%20b", "suffix=10.35884/abc"])(
    "availability check rejects ?%s",
    async (query) => {
      expect(
        await api.request("GET", `/doi-availability?${query}`),
      ).toMatchObject({
        status: 400,
        body: { error: { fields: { suffix: expect.any(String) } } },
      });
    },
  );
});

describe("errors", () => {
  it("reports every invalid field, using the co-author's original row", async () => {
    const { status, body } = await api.request<ApiErrorBody>(
      "POST",
      "/submissions",
      {
        action: "submit",
        title: "x".repeat(301),
        coAuthors: [{ firstName: " " }, { firstName: "Jane", email: "jane@" }],
      },
    );

    expect(status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(body.error.fields ?? {}).sort()).toEqual([
      "abstract",
      "coAuthors.1.email",
      "coAuthors.1.lastName",
      "doiSuffix",
      "title",
      "typeCode",
    ]);
  });

  it("reports an unknown type on its field", async () => {
    expect(
      await api.request("POST", "/submissions", {
        action: "draft",
        typeCode: "NOPE",
      }),
    ).toMatchObject({
      status: 400,
      body: { error: { fields: { typeCode: expect.any(String) } } },
    });
  });

  it("rejects a missing or unknown action", async () => {
    for (const body of [undefined, {}, { action: "publish" }]) {
      expect(await api.request("POST", "/submissions", body)).toMatchObject({
        status: 400,
        body: { error: { code: "VALIDATION_ERROR" } },
      });
    }
  });

  it("rejects malformed JSON", async () => {
    expect(await api.request("POST", "/submissions", "{oops")).toMatchObject({
      status: 400,
      body: { error: { code: "INVALID_JSON" } },
    });
  });

  it.each(["999", "abc", "0", "1.5"])(
    "returns 404 for submission %s",
    async (id) => {
      const notFound = {
        status: 404,
        body: { error: { code: "NOT_FOUND" } },
      };
      expect(await api.request("GET", `/submissions/${id}`)).toMatchObject(
        notFound,
      );
      expect(
        await api.request("PUT", `/submissions/${id}`, complete),
      ).toMatchObject(notFound);
    },
  );
});
