import { and, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import { Router } from "express";
import type { CoAuthorSuggestion } from "@shared/api";
import { coAuthorSearchSchema } from "@shared/queries";
import type { Db } from "./db/client";
import { coAuthors, submissions } from "./db/schema";
import { containsText } from "./db/search";

const MAX_RESULTS = 8;

export function coAuthorRoutes(db: Db) {
  const router = Router();

  router.get("/co-authors", (req, res) => {
    const { search } = coAuthorSearchSchema.parse(req.query);

    // Rank before matching, so an old name can't bring back outdated details.
    const people = db
      .select({
        // Typed as string because the where clause below removes nulls.
        firstName: sql<string>`${coAuthors.firstName}`.as("first_name"),
        lastName: sql<string>`${coAuthors.lastName}`.as("last_name"),
        email: sql<string>`${coAuthors.email}`.as("email"),
        affiliation: coAuthors.affiliation,
        coAuthorId: coAuthors.id,
        submissionId: coAuthors.submissionId,
        updatedAt: submissions.updatedAt,
        recency: sql<number>`row_number() over (
          partition by ${coAuthors.email}
          order by ${submissions.updatedAt} desc, ${submissions.id} desc
        )`.as("recency"),
      })
      .from(coAuthors)
      .innerJoin(submissions, eq(coAuthors.submissionId, submissions.id))
      .where(
        and(
          isNotNull(coAuthors.firstName),
          isNotNull(coAuthors.lastName),
          isNotNull(coAuthors.email),
        ),
      )
      .as("people");

    const suggestions: CoAuthorSuggestion[] = db
      .select({
        firstName: people.firstName,
        lastName: people.lastName,
        email: people.email,
        affiliation: people.affiliation,
      })
      .from(people)
      .where(
        and(
          eq(people.recency, 1),
          or(
            // The full name also covers first name and last name on their own.
            containsText(
              sql`${people.firstName} || ' ' || ${people.lastName}`,
              search,
            ),
            containsText(people.email, search),
          ),
        ),
      )
      .orderBy(
        desc(people.updatedAt),
        desc(people.submissionId),
        people.coAuthorId,
      )
      .limit(MAX_RESULTS)
      .all();
    res.json(suggestions);
  });

  return router;
}
