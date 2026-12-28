import { describe, expect, it } from "vitest";
import type { SubmissionDetail } from "@shared/api";
import { isFieldName, toFormValues } from "./formValues";

const emptyDraft: SubmissionDetail = {
  id: 1,
  manuscriptNumber: "KT-1001",
  title: null,
  type: null,
  status: { code: "UNSUBMITTED", label: "Unsubmitted" },
  doiSuffix: null,
  doi: null,
  version: 1,
  createdAt: "2026-11-30T10:03:00.000Z",
  updatedAt: "2026-11-30T10:03:00.000Z",
  abstract: null,
  coAuthors: [
    { firstName: "Jane", lastName: null, email: null, affiliation: null },
  ],
};

describe("toFormValues", () => {
  it("turns missing values into empty text", () => {
    expect(toFormValues(emptyDraft)).toEqual({
      typeCode: "",
      title: "",
      doiSuffix: "",
      abstract: "",
      coAuthors: [
        { firstName: "Jane", lastName: "", email: "", affiliation: "" },
      ],
    });
  });

  it("starts a new paper empty, with no co-authors", () => {
    expect(toFormValues()).toEqual({
      typeCode: "",
      title: "",
      doiSuffix: "",
      abstract: "",
      coAuthors: [],
    });
  });
});

describe("isFieldName", () => {
  const values = toFormValues(emptyDraft);

  it.each(["title", "typeCode", "coAuthors.0.email"])("accepts %s", (path) => {
    expect(isFieldName(path, values)).toBe(true);
  });

  it.each([
    "action",
    "coAuthors",
    "coAuthors.1.email",
    "coAuthors.0.phone",
    "coAuthors.0.email.x",
  ])("rejects %s", (path) => {
    expect(isFieldName(path, values)).toBe(false);
  });
});
