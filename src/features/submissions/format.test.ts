import { describe, expect, it } from "vitest";
import { formatDateTime, formatTimeAgo, pageNumbers } from "./format";

describe("formatDateTime", () => {
  // Built from local parts, so the test passes in any time zone.
  it.each([
    [new Date(2026, 10, 28, 16, 12), "Nov 28, 2026 at 04:12 PM"],
    [new Date(2026, 9, 2, 9, 5), "Oct 2, 2026 at 09:05 AM"],
    [new Date(2026, 0, 1, 0, 0), "Jan 1, 2026 at 12:00 AM"],
    [new Date(2026, 0, 1, 12, 0), "Jan 1, 2026 at 12:00 PM"],
  ])("formats %s", (date, expected) => {
    // Some versions of Intl put a narrow no-break space before AM and PM.
    const formatted = formatDateTime(date.toISOString()).replace(/\s/g, " ");
    expect(formatted).toBe(expected);
  });
});

describe("formatTimeAgo", () => {
  const now = new Date(2026, 10, 30, 12, 0);

  it.each([
    // The server's clock can be slightly ahead of the browser's.
    [new Date(2026, 10, 30, 12, 1), "just now"],
    [new Date(2026, 10, 30, 11, 59, 1), "just now"],
    [new Date(2026, 10, 30, 11, 59), "1 minute ago"],
    [new Date(2026, 10, 30, 11, 58), "2 minutes ago"],
    [new Date(2026, 10, 30, 9, 30), "2 hours ago"],
    [new Date(2026, 10, 29, 12, 0), "1 day ago"],
    [new Date(2026, 10, 20, 12, 0), "on Nov 20, 2026"],
  ])("formats %s", (date, expected) => {
    expect(formatTimeAgo(date.toISOString(), now)).toBe(expected);
  });
});

describe("pageNumbers", () => {
  it.each([
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [4, 8, [1, 2, 3, 4, 5, null, 8]],
    [5, 8, [1, null, 4, 5, 6, 7, 8]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
    [20, 20, [1, null, 16, 17, 18, 19, 20]],
  ])("page %i of %i", (page, pageCount, expected) => {
    expect(pageNumbers(page, pageCount)).toEqual(expected);
  });
});
