---
name: esp32-build-check
description: Compile main.ino with arduino-cli for the ESP32, then fix the errors it reports. Use after editing main.ino, or when asked whether the sketch builds.
---

# ESP32 build check

Compile, read the errors, fix, recompile until green.

## Steps

1. **Tooling.** Run `arduino-cli version`. If missing, tell the user to install it (`arduino-cli` package) and stop.
2. **Core and libraries.** Confirm `esp32:esp32` appears in `arduino-cli core list` and `ArduinoJson` (v7) in `arduino-cli lib list`. Install what is missing with `arduino-cli core install esp32:esp32` / `arduino-cli lib install ArduinoJson`.
3. **Stage the sketch.** `arduino-cli` needs the `.ino` inside a folder of the same name, and `main.ino` sits at the repo root. Copy it to `<scratchpad>/build/main/main.ino` and compile that copy; the repo layout stays as is.
4. **Compile.** `arduino-cli compile --fqbn esp32:esp32:esp32 <scratchpad>/build/main`. Use the FQBN from `.vscode/arduino-helper.json` when it holds one.
5. **Fix.** Group errors by root cause (one typo often cascades into many errors; fix the first error in file order, then recompile). Edit `main.ino` in the repo, never the staged copy, then return to step 3.
6. **Done** when compile exits 0. Report the flash/RAM summary line from the output and list each fix as `line: before -> after`.

## Rules

- Fix compile errors only. Logic problems (control thresholds, timing) go in the report as observations for the user.
- `ssid`, `senha` and `url` are intentionally blank placeholders; fill them with `""` in the staged copy only, when they block compilation, and leave the repo values for the user.
- ArduinoJson v7 API (`JsonDocument doc;`) is the target; keep it rather than downgrading to `StaticJsonDocument`.
