import { z } from "zod";
import { DOI_PREFIX } from "./config";

const ABSTRACT_MIN = 20;
export const ABSTRACT_MAX = 2000;

const text = (max: number) =>
  z.string().trim().max(max, `Use ${max} characters or fewer`);

const abstractMessage = (abstract: string) =>
  `Abstract must be between ${ABSTRACT_MIN} and ${ABSTRACT_MAX} characters (${abstract.length}/${ABSTRACT_MAX})`;

export const doiSuffixSchema = text(100)
  .toLowerCase()
  .regex(
    /^[a-z0-9._\-/();:]*$/,
    "Use only letters, numbers and . _ - / ( ) ; : with no spaces",
  )
  .refine(
    (suffix) => !suffix.includes(DOI_PREFIX),
    `Enter only the part after ${DOI_PREFIX}`,
  );

// Blank is allowed because drafts can be incomplete. Submitting checks for it.
const nameSchema = text(100).refine(
  (name) => name === "" || (/\p{L}/u.test(name) && !/[<>{}[\]]/.test(name)),
  "Enter a name using letters",
);

const coAuthorFields = z.object({
  firstName: nameSchema.nullish(),
  lastName: nameSchema.nullish(),
  email: text(254)
    .toLowerCase()
    .refine(
      (email) => email === "" || z.email().safeParse(email).success,
      "Enter a valid email address",
    )
    .nullish(),
  affiliation: text(200).nullish(),
});

const submissionFields = z.object({
  // Valid codes live in the database, so the server checks this one.
  typeCode: z.string().trim().nullish(),
  title: text(300).nullish(),
  doiSuffix: doiSuffixSchema.nullish(),
  abstract: z
    .string()
    .trim()
    .max(ABSTRACT_MAX, {
      error: ({ input }) => abstractMessage(String(input)),
    })
    .nullish(),
  coAuthors: z.array(coAuthorFields).default([]),
});

type CoAuthorFields = z.output<typeof coAuthorFields>;
type SubmissionFields = z.output<typeof submissionFields>;

const isBlankRow = (row: CoAuthorFields) =>
  !row.firstName && !row.lastName && !row.email && !row.affiliation;

function rejectDuplicateEmails(
  { coAuthors }: SubmissionFields,
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>();
  coAuthors.forEach(({ email }, index) => {
    if (!email) return;
    if (seen.has(email)) {
      ctx.addIssue({
        code: "custom",
        path: ["coAuthors", index, "email"],
        message: "This email is already used by another co-author",
      });
    }
    seen.add(email);
  });
}

function requireCompleteFields(
  submission: SubmissionFields,
  ctx: z.RefinementCtx,
) {
  const requireValue = (
    value: string | null | undefined,
    path: (string | number)[],
    message: string,
  ) => {
    if (!value) ctx.addIssue({ code: "custom", path, message });
  };

  requireValue(
    submission.typeCode,
    ["typeCode"],
    "Type of research object is required",
  );
  requireValue(submission.title, ["title"], "Title is required");
  requireValue(submission.doiSuffix, ["doiSuffix"], "DOI suffix is required");
  const abstract = submission.abstract ?? "";
  if (abstract.length < ABSTRACT_MIN) {
    ctx.addIssue({
      code: "custom",
      path: ["abstract"],
      message: abstractMessage(abstract),
    });
  }

  submission.coAuthors.forEach((row, index) => {
    if (isBlankRow(row)) return;
    const path = ["coAuthors", index];
    requireValue(
      row.firstName,
      [...path, "firstName"],
      "First name is required",
    );
    requireValue(row.lastName, [...path, "lastName"], "Last name is required");
    requireValue(row.email, [...path, "email"], "Email address is required");
  });
}

// Runs after the checks, so dropping blank rows can't shift the row numbers in errors.
function normalize(submission: SubmissionFields) {
  return {
    typeCode: submission.typeCode || null,
    title: submission.title || null,
    doiSuffix: submission.doiSuffix || null,
    abstract: submission.abstract || null,
    coAuthors: submission.coAuthors
      .filter((row) => !isBlankRow(row))
      .map((row) => ({
        firstName: row.firstName || null,
        lastName: row.lastName || null,
        email: row.email || null,
        affiliation: row.affiliation || null,
      })),
  };
}

export const draftSubmissionSchema = submissionFields
  .superRefine(rejectDuplicateEmails)
  .transform(normalize);

export const submitSubmissionSchema = submissionFields
  .superRefine(rejectDuplicateEmails)
  .superRefine(requireCompleteFields)
  .transform(normalize);

export type SubmissionInput = z.output<typeof draftSubmissionSchema>;

// What the author clicked. The server decides the resulting status.
export const saveActionSchema = z.object({
  action: z.enum(["draft", "submit"]),
});
