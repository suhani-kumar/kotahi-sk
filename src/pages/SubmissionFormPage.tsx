import { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BackLink } from "@/features/submissions/form/FormHeader";
import { SubmissionForm } from "@/features/submissions/form/SubmissionForm";
import { useSubmission } from "@/features/submissions/queries";
import { ApiRequestError } from "@/lib/api";

function LoadingForm() {
  return (
    <div className="max-w-250">
      <p role="status" className="sr-only">
        Loading submission
      </p>
      <BackLink />
      <div
        aria-hidden
        className="mt-15 flex flex-col gap-8 rounded-md border bg-card p-9"
      >
        <Skeleton className="h-9 w-120 bg-gray-200" />
        {["type", "title", "doi"].map((field) => (
          <Skeleton key={field} className="h-11 bg-gray-200" />
        ))}
        <Skeleton className="h-33 bg-gray-200" />
      </div>
    </div>
  );
}

/** Used by both the create and the edit route. */
export function SubmissionFormPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement>(null);

  // A paper first saved on this page keeps its form when the URL becomes its
  // edit URL, so nothing on screen reloads.
  const [created, setCreated] = useState<{ id: string; formKey: string }>();
  if (created && id !== created.id && location.key !== created.formKey) {
    setCreated(undefined);
  }
  const wasCreatedHere = created !== undefined && created.id === id;
  const { data, error, refetch } = useSubmission(
    wasCreatedHere ? undefined : id,
  );

  if (id === undefined || wasCreatedHere) {
    return (
      <SubmissionForm
        key={wasCreatedHere ? created.formKey : location.key}
        onCreated={(newId) => {
          setCreated({ id: String(newId), formKey: location.key });
          void navigate(`/submissions/${newId}/edit`, { replace: true });
        }}
      />
    );
  }

  if (data) return <SubmissionForm key={location.key} submission={data} />;

  let content = <LoadingForm />;
  if (error instanceof ApiRequestError && error.code === "NOT_FOUND") {
    content = (
      <>
        <h1 className="text-4xl font-bold text-primary">
          Submission not found
        </h1>
        <p className="mt-4 mb-6">
          There's no submission at this address. Check the link, or go back to
          your dashboard.
        </p>
        <Button asChild size="lg">
          <Link to="/">Go to dashboard</Link>
        </Button>
      </>
    );
  } else if (error) {
    content = (
      <>
        <div role="alert">
          <h1 className="text-4xl font-bold text-primary">
            This submission couldn't be loaded
          </h1>
          <p className="mt-4 mb-6">{error.message}</p>
        </div>
        <Button
          size="lg"
          onClick={() => {
            // Retry disappears when used, so give focus somewhere to go.
            contentRef.current?.focus();
            void refetch();
          }}
        >
          Retry
        </Button>
      </>
    );
  }

  return (
    <div ref={contentRef} tabIndex={-1}>
      {content}
    </div>
  );
}
