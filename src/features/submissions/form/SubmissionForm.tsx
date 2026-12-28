import {
  type MouseEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { CircleAlertIcon } from "lucide-react";
import { type Resolver, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import type { SubmissionDetail } from "@shared/api";
import {
  ABSTRACT_MAX,
  draftSubmissionSchema,
  submitSubmissionSchema,
} from "@shared/submission";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiRequestError } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  doiAvailabilityKey,
  getSubmission,
  useSaveSubmission,
} from "../queries";
import { CoAuthorFields } from "./CoAuthorFields";
import { DoiField } from "./DoiField";
import { FormField, inputClass } from "./FormField";
import { FormHeader } from "./FormHeader";
import {
  type FormValues,
  isFieldName,
  namesWithErrors,
  type SaveAction,
  toFormValues,
} from "./formValues";
import { SaveStatus } from "./SaveStatus";
import { SubmitChecklist } from "./SubmitChecklist";
import { TypeField } from "./TypeField";
import { useDoiCheck } from "./useDoiCheck";
import { useLeaveWarning } from "./useLeaveWarning";

type Problem =
  | { kind: "fields"; action: SaveAction }
  | { kind: "failed"; action: SaveAction; message: string }
  | { kind: "already-submitted" };

function Banner({
  children,
  action,
  ref,
}: {
  children: ReactNode;
  action?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="mb-5.5 flex items-center gap-3 rounded-md border border-destructive bg-[color-mix(in_oklch,var(--destructive)_6%,white)] px-4.5 py-3 text-status-revise-foreground"
    >
      <CircleAlertIcon aria-hidden className="size-5 shrink-0" />
      <div role="alert" className="flex-1 font-medium">
        {children}
      </div>
      {action}
    </div>
  );
}

export function SubmissionForm({
  submission,
  onCreated,
}: {
  submission?: SubmissionDetail;
  /** Called after the first save of a new draft. The form must stay mounted. */
  onCreated?: (id: number) => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutateAsync } = useSaveSubmission();

  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: toFormValues(submission),
    // The schema also accepts missing values, which the form never has.
    resolver: zodResolver(submitSubmissionSchema, undefined, {
      raw: true,
    }) as Resolver<FormValues>,
  });
  const { control, register, formState } = form;
  const { errors, isDirty } = formState;

  // What the server last returned. The fields can be ahead of it.
  const [saved, setSaved] = useState(submission);
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [draftSaved, setDraftSaved] = useState(false);
  // A new object each time, so a repeated failure moves focus again.
  const [focusRequest, setFocusRequest] = useState<{
    target: "field" | "banner";
  }>();

  const formRef = useRef<HTMLFormElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const draftButtonRef = useRef<HTMLButtonElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  // State updates too late to stop the second click of a double click.
  const isLocked = useRef(false);
  const isMounted = useRef(false);

  const { dialog, allowLeaving } = useLeaveWarning(isDirty);
  const [doiSuffix, abstract] = useWatch({
    control,
    name: ["doiSuffix", "abstract"],
  });
  const doiCheck = useDoiCheck(doiSuffix, saved?.id);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // React Hook Form leaves an unvisited field's error alone until it's blurred,
  // but a failed save shows errors on unvisited fields too.
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name, values }) => {
          if (
            name &&
            isFieldName(name, values) &&
            form.getFieldState(name).error
          ) {
            void form.trigger(name);
          }
        },
      }),
    [form],
  );

  useEffect(() => {
    if (!focusRequest) return;
    const field = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]:not(:disabled)',
    );
    const target = focusRequest.target === "field" ? field : undefined;
    // Focusing scrolls only as far as it must, so the banner stays in view when both fit.
    bannerRef.current?.scrollIntoView({ block: "center" });
    (target ?? bannerRef.current)?.focus();
  }, [focusRequest]);

  const errorCount = new Set([
    ...namesWithErrors(errors),
    ...(doiCheck.status === "taken" ? ["doiSuffix"] : []),
  ]).size;
  // Once everything is fixed, a later mistake shouldn't bring the banner back.
  if (problem?.kind === "fields" && errorCount === 0) setProblem(undefined);

  const status = saved?.status.code ?? "UNSUBMITTED";
  const isDraft = status === "UNSUBMITTED";
  const isSubmitting = isDraft || status === "REVISE";
  const submitLabel = isSubmitting ? "Submit" : "Save changes";

  function showFieldErrors(action: SaveAction) {
    setProblem({ kind: "fields", action });
    setFocusRequest({ target: "field" });
  }

  async function save(action: SaveAction) {
    if (isLocked.current) return;
    // Sent as typed, blank rows included, so the API's row numbers match the cards.
    const values = structuredClone(form.getValues());
    setProblem(undefined);
    setDraftSaved(false);

    const schema =
      action === "draft" ? draftSubmissionSchema : submitSubmissionSchema;
    const result = schema.safeParse(values);
    form.clearErrors();
    if (!result.success || doiCheck.status === "taken") {
      const seen = new Set<string>();
      for (const { path, message } of result.error?.issues ?? []) {
        const name = path.join(".");
        if (seen.has(name) || !isFieldName(name, values)) continue;
        seen.add(name);
        form.setError(name, { message });
      }
      showFieldErrors(action);
      return;
    }

    isLocked.current = true;
    setIsSaving(true);
    try {
      const next = await mutateAsync({ id: saved?.id, action, values });
      if (!isMounted.current) return;
      form.reset(values);
      allowLeaving();
      if (action === "submit") {
        const notice = isSubmitting
          ? `${next.manuscriptNumber} submitted`
          : `Changes saved to ${next.manuscriptNumber}`;
        void navigate("/", { state: { notice } });
        return;
      }
      setSaved(next);
      setDraftSaved(true);
      if (!saved) onCreated?.(next.id);
    } catch (error) {
      if (isMounted.current) await showFailure(error, action, values);
    } finally {
      isLocked.current = false;
      setIsSaving(false);
    }
  }

  async function showFailure(
    error: unknown,
    action: SaveAction,
    values: FormValues,
  ) {
    let message =
      error instanceof Error ? error.message : "Something went wrong.";

    if (error instanceof ApiRequestError) {
      if (error.code === "DOI_TAKEN") {
        // Recorded as the check's answer, so there's one source for this error.
        queryClient.setQueryData(
          doiAvailabilityKey(doiCheck.suffix, saved?.id),
          { available: false },
        );
        showFieldErrors(action);
        return;
      }
      if (error.code === "INVALID_STATUS" && saved) {
        try {
          setSaved(await getSubmission(saved.id));
          setProblem({ kind: "already-submitted" });
          setFocusRequest({ target: "banner" });
          return;
        } catch {
          message = error.message;
        }
      }
      const fields = Object.entries(error.fields);
      let shown = 0;
      for (const [name, fieldMessage] of fields) {
        if (!isFieldName(name, values)) continue;
        form.setError(name, { message: fieldMessage });
        shown += 1;
      }
      if (shown > 0) {
        showFieldErrors(action);
        return;
      }
    }

    setProblem({ kind: "failed", action, message });
    setFocusRequest({ target: "banner" });
  }

  let banner: ReactNode;
  if (problem?.kind === "fields") {
    const goal =
      problem.action === "submit" && isSubmitting ? "submitting" : "saving";
    banner = (
      <Banner ref={bannerRef}>
        Please fix the {errorCount} highlighted{" "}
        {errorCount === 1 ? "field" : "fields"} before {goal}.
      </Banner>
    );
  } else if (problem?.kind === "already-submitted") {
    banner = (
      <Banner ref={bannerRef}>
        This paper was already submitted somewhere else, such as another tab, so
        it can't be saved as a draft. Your text is still here. Choosing “
        {submitLabel}” will replace the submitted version with it.
      </Banner>
    );
  } else if (problem?.kind === "failed") {
    const { action, message } = problem;
    banner = (
      <Banner
        ref={bannerRef}
        action={
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="bg-card text-foreground"
            onClick={() => {
              // This button disappears, so leave focus on the one it stands for.
              (action === "draft"
                ? draftButtonRef
                : submitButtonRef
              ).current?.focus();
              void save(action);
            }}
          >
            Try again
          </Button>
        }
      >
        Your changes weren't saved, but everything you typed is still here.{" "}
        {message}
      </Banner>
    );
  }

  // The API can answer between the clicks of a double click, after the lock is
  // released, so also skip any click the browser counts as a repeat.
  const saveOnClick = (action: SaveAction) => (event: MouseEvent) => {
    if (event.detail <= 1) void save(action);
  };

  // Not `disabled`, which would drop keyboard focus each time a save starts.
  const saveButtonProps = {
    type: "button",
    "aria-disabled": isSaving,
    className:
      "h-9.5 px-4.5 text-[0.9375rem] aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
  } as const;

  return (
    <div className="max-w-250">
      <FormHeader submission={saved} />
      {banner}
      <form
        ref={formRef}
        noValidate
        aria-labelledby="form-heading"
        // Enter in a text field must not submit a paper, which can't be undone.
        onSubmit={(event) => event.preventDefault()}
        className="rounded-md border bg-card"
      >
        <div className="border-b px-9 pt-8 pb-6.5">
          <h1 id="form-heading" className="text-3xl font-bold">
            Research Object Submission Form
          </h1>
          <p className="mt-1.5 text-muted-foreground">
            Please fill out the form below to complete your submission. Fields
            marked * are required.
          </p>
        </div>
        <div className="px-9 pt-8 pb-7">
          {/* Locked while saving, so nothing typed can miss the save. */}
          <FieldGroup inert={isSaving} className="gap-7">
            <TypeField control={control} savedType={saved?.type} />
            <FormField
              id="title"
              label="Title"
              required
              error={errors.title?.message}
            >
              {(aria) => (
                <Input
                  {...register("title")}
                  {...aria}
                  className={inputClass}
                />
              )}
            </FormField>
            <CoAuthorFields form={form} />
            <DoiField
              input={register("doiSuffix")}
              error={errors.doiSuffix?.message}
              check={doiCheck}
            />
            <FormField
              id="abstract"
              label="Abstract"
              required
              error={errors.abstract?.message}
              // Trimmed, because that's what the schema counts.
              hint={`${abstract.trim().length}/${ABSTRACT_MAX} characters`}
            >
              {(aria) => (
                <Textarea
                  {...register("abstract")}
                  {...aria}
                  className="min-h-33 bg-card px-3.5 py-3 md:text-[0.9375rem]"
                />
              )}
            </FormField>
          </FieldGroup>
          {isSubmitting && (
            <SubmitChecklist
              control={control}
              isDoiTaken={doiCheck.status === "taken"}
            />
          )}
          <div className="mt-6 flex items-center justify-end gap-3.5">
            <SaveStatus
              isSaving={isSaving}
              hasChanges={isDirty}
              draftSavedAt={isDraft ? saved?.updatedAt : undefined}
              announceSaved={draftSaved}
            />
            {isDraft && (
              <Button
                {...saveButtonProps}
                ref={draftButtonRef}
                variant="outline"
                className={cn(saveButtonProps.className, "bg-card")}
                onClick={saveOnClick("draft")}
              >
                Save as draft
              </Button>
            )}
            <Button
              {...saveButtonProps}
              ref={submitButtonRef}
              onClick={saveOnClick("submit")}
            >
              {submitLabel}
            </Button>
          </div>
        </div>
      </form>
      {dialog}
    </div>
  );
}
