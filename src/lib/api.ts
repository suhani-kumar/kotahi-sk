import type { ApiErrorBody } from "@shared/api";

const UNREACHABLE =
  "We couldn't reach the server. Check that it's running, then try again.";

export async function apiGet<T>(path: string, signal?: AbortSignal) {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`/api${path}`, { signal });
    body = await response.json();
  } catch {
    // When the API is down, Vite's proxy answers with an empty body instead of JSON.
    throw new Error(UNREACHABLE);
  }
  if (!response.ok) throw new Error((body as ApiErrorBody).error.message);
  return body as T;
}
