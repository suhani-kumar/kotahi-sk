// Formats and lints the file Claude just edited. Exit code 2 sends lint errors back to Claude.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const file = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path ?? "";
if (!/\.(ts|tsx)$/.test(file)) process.exit(0);

const root = path.resolve(import.meta.dirname, "../..");
const run = (script, ...args) =>
  spawnSync(
    process.execPath,
    [path.join(root, "node_modules", script), ...args],
    {
      cwd: root,
      encoding: "utf8",
    },
  );

run("prettier/bin/prettier.cjs", "--write", file);
const lint = run("oxlint/bin/oxlint", file);

if (lint.status !== 0) {
  console.error(lint.stdout + lint.stderr);
  process.exit(2);
}
