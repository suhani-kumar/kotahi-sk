import { useQuery } from "@tanstack/react-query";
import type { Profile } from "@shared/api";
import { apiGet } from "@/lib/api";

export function useProfile() {
  return useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => apiGet<Profile>("/me", signal),
  });
}
