import { useEffect, useRef } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, inputClass } from "./FormField";
import {
  blankCoAuthor,
  coAuthorFieldNames,
  type FormValues,
  namesWithErrors,
} from "./formValues";

const labels: Record<(typeof coAuthorFieldNames)[number], string> = {
  firstName: "First name",
  lastName: "Last name",
  email: "Email address",
  affiliation: "Affiliation",
};

export function CoAuthorFields({ form }: { form: UseFormReturn<FormValues> }) {
  const { control, register, trigger, getFieldState, formState } = form;
  const { errors } = formState;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "coAuthors",
  });
  const listRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const removedIndex = useRef<number>(undefined);

  // The button that was pressed is gone, so hand focus to its neighbour.
  useEffect(() => {
    if (removedIndex.current === undefined) return;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(
      "[data-remove-co-author]",
    );
    (buttons?.[removedIndex.current] ?? addRef.current)?.focus();
    removedIndex.current = undefined;
    // One fewer person can settle a duplicate email on another card.
    void trigger(namesWithErrors(control._formState.errors));
  }, [fields, trigger, control]);

  // Whether a field is required or a duplicate depends on its neighbours, so
  // recheck what the author has already seen. Untouched fields stay quiet.
  function recheck(index: number) {
    const visited = coAuthorFieldNames
      .map((field) => `coAuthors.${index}.${field}` as const)
      .filter((name) => getFieldState(name).isTouched);
    const shown = namesWithErrors(errors).filter((name) =>
      name.startsWith("coAuthors."),
    );
    void trigger([...new Set([...visited, ...shown])]);
  }

  return (
    <section aria-labelledby="co-authors-heading">
      <h2 id="co-authors-heading" className="mb-3 text-[1.0625rem] font-medium">
        Co-Authors
      </h2>
      <div ref={listRef} className="flex flex-col gap-3.5">
        {fields.map((person, index) => (
          <div
            key={person.id}
            role="group"
            aria-label={`Co-author ${index + 1}`}
            onBlur={() => recheck(index)}
            className="flex items-start gap-3.5 rounded-md bg-gray-50 p-4.5"
          >
            <div className="grid flex-1 grid-cols-2 items-start gap-x-4.5 gap-y-4">
              {coAuthorFieldNames.map((field) => (
                <FormField
                  key={field}
                  id={`coAuthors-${index}-${field}`}
                  label={labels[field]}
                  required={field !== "affiliation"}
                  error={errors.coAuthors?.[index]?.[field]?.message}
                >
                  {(aria) => (
                    <Input
                      {...register(`coAuthors.${index}.${field}`)}
                      {...aria}
                      type={field === "email" ? "email" : "text"}
                      // The browser would suggest the author's own details.
                      autoComplete="off"
                      className={inputClass}
                    />
                  )}
                </FormField>
              ))}
            </div>
            <Button
              type="button"
              size="icon"
              data-remove-co-author
              aria-label={`Remove co-author ${index + 1}`}
              className="rounded-full"
              onClick={() => {
                removedIndex.current = index;
                remove(index);
              }}
            >
              <XIcon aria-hidden />
            </Button>
          </div>
        ))}
      </div>
      <Button
        ref={addRef}
        type="button"
        variant="link"
        className="mt-2 px-0 text-[0.9375rem] underline"
        onClick={() => append(blankCoAuthor)}
      >
        <PlusIcon aria-hidden />
        {fields.length === 0 ? "Add a person" : "Add another person"}
      </Button>
    </section>
  );
}
