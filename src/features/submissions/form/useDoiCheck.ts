import { useEffect, useState } from "react";
import { doiSuffixSchema } from "@shared/submission";
import { useDoiAvailability } from "../queries";

const CHECK_DELAY_MS = 400;

export type DoiCheck = {
  status: "none" | "checking" | "available" | "taken" | "failed";
  /** The suffix as it will be saved: trimmed and lowercased. */
  suffix: string;
};

/** Asks the server whether a suffix is free once typing stops. */
export function useDoiCheck(
  value: string,
  submissionId: number | undefined,
): DoiCheck {
  const parsed = doiSuffixSchema.safeParse(value);
  const suffix = parsed.success ? parsed.data : "";
  const [settled, setSettled] = useState(suffix);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(suffix), CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [suffix]);

  // Keyed by the suffix on screen, so a late reply about an older one can't show.
  const { data, isError } = useDoiAvailability(
    suffix,
    submissionId,
    suffix !== "" && suffix === settled,
  );

  if (suffix === "") return { status: "none", suffix };
  if (data) {
    return { status: data.available ? "available" : "taken", suffix };
  }
  return { status: isError ? "failed" : "checking", suffix };
}
