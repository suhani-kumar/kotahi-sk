---
name: pre-pr
description: Review the current branch before opening a pull request
disable-model-invocation: true
---

Review the diff between this branch and `main`. Do not edit any files.

1. Run `npm run lint`, `npm run typecheck` and `npm test`. Report failures first.
2. Read the diff and check:
   - **Correctness:** does it do what the task asked? Which edge cases are missed?
   - **Scope:** is anything changed that the task didn't need?
   - **Simplicity:** unused code, single-use abstractions, comments that restate the code.
   - **UX:** loading, empty and error states, keyboard use, labels, validation messages.
   - **Safety:** is input validated on the server as well as in the form?
3. List findings as **Must fix** or **Nit**, each with file, line, problem and suggested fix.
4. End with what I should test by hand in the browser.

If you find nothing serious, say so. Do not invent issues.
