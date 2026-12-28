import { useCallback, useEffect, useRef } from "react";
import { useBlocker } from "react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Asks before unsaved changes are lost. Render the returned dialog. */
export function useLeaveWarning(hasChanges: boolean) {
  const shouldWarn = useRef(hasChanges);
  useEffect(() => {
    shouldWarn.current = hasChanges;
  }, [hasChanges]);

  // Covers links and the Back button.
  const blocker = useBlocker(useCallback(() => shouldWarn.current, []));

  // Covers refreshing, closing the tab and typing a new address.
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (shouldWarn.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);

  // Lets a save navigate straight away, before React has rendered again.
  const allowLeaving = useCallback(() => {
    shouldWarn.current = false;
  }, []);

  const dialog = (
    // No onOpenChange: it also fires for "Leave", and would cancel leaving.
    <AlertDialog open={blocker.state === "blocked"}>
      <AlertDialogContent onEscapeKeyDown={() => blocker.reset?.()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>
            Your latest changes haven't been saved and will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => blocker.reset?.()}>
            Keep editing
          </AlertDialogCancel>
          <AlertDialogAction onClick={() => blocker.proceed?.()}>
            Leave
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { dialog, allowLeaving };
}
