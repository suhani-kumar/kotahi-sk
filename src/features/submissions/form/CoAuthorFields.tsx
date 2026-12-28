import { useEffect, useRef, useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import type { CoAuthorSuggestion } from "@shared/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CoAuthorSearch } from "./CoAuthorSearch";
import { FormField, inputClass } from "./FormField";
import {
  blankCoAuthor,
  coAuthorFieldNames,
  fieldId,
  type FormValues,
  namesWithErrors,
} from "./formValues";

const labels: Record<(typeof coAuthorFieldNames)[number], string> = {
  firstName: "First name",
  lastName: "Last name",
  email: "Email address",
  affiliation: "Affiliation",
};

const searchId = (index: number) => `coAuthors-${index}-search`;

export function CoAuthorFields({ form }: { form: UseFormReturn<FormValues> }) {
  const { control, register, trigger, getFieldState, setValue, formState } =
    form;
  const { errors } = formState;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "coAuthors",
  });
  const listRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const removedIndex = useRef<number>(undefined);
  const wasAdded = useRef(false);
  // One entry per card. By position, because saving gives every card a new id.
  const [isNew, setIsNew] = useState(() => fields.map(() => false));

  useEffect(() => {
    if (!wasAdded.current) return;
    wasAdded.current = false;
    document.getElementById(searchId(fields.length - 1))?.focus();
  }, [fields]);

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

  function fill(index: number, person: CoAuthorSuggestion) {
    for (const field of coAuthorFieldNames) {
      setValue(`coAuthors.${index}.${field}`, person[field] ?? "", {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    // The details are ready to review and edit.
    form.setFocus(`coAuthors.${index}.firstName`);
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
              {isNew[index] && (
                <div className="col-span-2">
                  <CoAuthorSearch
                    id={searchId(index)}
                    control={control}
                    onPick={(person) => fill(index, person)}
                  />
                </div>
              )}
              {coAuthorFieldNames.map((field) => (
                <FormField
                  key={field}
                  id={fieldId(`coAuthors.${index}.${field}`)}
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
                setIsNew(isNew.filter((_, position) => position !== index));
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
        onClick={() => {
          wasAdded.current = true;
          setIsNew([...isNew, true]);
          append(blankCoAuthor, { shouldFocus: false });
        }}
      >
        <PlusIcon aria-hidden />
        {fields.length === 0 ? "Add a person" : "Add another person"}
      </Button>
    </section>
  );
}
