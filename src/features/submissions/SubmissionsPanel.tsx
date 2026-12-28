import { type ReactNode, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { SubmissionListResponse } from "@shared/api";
import { Link, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type ListFilters, readListQuery, toSearchParams } from "./listParams";
import { Pagination } from "./Pagination";
import { useSubmissions } from "./queries";
import { SubmissionFilters } from "./SubmissionFilters";
import { SubmissionsTable } from "./SubmissionsTable";

function Message({
  title,
  children,
  action,
  role,
}: {
  title: string;
  children: ReactNode;
  action: ReactNode;
  role?: "alert";
}) {
  return (
    <div className="flex flex-col items-center px-7 py-16 text-center">
      <div role={role}>
        <h3 className="text-lg font-medium">{title}</h3>
        <p className="mt-1 mb-5 text-muted-foreground">{children}</p>
      </div>
      {action}
    </div>
  );
}

function summarize({ items, total, page, pageSize }: SubmissionListResponse) {
  const first = (page - 1) * pageSize + 1;
  const last = first + items.length - 1;
  return `Showing ${first}–${last} of ${total} ${total === 1 ? "submission" : "submissions"}`;
}

export function SubmissionsPanel() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const cardRef = useRef<HTMLElement>(null);
  const requested = readListQuery(searchParams);
  const { data, error, isPlaceholderData } = useSubmissions(requested);

  // The API may correct the page or drop an unknown filter, so show what it
  // used. Until it answers, show the request so controls don't jump back.
  const { page, ...filters } =
    data && !isPlaceholderData
      ? { ...data.filters, page: data.page }
      : requested;

  const showFilters = (next: ListFilters, options?: { replace: boolean }) =>
    setSearchParams(toSearchParams(next), options);

  // Retry and "Clear filters" disappear when used, so give focus somewhere to go.
  const focusCard = () => cardRef.current?.focus();

  const isFiltered =
    data && Object.values(data.filters).some((value) => value !== undefined);

  let content: ReactNode;
  let announcement = "";
  if (!data && error) {
    content = (
      <Message
        role="alert"
        title="Your submissions couldn't be loaded"
        action={
          <Button
            size="lg"
            onClick={() => {
              focusCard();
              // An outage also breaks the profile and status filter, so retry
              // everything on screen that failed.
              void queryClient.refetchQueries({
                type: "active",
                predicate: (query) => query.state.status === "error",
              });
            }}
          >
            Retry
          </Button>
        }
      >
        {error.message}
      </Message>
    );
  } else if (!data) {
    announcement = "Loading submissions";
    content = <SubmissionsTable />;
  } else if (data.total > 0) {
    const summary = summarize(data);
    announcement = summary;
    content = (
      <>
        <SubmissionsTable items={data.items} />
        <Pagination
          summary={summary}
          page={page}
          pageCount={data.pageCount}
          onPageChange={(next) =>
            setSearchParams(toSearchParams({ ...filters, page: next }))
          }
        />
      </>
    );
  } else if (isFiltered) {
    announcement = "No submissions match";
    content = (
      <Message
        title="No submissions match"
        action={
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              focusCard();
              showFilters({});
            }}
          >
            Clear filters
          </Button>
        }
      >
        Try a different title or change the filters.
      </Message>
    );
  } else {
    announcement = "No submissions yet";
    content = (
      <Message
        title="No submissions yet"
        action={
          <Button asChild size="lg">
            <Link to="/submissions/new">New submission</Link>
          </Button>
        }
      >
        Papers you start or submit will appear here.
      </Message>
    );
  }

  return (
    <>
      <SubmissionFilters filters={filters} onChange={showFilters} />
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <section
        ref={cardRef}
        tabIndex={-1}
        aria-labelledby="submissions-heading"
        aria-busy={isPlaceholderData || (!data && !error)}
        className="overflow-hidden rounded-md border bg-card"
      >
        <h2
          id="submissions-heading"
          className="border-b px-7 py-4 text-xl font-medium"
        >
          Your Submissions
        </h2>
        <div
          className={cn(
            "transition-opacity",
            isPlaceholderData && "opacity-60",
          )}
        >
          {content}
        </div>
      </section>
    </>
  );
}
