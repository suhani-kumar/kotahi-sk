import { sql } from "drizzle-orm";
import {
  check,
  integer,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";

export const submissionStatuses = sqliteTable("submission_statuses", {
  code: text("code").primaryKey(),
  label: text("label").notNull().unique(),
  sortOrder: integer("sort_order").notNull(),
});

export const researchObjectTypes = sqliteTable("research_object_types", {
  code: text("code").primaryKey(),
  label: text("label").notNull().unique(),
  sortOrder: integer("sort_order").notNull(),
});

export const submissions = sqliteTable(
  "submissions",
  {
    id: integer("id").primaryKey(),
    typeCode: text("type_code").references(() => researchObjectTypes.code, {
      onDelete: "restrict",
    }),
    title: text("title"),
    doiSuffix: text("doi_suffix").unique(),
    abstract: text("abstract"),
    statusCode: text("status_code")
      .notNull()
      .default("UNSUBMITTED")
      .references(() => submissionStatuses.code, { onDelete: "restrict" }),
    version: integer("version").notNull().default(1),
    // ISO 8601 UTC strings, so they sort and compare correctly as text.
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    // Blank must be null: a second '' would break the unique constraint.
    check("submissions_doi_suffix_not_empty", sql`${table.doiSuffix} <> ''`),
  ],
);

export const coAuthors = sqliteTable(
  "co_authors",
  {
    id: integer("id").primaryKey(),
    submissionId: integer("submission_id")
      .notNull()
      .references(() => submissions.id, { onDelete: "cascade" }),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    affiliation: text("affiliation"),
  },
  (table) => [unique().on(table.submissionId, table.email)],
);

export const profile = sqliteTable(
  "profile",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    role: text("role").notNull(),
  },
  (table) => [check("profile_single_row", sql`${table.id} = 1`)],
);
