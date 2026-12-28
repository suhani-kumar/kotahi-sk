import type { z } from "zod";
import type { listQuerySchema } from "./queries";
import type { SubmissionInput } from "./submission";

export type CodeLabel = { code: string; label: string };

export type Profile = { name: string; role: string };

export type SubmissionListItem = {
  id: number;
  manuscriptNumber: string;
  title: string | null;
  type: CodeLabel | null;
  status: CodeLabel;
  doiSuffix: string | null;
  doi: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type SubmissionDetail = SubmissionListItem &
  Pick<SubmissionInput, "abstract" | "coAuthors">;

export type SubmissionListResponse = {
  items: SubmissionListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  // The filters actually applied, which can differ from the ones requested.
  filters: Omit<z.output<typeof listQuerySchema>, "page">;
};

export type CoAuthorSuggestion = {
  firstName: string;
  lastName: string;
  email: string;
  affiliation: string | null;
};

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_JSON"
  | "NOT_FOUND"
  | "DOI_TAKEN"
  | "INVALID_STATUS"
  | "INTERNAL_ERROR";

export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    // Keys are form field names such as "coAuthors.1.email".
    fields?: Record<string, string>;
  };
};
