import { useEffect, useState } from "react";
import { formatTimeAgo } from "../format";

const REFRESH_MS = 30_000;

function DraftSaved({ value }: { value: string }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return <time dateTime={value}>Draft saved {formatTimeAgo(value, now)}</time>;
}

export function SaveStatus({
  isSaving,
  hasChanges,
  draftSavedAt,
  announceSaved,
}: {
  isSaving: boolean;
  hasChanges: boolean;
  /** When the draft was last saved. Leave out for new or submitted papers. */
  draftSavedAt: string | undefined;
  announceSaved: boolean;
}) {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        {isSaving ? (
          "Saving…"
        ) : hasChanges ? (
          "Unsaved changes"
        ) : draftSavedAt ? (
          // Keyed, so a new save starts from the current time.
          <DraftSaved key={draftSavedAt} value={draftSavedAt} />
        ) : null}
      </p>
      {/* Separate, so the passing minutes aren't read out. */}
      <p role="status" className="sr-only">
        {announceSaved && !isSaving && !hasChanges && "Draft saved"}
      </p>
    </>
  );
}
