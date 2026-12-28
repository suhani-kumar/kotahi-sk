import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { CodeLabel, SubmissionListResponse } from "@shared/api";
import { apiGet } from "@/lib/api";
import { type ListQuery, toSearchParams } from "./listParams";

export function useSubmissions(query: ListQuery) {
  return useQuery({
    queryKey: ["submissions", query],
    queryFn: ({ signal }) =>
      apiGet<SubmissionListResponse>(
        `/submissions?${toSearchParams(query)}`,
        signal,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useSubmissionStatuses() {
  return useQuery({
    queryKey: ["submission-statuses"],
    queryFn: ({ signal }) =>
      apiGet<CodeLabel[]>("/submission-statuses", signal),
  });
}
