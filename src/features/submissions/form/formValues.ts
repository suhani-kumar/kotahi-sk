import type { FieldErrors } from "react-hook-form";
import type { z } from "zod";
import type { SubmissionDetail } from "@shared/api";
import type { saveActionSchema } from "@shared/submission";

export type SaveAction = z.output<typeof saveActionSchema>["action"];

export const coAuthorFieldNames = [
  "firstName",
  "lastName",
  "email",
  "affiliation",
] as const;

export type CoAuthorValues = Record<
  (typeof coAuthorFieldNames)[number],
  string
>;

// Inputs hold text, so missing values are "" here and null in the API.
export type FormValues = {
  typeCode: string;
  title: string;
  coAuthors: CoAuthorValues[];
  doiSuffix: string;
  abstract: string;
};

export type FieldName =
  | Exclude<keyof FormValues, "coAuthors">
  | `coAuthors.${number}.${keyof CoAuthorValues}`;

/** The id of a field's input, so other parts of the form can focus it. */
export const fieldId = (name: FieldName) => name.replaceAll(".", "-");

export const blankCoAuthor: CoAuthorValues = {
  firstName: "",
  lastName: "",
  email: "",
  affiliation: "",
};

export function toFormValues(submission?: SubmissionDetail): FormValues {
  return {
    typeCode: submission?.type?.code ?? "",
    title: submission?.title ?? "",
    coAuthors: (submission?.coAuthors ?? []).map((person) => ({
      firstName: person.firstName ?? "",
      lastName: person.lastName ?? "",
      email: person.email ?? "",
      affiliation: person.affiliation ?? "",
    })),
    doiSuffix: submission?.doiSuffix ?? "",
    abstract: submission?.abstract ?? "",
  };
}

/** True for a path the form shows, such as "title" or "coAuthors.1.email". */
export function isFieldName(
  path: string,
  values: FormValues,
): path is FieldName {
  const [name, row, field, ...rest] = path.split(".");
  if (name !== "coAuthors") return row === undefined && name in values;
  return (
    rest.length === 0 &&
    values.coAuthors[Number(row)] !== undefined &&
    coAuthorFieldNames.some((known) => known === field)
  );
}

/** Names of the fields that currently show an error. */
export function namesWithErrors(errors: FieldErrors<FormValues>): FieldName[] {
  const { coAuthors, ...others } = errors;
  const names = (Object.keys(others) as (keyof typeof others)[]).filter(
    (name): name is Exclude<keyof FormValues, "coAuthors"> =>
      name !== "root" && others[name] !== undefined,
  );
  // Rows without errors are holes in this array, so go by index.
  const rows = Array.from({ length: coAuthors?.length ?? 0 }, (_, i) => i);
  const coAuthorNames = rows.flatMap((row) =>
    coAuthorFieldNames
      .filter((field) => coAuthors?.[row]?.[field])
      .map((field) => `coAuthors.${row}.${field}` as const),
  );
  return [...names, ...coAuthorNames];
}
