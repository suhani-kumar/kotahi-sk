import { createApp } from "./app";
import { createDb } from "./db/client";

const PORT = 3001;

createApp(createDb("local.db")).listen(PORT, () =>
  console.log(`API running on http://localhost:${PORT}`),
);
