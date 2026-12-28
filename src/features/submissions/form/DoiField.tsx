import { CircleCheckIcon } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { DOI_PREFIX, DOI_TAKEN_MESSAGE } from "@shared/config";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FormField, inputClass } from "./FormField";
import type { DoiCheck } from "./useDoiCheck";

function hintFor({ status, suffix }: DoiCheck) {
  switch (status) {
    case "available":
      return (
        <span className="flex items-center gap-1.5 wrap-anywhere">
          <CircleCheckIcon
            aria-hidden
            className="size-4 shrink-0 text-primary"
          />
          Available · Full DOI: {DOI_PREFIX}
          {suffix}
        </span>
      );
    case "checking":
      return "Checking availability…";
    case "failed":
      return "We couldn't check whether this DOI is available. You can still save, and it will be checked then.";
    default:
      return undefined;
  }
}

export function DoiField({
  input,
  error,
  check,
}: {
  input: UseFormRegisterReturn;
  error: string | undefined;
  check: DoiCheck;
}) {
  const taken = check.status === "taken" ? DOI_TAKEN_MESSAGE : undefined;
  const shownError = error ?? taken;

  return (
    <>
      <FormField
        id="doiSuffix"
        label="DOI suffix"
        required
        error={shownError}
        errorIcon
        hint={hintFor(check)}
      >
        {(aria) => (
          <div className="flex">
            <span
              id="doi-prefix"
              className={cn(
                "flex items-center rounded-l-lg border border-r-0 border-input bg-muted px-3.5 text-[0.9375rem] font-medium text-muted-foreground",
                shownError && "border-destructive",
              )}
            >
              {DOI_PREFIX}
            </span>
            <Input
              {...input}
              {...aria}
              aria-describedby={cn("doi-prefix", aria["aria-describedby"])}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className={cn(inputClass, "rounded-l-none")}
            />
          </div>
        )}
      </FormField>
      {/* Errors announce themselves. Always present, so changes are noticed. */}
      <p role="status" className="sr-only">
        {!shownError && check.status === "available" && "DOI available"}
        {!shownError && check.status === "failed" && hintFor(check)}
      </p>
    </>
  );
}
