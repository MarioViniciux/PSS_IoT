---
name: document-code
description: Add Portuguese comments and function docs to one source file you name, e.g. /document-code main.ino.
disable-model-invocation: true
argument-hint: <file path>
---

# Document code

Document the single file given in `$ARGUMENTS`, in Brazilian Portuguese (pt-BR). Without an argument, ask which file and stop.

## Steps

1. **Read** the whole file. Missing or ambiguous path: list the matching files and ask.
2. **Map the file**: every function, global constant and global state variable.
3. **Add a documentation comment** above every function: one line of purpose, then only what the signature does not say (units, valid ranges, return meaning such as "percentual de 0 a 100", side effects such as pin writes or Serial output, what happens on invalid input like `NaN`).
4. **Add a short comment** to each constant and global whose purpose or unit is not obvious from its name (thresholds in %, intervals in ms, pin numbers).
5. **Add inline comments** only where the logic carries a reason: hysteresis, averaging, timeouts, non-blocking `millis()` checks.
6. **Verify**: every function has a doc comment, no code line changed, and each comment matches what the code does. Diff the file to confirm only comment lines were added.

## Rules

- Comments are pt-BR, matching the Portuguese identifiers; keep them in `//` style.
- Code stays byte-for-byte as it was, including bugs and typos; report any you notice in the final message and leave them untouched.
- Comment the why and the units; the line-by-line what is already readable in the code.
- Keep existing comments that are still accurate; correct the ones that are stale.
