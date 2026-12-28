import { useEffect, useRef, useState } from "react";
import { PlusIcon, SearchIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ListFilters } from "./listParams";
import { useSubmissionStatuses } from "./queries";

const SEARCH_DELAY_MS = 300;
// Radix Select doesn't allow an empty value.
const ANY = "any";

const updatedLabels: Record<NonNullable<ListFilters["updated"]>, string> = {
  week: "Past week",
  month: "Past month",
  "3months": "Past 3 months",
};
const updatedOptions = Object.entries(updatedLabels).map(([code, label]) => ({
  code: code as keyof typeof updatedLabels,
  label,
}));

function FilterSelect<Code extends string>({
  label,
  anyLabel,
  value,
  options,
  unavailableText,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: Code | undefined;
  options: { code: Code; label: string }[];
  /** Set when the options can't be shown, which disables the filter. */
  unavailableText?: string;
  onChange: (value: Code | undefined) => void;
}) {
  const selected = options.find(({ code }) => code === value);

  return (
    <Select
      value={selected?.code ?? ANY}
      disabled={unavailableText !== undefined}
      onValueChange={(next) =>
        onChange(options.find(({ code }) => code === next)?.code)
      }
    >
      <SelectTrigger
        aria-label={`Filter by ${label.toLowerCase()}`}
        className="gap-2.5 bg-card px-3.5 text-[0.9375rem] data-[size=default]:h-10.5"
      >
        <SelectValue>
          {label}: {unavailableText ?? selected?.label ?? anyLabel}
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        <SelectGroup>
          <SelectItem className="py-1.5" value={ANY}>
            {anyLabel}
          </SelectItem>
          {options.map((option) => (
            <SelectItem
              className="py-1.5"
              key={option.code}
              value={option.code}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function SubmissionFilters({
  filters,
  onChange,
}: {
  filters: ListFilters;
  onChange: (filters: ListFilters, options?: { replace: boolean }) => void;
}) {
  const location = useLocation();
  const statuses = useSubmissionStatuses();
  const appliedSearch = filters.q ?? "";
  const [text, setText] = useState(appliedSearch);
  const timer = useRef<number>(undefined);
  const searchIsNavigating = useRef(false);

  // Any navigation this box didn't cause, such as Back or "Clear filters",
  // replaces its text and cancels an update that hasn't been sent yet.
  useEffect(() => {
    if (searchIsNavigating.current) {
      // Typing may have continued since, so leave the text alone.
      searchIsNavigating.current = false;
      return;
    }
    clearTimeout(timer.current);
    setText(appliedSearch);
    // Only a new location should reset the text, not a new search value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function search(value: string) {
    setText(value);
    clearTimeout(timer.current);
    const q = value.trim();
    if (q === appliedSearch) return;
    timer.current = window.setTimeout(() => {
      searchIsNavigating.current = true;
      onChange(
        { ...filters, q },
        // Refining a search replaces it, so Back skips half-typed words.
        { replace: appliedSearch !== "" && q !== "" },
      );
    }, SEARCH_DELAY_MS);
  }

  function changeFilter(change: Partial<ListFilters>) {
    clearTimeout(timer.current);
    onChange({ ...filters, q: text.trim(), ...change });
  }

  return (
    <div className="mb-7 flex items-center gap-3.5">
      <div className="relative max-w-118 min-w-48 flex-1">
        <SearchIcon
          aria-hidden
          className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search by title"
          placeholder="Search by title"
          value={text}
          onChange={(event) => search(event.target.value)}
          className="h-10.5 bg-card pl-11 md:text-[0.9375rem]"
        />
      </div>
      <FilterSelect
        label="Status"
        anyLabel="All"
        value={filters.status}
        options={statuses.data ?? []}
        unavailableText={
          statuses.data
            ? undefined
            : statuses.isError
              ? "Unavailable"
              : "Loading…"
        }
        onChange={(status) => changeFilter({ status })}
      />
      <FilterSelect
        label="Updated"
        anyLabel="Any time"
        value={filters.updated}
        options={updatedOptions}
        onChange={(updated) => changeFilter({ updated })}
      />
      <Button asChild className="ml-auto h-9.5 px-5 text-[0.9375rem]">
        <Link to="/submissions/new">
          <PlusIcon aria-hidden />
          New submission
        </Link>
      </Button>
    </div>
  );
}
