import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import type { ApiErrorBody, ApiErrorCode } from "@shared/api";

export class ApiError extends Error {
  status: number;
  code: ApiErrorCode;
  fields?: Record<string, string>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function invalidFields(fields?: Record<string, string>) {
  return new ApiError(
    400,
    "VALIDATION_ERROR",
    "Some fields need attention",
    fields,
  );
}

function fromZodError(error: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    // A form shows one message per field, so keep the first.
    if (issue.path.length > 0) fields[issue.path.join(".")] ??= issue.message;
  }
  return invalidFields(Object.keys(fields).length > 0 ? fields : undefined);
}

function toApiError(error: unknown) {
  if (error instanceof ApiError) return error;
  if (error instanceof ZodError) return fromZodError(error);
  // Express's own errors for unreadable requests, such as malformed JSON, carry a 4xx status.
  if (
    error instanceof Error &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 500
  ) {
    return new ApiError(
      error.status,
      "INVALID_JSON",
      "The request could not be read",
    );
  }
  console.error(error);
  return new ApiError(500, "INTERNAL_ERROR", "Something went wrong");
}

// Express recognises an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const { status, code, message, fields } = toApiError(error);
  const body: ApiErrorBody = { error: { code, message, fields } };
  res.status(status).json(body);
};
