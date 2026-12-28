import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  CoAuthorSuggestion,
  CodeLabel,
  SubmissionDetail,
  SubmissionListResponse,
} from "@shared/api";
import { ApiRequestError, apiGet, apiSend } from "@/lib/api";
import type { FormValues, SaveAction } from "./form/formValues";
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

export function useResearchObjectTypes() {
  return useQuery({
    queryKey: ["research-object-types"],
    queryFn: ({ signal }) =>
      apiGet<CodeLabel[]>("/research-object-types", signal),
  });
}

export function getSubmission(id: string | number, signal?: AbortSignal) {
  return apiGet<SubmissionDetail>(
    `/submissions/${encodeURIComponent(id)}`,
    signal,
  );
}

/** Loads a submission for editing. Pass undefined to load nothing. */
export function useSubmission(id: string | undefined) {
  return useQuery({
    queryKey: ["submission", id],
    queryFn: ({ signal }) => getSubmission(id!, signal),
    enabled: id !== undefined,
    // The form copies this once, so it must start fresh and then stay put.
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: (failures, error) =>
      failures < 1 &&
      !(error instanceof ApiRequestError && error.code === "NOT_FOUND"),
  });
}

export function useSaveSubmission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
      values,
    }: {
      id: number | undefined;
      action: SaveAction;
      values: FormValues;
    }) =>
      apiSend<SubmissionDetail>(
        id === undefined ? "POST" : "PUT",
        id === undefined ? "/submissions" : `/submissions/${id}`,
        { action, ...values },
      ),
    // Otherwise a save made while the browser reports it's offline would wait forever.
    networkMode: "always",
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["submissions"] });
    },
  });
}

export const doiAvailabilityKey = (suffix: string, excludeId?: number) => [
  "doi-availability",
  suffix,
  excludeId,
];

export function useDoiAvailability(
  suffix: string,
  excludeId: number | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: doiAvailabilityKey(suffix, excludeId),
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ suffix });
      if (excludeId !== undefined) params.set("excludeId", String(excludeId));
      return apiGet<{ available: boolean }>(
        `/doi-availability?${params}`,
        signal,
      );
    },
    enabled,
  });
}

export function useCoAuthorSuggestions(search: string, enabled: boolean) {
  return useQuery({
    queryKey: ["co-authors", search],
    queryFn: ({ signal }) =>
      apiGet<CoAuthorSuggestion[]>(
        `/co-authors?${new URLSearchParams({ search })}`,
        signal,
      ),
    enabled,
  });
}
