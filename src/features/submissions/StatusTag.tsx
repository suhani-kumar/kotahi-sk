import type { CodeLabel } from "@shared/api";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const colors: Record<string, string> = {
  UNSUBMITTED: "bg-status-unsubmitted text-status-unsubmitted-foreground",
  SUBMITTED: "bg-status-submitted text-status-submitted-foreground",
  UNDER_REVIEW: "bg-status-under-review text-status-under-review-foreground",
  REVISE: "bg-status-revise text-status-revise-foreground",
  PUBLISHED: "bg-status-published text-status-published-foreground",
};

export function StatusTag({ status }: { status: CodeLabel }) {
  return (
    <Badge
      variant="secondary"
      // Statuses live in the database, so a new one may have no color here yet.
      className={cn("h-6.5 rounded-sm px-2.5 text-sm", colors[status.code])}
    >
      {status.label}
    </Badge>
  );
}
