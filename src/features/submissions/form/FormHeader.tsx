import { ChevronLeftIcon } from "lucide-react";
import { Link } from "react-router";
import type { SubmissionDetail } from "@shared/api";
import { formatDateTime } from "../format";
import { StatusTag } from "../StatusTag";

// A new paper has no row in the database to read its status from.
const unsaved = { code: "UNSUBMITTED", label: "Unsubmitted" };

export function BackLink() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 rounded-sm font-medium text-primary hover:underline"
    >
      <ChevronLeftIcon aria-hidden className="size-4.5" />
      Back to dashboard
    </Link>
  );
}

export function FormHeader({ submission }: { submission?: SubmissionDetail }) {
  return (
    <div className="mb-5.5 flex flex-col items-start gap-4">
      <BackLink />
      <div className="flex items-center gap-4.5">
        {submission && (
          <>
            <p className="text-lg font-medium whitespace-nowrap text-primary">
              Version {submission.version}
            </p>
            <p className="text-muted-foreground">
              Last updated:{" "}
              <time dateTime={submission.updatedAt}>
                {formatDateTime(submission.updatedAt)}
              </time>
            </p>
          </>
        )}
        <StatusTag status={submission?.status ?? unsaved} />
      </div>
    </div>
  );
}
