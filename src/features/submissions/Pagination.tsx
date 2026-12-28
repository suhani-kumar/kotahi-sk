import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageNumbers } from "./format";

function StepButton({
  label,
  icon: Icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: typeof ChevronLeftIcon;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label={label}
      // Not `disabled`, which would drop keyboard focus on reaching the last page.
      aria-disabled={disabled}
      className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
      onClick={() => {
        if (!disabled) onClick();
      }}
    >
      <Icon aria-hidden />
    </Button>
  );
}

export function Pagination({
  summary,
  page,
  pageCount,
  onPageChange,
}: {
  summary: string;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between border-t px-7 py-3.5">
      <p className="text-muted-foreground">{summary}</p>
      <nav aria-label="Submission pages" className="flex items-center gap-2">
        <StepButton
          label="Previous page"
          icon={ChevronLeftIcon}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        />
        {pageNumbers(page, pageCount).map((number, index) =>
          number === null ? (
            <span key={`gap-${index}`} aria-hidden>
              …
            </span>
          ) : (
            <Button
              key={number}
              variant={number === page ? "default" : "ghost"}
              className="h-9 min-w-9"
              aria-label={`Page ${number}`}
              aria-current={number === page ? "page" : undefined}
              onClick={() => {
                if (number !== page) onPageChange(number);
              }}
            >
              {number}
            </Button>
          ),
        )}
        <StepButton
          label="Next page"
          icon={ChevronRightIcon}
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        />
      </nav>
    </div>
  );
}
