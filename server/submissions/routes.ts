import { Router } from "express";
import { z } from "zod";
import { doiAvailabilityQuerySchema, listQuerySchema } from "@shared/queries";
import type { Db } from "../db/client";
import { ApiError } from "../errors";
import {
  getSubmission,
  isDoiAvailable,
  listSubmissions,
  saveSubmission,
} from "./queries";

const idSchema = z.coerce.number().int().positive();

// No submission can have a malformed id, so it is "not found" rather than invalid input.
function parseId(value: string) {
  const id = idSchema.safeParse(value);
  if (!id.success) {
    throw new ApiError(404, "NOT_FOUND", "Submission not found");
  }
  return id.data;
}

export function submissionRoutes(db: Db) {
  const router = Router();

  router.get("/submissions", (req, res) => {
    res.json(listSubmissions(db, listQuerySchema.parse(req.query)));
  });

  router.get("/submissions/:id", (req, res) => {
    res.json(getSubmission(db, parseId(req.params.id)));
  });

  router.post("/submissions", (req, res) => {
    res.status(201).json(saveSubmission(db, req.body));
  });

  router.put("/submissions/:id", (req, res) => {
    res.json(saveSubmission(db, req.body, parseId(req.params.id)));
  });

  router.get("/doi-availability", (req, res) => {
    const { suffix, excludeId } = doiAvailabilityQuerySchema.parse(req.query);
    res.json({ available: isDoiAvailable(db, suffix, excludeId) });
  });

  return router;
}
