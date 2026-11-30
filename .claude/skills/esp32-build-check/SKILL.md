---
name: esp32-build-check
description: Compile firmware/firmware.ino with arduino-cli for the ESP32, then fix the errors it reports. Use after editing anything in firmware/, or when asked whether the firmware builds.
---

# ESP32 build check

Compile, read the errors, fix, recompile until green.

## Steps

1. **Tooling.** Run `arduino-cli version`. If missing, tell the user to install it (`arduino-cli` package) and stop.
2. **Core and libraries.** Confirm `esp32:esp32` appears in `arduino-cli core list` and `ArduinoJson` (v7) in `arduino-cli lib list`. Install what is missing with `arduino-cli core install esp32:esp32` / `arduino-cli lib install ArduinoJson`.
3. **Compile in place.** The sketch folder `firmware/` and the file `firmware.ino` share a name, which is what `arduino-cli` requires, so no staging copy is needed. Send build output to the scratchpad so the repo stays clean: `arduino-cli compile --fqbn esp32:esp32:esp32 --build-path <scratchpad>/build firmware`. Use the FQBN from `.vscode/arduino-helper.json` when it holds one. Run from the repo root.
4. **Fix.** Group errors by root cause (one typo often cascades into many errors; fix the first error in file order, then recompile). Edit `firmware/firmware.ino`, then return to step 3.
5. **Check the folder name.** If the compile fails with an error about the sketch name not matching the folder, the `.ino` or the folder was renamed; restore the match (or stage a copy as `<scratchpad>/build/<name>/<name>.ino`) and mention it in the report.
6. **Done** when compile exits 0. Report the flash/RAM summary line from the output and list each fix as `line: before -> after`.

## Rules

- Scope is `firmware/` only; the Node server and dashboard have no build step.
- Fix compile errors only. Logic problems (control thresholds, timing) go in the report as observations for the user.
- `ssid`, `senha` and `url` are intentionally blank placeholders; they do not block compilation as they are, so leave them untouched; never write real values into the repo.
- ArduinoJson v7 API (`JsonDocument doc;`) is the target; keep it rather than downgrading to `StaticJsonDocument`.
