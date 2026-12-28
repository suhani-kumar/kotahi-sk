import type { ApiErrorBody, ApiErrorCode } from "@shared/api";

const UNREACHABLE =
  "We couldn't reach the server. Check that it's running, then try again.";
const SAVE_TIMEOUT_MS = 15_000;

/** An error the API answered with, as opposed to not answering at all. */
export class ApiRequestError extends Error {
  code: ApiErrorCode;
  fields: Record<string, string>;

  constructor({ code, message, fields = {} }: ApiErrorBody["error"]) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

async function request<T>(path: string, init: RequestInit) {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`/api${path}`, init);
    body = await response.json();
  } catch {
    // When the API is down, Vite's proxy answers with an empty body instead of JSON.
    throw new Error(UNREACHABLE);
  }
  if (!response.ok) throw new ApiRequestError((body as ApiErrorBody).error);
  return body as T;
}

export function apiGet<T>(path: string, signal?: AbortSignal) {
  return request<T>(path, { signal });
}

export function apiSend<T>(method: "POST" | "PUT", path: string, body: object) {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    // The form is locked while saving, so a server that hangs must not lock it forever.
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  });
}
