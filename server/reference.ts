import { Router } from "express";
import type { CodeLabel, Profile } from "@shared/api";
import type { Db } from "./db/client";
import { profile, researchObjectTypes, submissionStatuses } from "./db/schema";
import { ApiError } from "./errors";

export function referenceRoutes(db: Db) {
  const router = Router();

  router.get("/submission-statuses", (_req, res) => {
    const statuses: CodeLabel[] = db
      .select({
        code: submissionStatuses.code,
        label: submissionStatuses.label,
      })
      .from(submissionStatuses)
      .orderBy(submissionStatuses.sortOrder)
      .all();
    res.json(statuses);
  });

  router.get("/research-object-types", (_req, res) => {
    const types: CodeLabel[] = db
      .select({
        code: researchObjectTypes.code,
        label: researchObjectTypes.label,
      })
      .from(researchObjectTypes)
      .orderBy(researchObjectTypes.sortOrder)
      .all();
    res.json(types);
  });

  router.get("/me", (_req, res) => {
    const me: Profile | undefined = db
      .select({ name: profile.name, role: profile.role })
      .from(profile)
      .get();
    if (!me) throw new ApiError(404, "NOT_FOUND", "Profile not found");
    res.json(me);
  });

  return router;
}
