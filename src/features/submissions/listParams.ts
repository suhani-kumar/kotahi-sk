import type { z } from "zod";
import type { SubmissionListResponse } from "@shared/api";
import { listQuerySchema } from "@shared/queries";

export type ListFilters = SubmissionListResponse["filters"];
export type ListQuery = z.output<typeof listQuerySchema>;

export function readListQuery(params: URLSearchParams): ListQuery {
  return listQuerySchema.parse(Object.fromEntries(params));
}

/** Leaves out defaults, so the plain dashboard keeps a clean URL. */
export function toSearchParams({
  q,
  status,
  updated,
  page = 1,
}: ListFilters & { page?: number }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (updated) params.set("updated", updated);
  if (page > 1) params.set("page", String(page));
  return params;
}
