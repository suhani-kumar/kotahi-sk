import express from "express";

const PORT = 3001;
const app = express();

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
