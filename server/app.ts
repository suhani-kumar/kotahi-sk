import express from "express";
import { coAuthorRoutes } from "./coAuthors";
import type { Db } from "./db/client";
import { ApiError, errorHandler } from "./errors";
import { referenceRoutes } from "./reference";
import { submissionRoutes } from "./submissions/routes";

export function createApp(db: Db) {
  const app = express();

  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api", referenceRoutes(db));
  app.use("/api", submissionRoutes(db));
  app.use("/api", coAuthorRoutes(db));

  app.use("/api", () => {
    throw new ApiError(404, "NOT_FOUND", "Route not found");
  });
  app.use(errorHandler);

  return app;
}
