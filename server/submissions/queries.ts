import Database from "better-sqlite3";
import { and, eq, ne } from "drizzle-orm";
import type { SubmissionDetail } from "@shared/api";
import { DOI_PREFIX } from "@shared/config";
import {
  draftSubmissionSchema,
  saveActionSchema,
  submitSubmissionSchema,
} from "@shared/submission";
import type { Db } from "../db/client";
import {
  coAuthors,
  researchObjectTypes,
  submissions,
  submissionStatuses,
} from "../db/schema";
import { ApiError, invalidFields } from "../errors";

const submissionNotFound = () =>
  new ApiError(404, "NOT_FOUND", "Submission not found");

export function getSubmission(db: Db, id: number): SubmissionDetail {
  const row = db
    .select({
      id: submissions.id,
      title: submissions.title,
      type: {
        code: researchObjectTypes.code,
        label: researchObjectTypes.label,
      },
      status: {
        code: submissionStatuses.code,
        label: submissionStatuses.label,
      },
      doiSuffix: submissions.doiSuffix,
      abstract: submissions.abstract,
      version: submissions.version,
      createdAt: submissions.createdAt,
      updatedAt: submissions.updatedAt,
    })
    .from(submissions)
    .innerJoin(
      submissionStatuses,
      eq(submissions.statusCode, submissionStatuses.code),
    )
    // A draft may have no type yet.
    .leftJoin(
      researchObjectTypes,
      eq(submissions.typeCode, researchObjectTypes.code),
    )
    .where(eq(submissions.id, id))
    .get();
  if (!row) throw submissionNotFound();

  return {
    ...row,
    manuscriptNumber: `KT-${1000 + row.id}`,
    doi: row.doiSuffix && DOI_PREFIX + row.doiSuffix,
    coAuthors: db
      .select({
        firstName: coAuthors.firstName,
        lastName: coAuthors.lastName,
        email: coAuthors.email,
        affiliation: coAuthors.affiliation,
      })
      .from(coAuthors)
      .where(eq(coAuthors.submissionId, id))
      .orderBy(coAuthors.id)
      .all(),
  };
}

/** Creates a submission, or updates the one with the given id. */
export function saveSubmission(db: Db, body: unknown, id?: number) {
  const { action } = saveActionSchema.parse(body);

  const save = () =>
    db.transaction((tx) => {
      let statusCode = "UNSUBMITTED";
      if (id !== undefined) {
        const current = tx
          .select({ statusCode: submissions.statusCode })
          .from(submissions)
          .where(eq(submissions.id, id))
          .get();
        if (!current) throw submissionNotFound();
        statusCode = current.statusCode;
      }

      if (action === "draft" && statusCode !== "UNSUBMITTED") {
        throw new ApiError(
          409,
          "INVALID_STATUS",
          "This submission has already been submitted, so it can't be saved as a draft",
        );
      }

      const schema =
        action === "draft" ? draftSubmissionSchema : submitSubmissionSchema;
      const { coAuthors: people, ...fields } = schema.parse(body);

      // Checked here because SQLite's foreign key error doesn't name the column.
      if (
        fields.typeCode !== null &&
        !tx
          .select({ code: researchObjectTypes.code })
          .from(researchObjectTypes)
          .where(eq(researchObjectTypes.code, fields.typeCode))
          .get()
      ) {
        throw invalidFields({ typeCode: "Choose a type from the list" });
      }

      if (
        action === "submit" &&
        (statusCode === "UNSUBMITTED" || statusCode === "REVISE")
      ) {
        statusCode = "SUBMITTED";
      }

      const now = new Date().toISOString();
      const values = { ...fields, statusCode, updatedAt: now };
      let savedId = id;
      if (savedId === undefined) {
        savedId = tx
          .insert(submissions)
          .values({ ...values, createdAt: now })
          .returning({ id: submissions.id })
          .get().id;
      } else {
        tx.update(submissions)
          .set(values)
          .where(eq(submissions.id, savedId))
          .run();
        tx.delete(coAuthors).where(eq(coAuthors.submissionId, savedId)).run();
      }

      for (const person of people) {
        tx.insert(coAuthors)
          .values({ ...person, submissionId: savedId })
          .run();
      }
      return savedId;
    });

  try {
    return getSubmission(db, save());
  } catch (error) {
    // The unique index is the only DOI check on save, so two saves can't race past it.
    if (
      error instanceof Database.SqliteError &&
      error.code === "SQLITE_CONSTRAINT_UNIQUE" &&
      error.message.includes("submissions.doi_suffix")
    ) {
      const message = "This DOI is already registered";
      throw new ApiError(409, "DOI_TAKEN", message, { doiSuffix: message });
    }
    throw error;
  }
}

export function isDoiAvailable(db: Db, suffix: string, excludeId?: number) {
  const taken = db
    .select({ id: submissions.id })
    .from(submissions)
    .where(
      and(
        eq(submissions.doiSuffix, suffix),
        excludeId === undefined ? undefined : ne(submissions.id, excludeId),
      ),
    )
    .get();
  return !taken;
}
