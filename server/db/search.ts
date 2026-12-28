import { sql, type SQLWrapper } from "drizzle-orm";

/** Case-insensitive match. Unlike LIKE, instr treats % and _ as plain text. */
export function containsText(value: SQLWrapper, search: string) {
  return sql`instr(lower_unicode(${value}), ${search.toLowerCase()}) > 0`;
}
