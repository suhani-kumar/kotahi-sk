import { describe, expect, it } from "vitest";
import { draftSubmissionSchema, submitSubmissionSchema } from "./submission";

const valid = {
  typeCode: "SOFTWARE",
  title: "A title",
  doiSuffix: "kt.2026.001",
  abstract: "This abstract is long enough to pass.",
  coAuthors: [],
};

const jane = {
  firstName: "Jane",
  lastName: "Smith",
  email: "jane@example.com",
  affiliation: "UIUC",
};

// Valid-length DNS labels and a 64-character local part.
const email254 = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`;
const email255 = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(58)}.com`;

describe("submitSubmissionSchema", () => {
  it("accepts a paper with no co-authors", () => {
    expect(submitSubmissionSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a title that is only spaces", () => {
    const result = submitSubmissionSchema.safeParse({ ...valid, title: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects a pasted full DOI link", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      doiSuffix: "https://doi.org/10.35884/abc",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an abstract with 19 characters", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      abstract: "a".repeat(19),
    });
    expect(result.success).toBe(false);
  });

  it("accepts an abstract with 20 characters", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      abstract: "a".repeat(20),
    });
    expect(result.success).toBe(true);
  });

  it("accepts an abstract with 2000 characters", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      abstract: "a".repeat(2000),
    });
    expect(result.success).toBe(true);
  });

  it("rejects an abstract with 2001 characters", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      abstract: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
  });

  it("normalizes DOI suffixes to lowercase", () => {
    const result = submitSubmissionSchema.parse({
      ...valid,
      doiSuffix: "KT.2026.001",
    });
    expect(result.doiSuffix).toBe("kt.2026.001");
  });

  it("rejects a DOI suffix containing a space", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      doiSuffix: "kt 2026.001",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a co-author email with 254 characters", () => {
    expect(email254.length).toBe(254);
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      coAuthors: [{ ...jane, email: email254 }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a co-author email with 255 characters", () => {
    expect(email255.length).toBe(255);
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      coAuthors: [{ ...jane, email: email255 }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects duplicate co-author emails regardless of case", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      coAuthors: [jane, { ...jane, email: "JANE@EXAMPLE.COM" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a co-author without a last name", () => {
    const result = submitSubmissionSchema.safeParse({
      ...valid,
      coAuthors: [{ ...jane, lastName: "" }],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["coAuthors", 0, "lastName"]);
  });

  it("drops a completely blank co-author row", () => {
    const blank = { firstName: "", lastName: "", email: "", affiliation: "" };
    const result = submitSubmissionSchema.parse({
      ...valid,
      coAuthors: [blank, jane],
    });
    expect(result.coAuthors).toHaveLength(1);
  });

  // in draftSubmissionSchema
  it("accepts a half-filled co-author", () => {
    const result = draftSubmissionSchema.safeParse({
      coAuthors: [{ firstName: "Jane" }],
    });
    expect(result.success).toBe(true);
  });
});

describe("draftSubmissionSchema", () => {
  it("accepts an empty draft", () => {
    expect(draftSubmissionSchema.safeParse({}).success).toBe(true);
  });

  it("rejects a draft with an invalid co-author email", () => {
    const result = draftSubmissionSchema.safeParse({
      coAuthors: [{ ...jane, email: "jane@" }],
    });
    expect(result.success).toBe(false);
  });
});

describe.each([
  ["draft", draftSubmissionSchema],
  ["submit", submitSubmissionSchema],
])("co-author names on %s", (_action, schema) => {
  const check = (names: { firstName?: string; lastName?: string }) =>
    schema.safeParse({ ...valid, coAuthors: [{ ...jane, ...names }] });

  it.each(["O'Brien", "Smith-Jones", "José", "李", "Mary Ann", "J."])(
    "accepts %s",
    (name) => {
      expect(check({ firstName: name, lastName: name }).success).toBe(true);
    },
  );

  it.each(["Jane<", "123", "{name}"])("rejects %s", (name) => {
    const issues = check({ firstName: name, lastName: name }).error?.issues;
    expect(issues?.map(({ path, message }) => [path.at(-1), message])).toEqual([
      ["firstName", "Enter a name using letters"],
      ["lastName", "Enter a name using letters"],
    ]);
  });
});

it("still accepts blank co-author names in a draft", () => {
  const result = draftSubmissionSchema.safeParse({
    coAuthors: [{ ...jane, firstName: "", lastName: " " }],
  });
  expect(result.success).toBe(true);
});
