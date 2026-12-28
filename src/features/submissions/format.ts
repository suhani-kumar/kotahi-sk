const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
});

/** Formats in local time, for example "Nov 28, 2026 at 04:12 PM". */
export function formatDateTime(iso: string) {
  const date = new Date(iso);
  return `${dateFormat.format(date)} at ${timeFormat.format(date)}`;
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Page numbers to show, with null for a gap. Never more than 7 entries. */
export function pageNumbers(page: number, pageCount: number) {
  if (pageCount <= 7) return range(1, pageCount);
  if (page <= 4) return [...range(1, 5), null, pageCount];
  if (page >= pageCount - 3) {
    return [1, null, ...range(pageCount - 4, pageCount)];
  }
  return [1, null, page - 1, page, page + 1, null, pageCount];
}
