import { useRef } from "react";
import { type Control, useController } from "react-hook-form";
import type { CodeLabel } from "@shared/api";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResearchObjectTypes } from "../queries";
import { FormField } from "./FormField";
import type { FormValues } from "./formValues";

export function TypeField({
  control,
  savedType,
}: {
  control: Control<FormValues>;
  savedType: CodeLabel | null | undefined;
}) {
  const { field, fieldState } = useController({ control, name: "typeCode" });
  const types = useResearchObjectTypes();
  const isOpen = useRef(false);
  // The saved type can be shown even while the list is missing.
  const options = types.data ?? (savedType ? [savedType] : []);

  return (
    <FormField
      id="typeCode"
      label="Type of Research Object"
      required
      error={fieldState.error?.message}
      hint={
        types.isError && !types.data ? (
          <>
            The list of types couldn't be loaded.{" "}
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => void types.refetch()}
            >
              Retry
            </Button>
          </>
        ) : undefined
      }
    >
      {(aria) => (
        <Select
          value={field.value}
          disabled={!types.data}
          onValueChange={(value) => {
            // Radix reports "" when the options change, which isn't a choice.
            if (value) field.onChange(value);
          }}
          onOpenChange={(open) => {
            isOpen.current = open;
            if (!open) field.onBlur();
          }}
        >
          <SelectTrigger
            {...aria}
            ref={field.ref}
            // Opening the list moves focus into it, which isn't leaving the field.
            onBlur={() => {
              if (!isOpen.current) field.onBlur();
            }}
            className="bg-card px-3.5 text-[0.9375rem] data-[size=default]:h-11"
          >
            <SelectValue
              placeholder={types.isPending ? "Loading…" : "Select a type"}
            />
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            <SelectGroup>
              {options.map(({ code, label }) => (
                <SelectItem key={code} value={code} className="py-1.5">
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
