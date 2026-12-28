import { useEffect, useState } from "react";

/** The latest value once it has stopped changing for `delayMs`. */
export function useSettled<T>(value: T, delayMs: number) {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
