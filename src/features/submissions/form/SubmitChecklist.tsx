import { Fragment } from "react";
import { CircleCheckIcon } from "lucide-react";
import { type Control, useWatch } from "react-hook-form";
import { submitSubmissionSchema } from "@shared/submission";
import { Button } from "@/components/ui/button";
import {
  type CoAuthorValues,
  coAuthorFieldNames,
  fieldId,
  type FieldName,
  type FormValues,
} from "./formValues";

const coAuthorLabels: Record<keyof CoAuthorValues, string> = {
  firstName: "first name",
  lastName: "last name",
  email: "email address",
  affiliation: "affiliation",
};

/** Every field with its label, in the order they appear on the page. */
function listFields(values: FormValues): { name: FieldName; label: string }[] {
  return [
    { name: "typeCode", label: "type of research object" },
    { name: "title", label: "title" },
    ...values.coAuthors.flatMap((_, index) =>
      coAuthorFieldNames.map((field) => ({
        name: `coAuthors.${index}.${field}` as const,
        label: `co-author ${index + 1}'s ${coAuthorLabels[field]}`,
      })),
    ),
    { name: "doiSuffix", label: "DOI suffix" },
    { name: "abstract", label: "abstract" },
  ];
}

/** What still stops this paper from being submitted. */
export function SubmitChecklist({
  control,
  isDoiTaken,
}: {
  control: Control<FormValues>;
  isDoiTaken: boolean;
}) {
  const values = useWatch({ control }) as FormValues;
  const { error } = submitSubmissionSchema.safeParse(values);
  const unfinished = new Set(error?.issues.map(({ path }) => path.join(".")));
  if (isDoiTaken) unfinished.add("doiSuffix");
  const left = listFields(values).filter(({ name }) => unfinished.has(name));

  return (
    <div
      role="group"
      aria-label="Submission checklist"
      className="mt-9 text-[0.9375rem] text-muted-foreground"
    >
      {left.length === 0 ? (
        <p className="flex items-center gap-1.5">
          <CircleCheckIcon aria-hidden className="size-4 text-primary" />
          Ready to submit
        </p>
      ) : (
        <p>
          {left.length} {left.length === 1 ? "thing" : "things"} left:{" "}
          {left.map(({ name, label }, index) => (
            <Fragment key={name}>
              {index > 0 && ", "}
              <Button
                type="button"
                variant="link"
                className="inline h-auto p-0 text-[length:inherit] whitespace-normal underline"
                onClick={() => document.getElementById(fieldId(name))?.focus()}
              >
                {label}
              </Button>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}
