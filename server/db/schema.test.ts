import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "../testUtils";
import type { Db } from "./client";
import {
  coAuthors,
  profile,
  researchObjectTypes,
  submissions,
  submissionStatuses,
} from "./schema";

const now = "2026-01-01T00:00:00.000Z";
const timestamps = { createdAt: now, updatedAt: now };

let db: Db;

beforeEach(() => {
  db = createTestDb();
});

function insertSubmission(values: Partial<typeof submissions.$inferInsert>) {
  return db
    .insert(submissions)
    .values({ ...timestamps, ...values })
    .returning()
    .get();
}

describe("migrations", () => {
  it("insert the reference rows and the profile", () => {
    expect(
      db
        .select({ code: submissionStatuses.code })
        .from(submissionStatuses)
        .orderBy(submissionStatuses.sortOrder)
        .all()
        .map((row) => row.code),
    ).toEqual([
      "UNSUBMITTED",
      "SUBMITTED",
      "UNDER_REVIEW",
      "REVISE",
      "PUBLISHED",
    ]);
    expect(
      db
        .select({ code: researchObjectTypes.code })
        .from(researchObjectTypes)
        .orderBy(researchObjectTypes.sortOrder)
        .all()
        .map((row) => row.code),
    ).toEqual(["SOFTWARE", "DATASET", "ARTICLE", "PREPRINT"]);
    expect(db.select().from(profile).all()).toEqual([
      { id: 1, name: "Max Bacon", role: "Author" },
    ]);
  });
});

describe("submissions", () => {
  it("default to unsubmitted, version 1", () => {
    expect(insertSubmission({})).toMatchObject({
      statusCode: "UNSUBMITTED",
      version: 1,
    });
  });

  it("reject an unknown status or type code", () => {
    expect(() => insertSubmission({ statusCode: "NOPE" })).toThrow(
      "FOREIGN KEY constraint failed",
    );
    expect(() => insertSubmission({ typeCode: "NOPE" })).toThrow(
      "FOREIGN KEY constraint failed",
    );
  });

  it("reject an empty or duplicate DOI suffix but allow several nulls", () => {
    insertSubmission({ doiSuffix: null });
    insertSubmission({ doiSuffix: null });
    insertSubmission({ doiSuffix: "abc" });

    expect(() => insertSubmission({ doiSuffix: "" })).toThrow(
      "CHECK constraint failed: submissions_doi_suffix_not_empty",
    );
    expect(() => insertSubmission({ doiSuffix: "abc" })).toThrow(
      "UNIQUE constraint failed: submissions.doi_suffix",
    );
  });

  it("prevent deleting a status or type that is in use", () => {
    insertSubmission({ typeCode: "ARTICLE" });

    expect(() =>
      db
        .delete(submissionStatuses)
        .where(eq(submissionStatuses.code, "UNSUBMITTED"))
        .run(),
    ).toThrow("FOREIGN KEY constraint failed");
    expect(() =>
      db
        .delete(researchObjectTypes)
        .where(eq(researchObjectTypes.code, "ARTICLE"))
        .run(),
    ).toThrow("FOREIGN KEY constraint failed");
  });
});

describe("co-authors", () => {
  it("reject an orphan", () => {
    expect(() =>
      db.insert(coAuthors).values({ submissionId: 999 }).run(),
    ).toThrow("FOREIGN KEY constraint failed");
  });

  it("reject a duplicate email on one submission only", () => {
    const first = insertSubmission({});
    const second = insertSubmission({});
    const email = "jane@example.com";
    db.insert(coAuthors)
      .values([
        { submissionId: first.id, email },
        { submissionId: second.id, email },
        { submissionId: first.id, email: null },
        { submissionId: first.id, email: null },
      ])
      .run();

    expect(() =>
      db.insert(coAuthors).values({ submissionId: first.id, email }).run(),
    ).toThrow("UNIQUE constraint failed");
  });

  it("are deleted with their submission", () => {
    const { id } = insertSubmission({});
    db.insert(coAuthors).values({ submissionId: id }).run();

    db.delete(submissions).where(eq(submissions.id, id)).run();

    expect(db.select().from(coAuthors).all()).toEqual([]);
  });
});

describe("profile", () => {
  it("rejects a second row", () => {
    expect(() =>
      db.insert(profile).values({ id: 2, name: "Other", role: "Author" }).run(),
    ).toThrow("CHECK constraint failed: profile_single_row");
  });
});
