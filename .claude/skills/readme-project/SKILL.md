---
name: readme-project
description: Write or update README.md in Brazilian Portuguese from the code in main.ino. Use when asked for documentation, a README or a project explanation, or after changes to pins, thresholds, intervals or the payload.
---

# Document the project

Generate `README.md` in Brazilian Portuguese (pt-BR), with the code as the source of truth. Every fact in the document comes from `main.ino`.

## Steps

1. **Read** all of `main.ino` and the current `README.md`. When the README already has content, update its existing sections rather than rewriting it.
2. **Extract the facts**: pins, thresholds, intervals and timeouts, sample count, JSON fields, included libraries.
3. **Write the sections** in this order, with these Portuguese headings:
   - **Visão geral**: what the simulator does, in two or three sentences.
   - **Hardware**: pinout table (componente, GPIO, função), noting that the potentiometer simulates the soil-moisture sensor.
   - **Como funciona**: control cycle (averaged sampling, pump hysteresis) and send cycle (JSON POST), using the real constant values.
   - **Payload**: example JSON with the fields sent.
   - **Configuração**: where to fill in `ssid`, `senha` and `url`, using fictitious values (`"MinhaRede"`, `"https://exemplo.com/api/leituras"`).
   - **Compilar e gravar**: libraries (ESP32 core, ArduinoJson v7) and the `arduino-cli` command; point to the `esp32-build-check` skill for the build.
4. **Verify**: every constant cited in the README has the same value in `main.ino`, and every behavioural constant in the code appears in the README. Fix mismatches until none remain.

## Rules

- The README text is Brazilian Portuguese: short sentences, English only for proper technical names (GPIO, JSON, POST, Wi-Fi).
- Variable and function names stay as in the code, in backticks.
- Agent-facing conventions and gotchas live in `AGENTS.md`; the README addresses people using the project and does not repeat them.
- Real credentials never appear in the document.
