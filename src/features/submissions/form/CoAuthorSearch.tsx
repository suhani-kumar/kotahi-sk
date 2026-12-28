import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { type Control, useWatch } from "react-hook-form";
import type { CoAuthorSuggestion } from "@shared/api";
import { coAuthorSearchSchema } from "@shared/queries";
import { Input } from "@/components/ui/input";
import { useSettled } from "@/lib/useSettled";
import { cn } from "@/lib/utils";
import { useCoAuthorSuggestions } from "../queries";
import { FormField, inputClass } from "./FormField";
import type { FormValues } from "./formValues";

const SEARCH_DELAY_MS = 300;

/** Finds someone from an earlier paper, so their details needn't be retyped. */
export function CoAuthorSearch({
  id,
  control,
  onPick,
}: {
  id: string;
  control: Control<FormValues>;
  onPick: (person: CoAuthorSuggestion) => void;
}) {
  const [text, setText] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  // Kept by email, so it can't slide to someone else when the results change.
  const [activeEmail, setActiveEmail] = useState<string>();
  const activeRef = useRef<HTMLLIElement>(null);

  const parsed = coAuthorSearchSchema.safeParse({ search: text });
  const search = parsed.success ? parsed.data.search : "";
  const settled = useSettled(search, SEARCH_DELAY_MS);
  // Keyed by the text on screen, so late results for older text can't show.
  const { data, isError } = useCoAuthorSuggestions(
    search,
    search !== "" && search === settled,
  );

  const onThisPaper = new Set(
    useWatch({ control, name: "coAuthors" }).map(({ email }) =>
      email.trim().toLowerCase(),
    ),
  );
  const people = (data ?? []).filter(({ email }) => !onThisPaper.has(email));
  const showList = isOpen && people.length > 0;
  const activeIndex = people.findIndex(({ email }) => email === activeEmail);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeEmail]);

  let message: string | undefined;
  if (search === "") message = undefined;
  else if (data && data.length === 0) {
    message = "No matches. Enter their details below.";
  } else if (data && people.length === 0) {
    message = "Everyone who matches is already on this paper.";
  } else if (!data) {
    message = isError
      ? "Search isn't working right now. Enter their details below."
      : "Searching…";
  }

  function pick(person: CoAuthorSuggestion) {
    setText("");
    setIsOpen(false);
    onPick(person);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (people.length === 0) return;
      event.preventDefault();
      setIsOpen(true);
      const down = event.key === "ArrowDown";
      const next =
        activeIndex === -1
          ? down
            ? 0
            : people.length - 1
          : (activeIndex + (down ? 1 : -1) + people.length) % people.length;
      setActiveEmail(people[next].email);
    } else if (event.key === "Enter" && showList && activeIndex !== -1) {
      event.preventDefault();
      pick(people[activeIndex]);
    } else if (event.key === "Escape" && showList) {
      event.preventDefault();
      setIsOpen(false);
      setActiveEmail(undefined);
    }
  }

  return (
    <>
      <FormField id={id} label="Search existing authors" hint={message}>
        {(aria) => (
          <div className="relative">
            <Input
              {...aria}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showList}
              aria-controls={showList ? `${id}-list` : undefined}
              aria-activedescendant={
                showList && activeIndex !== -1
                  ? `${id}-option-${activeIndex}`
                  : undefined
              }
              value={text}
              placeholder="Name or email"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setText(event.target.value);
                setIsOpen(true);
                setActiveEmail(undefined);
              }}
              onKeyDown={onKeyDown}
              onBlur={() => setIsOpen(false)}
              className={inputClass}
            />
            {showList && (
              <ul
                id={`${id}-list`}
                role="listbox"
                aria-label="Existing authors"
                className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
                // Keeps focus in the box, whose blur would close the list
                // before the click arrives.
                onMouseDown={(event) => event.preventDefault()}
              >
                {people.map((person, index) => (
                  <li
                    key={person.email}
                    ref={index === activeIndex ? activeRef : undefined}
                    id={`${id}-option-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActiveEmail(person.email)}
                    onClick={() => pick(person)}
                    className={cn(
                      "cursor-pointer rounded-md px-2.5 py-1.5 wrap-anywhere",
                      index === activeIndex && "bg-accent",
                    )}
                  >
                    <span className="block text-[0.9375rem] font-medium">
                      {person.firstName} {person.lastName}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {person.email}
                      {person.affiliation && ` · ${person.affiliation}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </FormField>
      {/* Always present, so screen readers notice when it changes. */}
      <p role="status" className="sr-only">
        {showList
          ? `${people.length} ${people.length === 1 ? "person" : "people"} found. Use the arrow keys to choose.`
          : message}
      </p>
    </>
  );
}
