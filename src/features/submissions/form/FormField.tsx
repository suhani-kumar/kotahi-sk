import type { ReactNode } from "react";
import { CircleAlertIcon } from "lucide-react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

export const inputClass = "h-11 bg-card px-3.5 md:text-[0.9375rem]";

/** A label, a control, and below it either an error or a hint. */
export function FormField({
  id,
  label,
  required = false,
  error,
  errorIcon = false,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  errorIcon?: boolean;
  hint?: ReactNode;
  children: (control: {
    id: string;
    "aria-required": boolean;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const messageId = `${id}-message`;

  return (
    // Only the message turns red, not the text the author typed.
    <Field
      data-invalid={error !== undefined}
      className="data-[invalid=true]:text-foreground"
    >
      <FieldLabel htmlFor={id} className="gap-0.5">
        {label}
        {required && (
          <span aria-hidden className="text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      {children({
        id,
        "aria-required": required,
        "aria-invalid": error !== undefined,
        "aria-describedby": error || hint ? messageId : undefined,
      })}
      {error ? (
        // Announce an error when it appears, not each change to its live count.
        <FieldError
          id={messageId}
          aria-relevant="additions"
          className="flex items-center gap-1.5"
        >
          {errorIcon && <CircleAlertIcon aria-hidden className="size-4" />}
          {error}
        </FieldError>
      ) : (
        hint && <FieldDescription id={messageId}>{hint}</FieldDescription>
      )}
    </Field>
  );
}
