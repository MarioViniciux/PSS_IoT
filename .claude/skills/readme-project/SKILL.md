---
name: readme-project
description: Write or update README.md in Brazilian Portuguese for the whole simuladorUmidadeSolo project (ESP32 firmware, Express server, web dashboard), using the code as the source of truth. Use when asked for documentation, a README or a project explanation, or after changes to pins, thresholds, intervals, the JSON payload, API routes, server settings or the dashboard.
---

# Document the project

Generate `README.md` in Brazilian Portuguese (pt-BR) for the whole system: a person reading it should understand how the three parts fit together and be able to run them. The code is the source of truth; every fact in the README comes from a file listed below, never from memory or from the old README.

## Project map

Data flows one way: **ESP32 → server → dashboard**.

| Part | Path | Source of truth for |
|------|------|---------------------|
| Firmware (ESP32, Arduino) | `firmware/firmware.ino` | pins, thresholds, intervals, timeouts, sample count, payload fields, libraries |
| Server (Node.js, Express) | `server/server.js`, `server/package.json` | routes, validation, `MAX_LEITURAS`, `PORT`, dependencies |
| Dashboard (static HTML/CSS/JS) | `dashboard/index.html`, `dashboard/script.js` | what is shown, polling interval, thresholds drawn on the chart |

The server serves `dashboard/` as static files on the same origin as the API, so the dashboard's `fetch("/api/leituras")` needs no CORS setup. Say this in the README; it explains why the dashboard is opened through the server and not as a loose file.

## Steps

1. **Read** every source file in the table and the current `README.md`. Check `ls` for new files or folders first: if a part was added or renamed, update the map above as part of the task.
2. **Extract the facts**, per part:
   - firmware: pins, `LIMITE_LIGAR`/`LIMITE_DESLIGAR`, `intervaloControle`, `intervaloEnvio`, `timeoutWifi`, `timeoutHttp`, `amostras`, JSON fields, included libraries, Serial baud rate;
   - server: routes with method, success and error status codes, accepted body, `MAX_LEITURAS`, default `PORT`, listening address, whether data persists;
   - dashboard: polling interval (`INTERVALO`), cards and table shown, how many rows the table keeps, the limits drawn on the chart.
3. **Write the sections** in this order, with these Portuguese headings. Update existing sections in place when the README already has them, keeping wording that is still correct.
   - **Visão geral**: what the system does in two or three sentences, plus a small text diagram of the flow (ESP32 → servidor → painel).
   - **Estrutura do projeto**: tree of the three folders with one line each.
   - **Hardware**: pinout table (componente, GPIO, função), noting that the potentiometer simulates the soil-moisture sensor.
   - **Firmware**: control cycle (averaged sampling, pump hysteresis) and send cycle (JSON POST, Wi-Fi reconnect, timeouts), using the real constant values.
   - **Servidor e API**: the routes as a table (método, rota, corpo, respostas), the validation rules, the in-memory buffer limit, and that history is lost when the server restarts.
   - **Painel (dashboard)**: what it shows and how it refreshes.
   - **Payload**: example JSON with the fields sent by the firmware. State that these fields are a contract: firmware, server validation and dashboard all depend on them.
   - **Configuração**: `ssid`, `senha` and `url` in the firmware, and `PORT` in the server, with fictitious values (`"MinhaRede"`, `"minha-senha"`). Build the example `url` from the code: if the firmware uses a plain `WiFiClient`, the scheme is `http://`, and the host is the computer's LAN IP running the server, e.g. `"http://192.168.0.10:3000/api/leituras"`. An `https://` example would mislead.
   - **Como executar**: in order, (1) start the server (`npm install`, then the command that actually works given `package.json` scripts), (2) open the dashboard in the browser through the server, (3) build and flash the firmware. Include `arduino-cli` requirements (core `esp32:esp32`, library ArduinoJson v7) and the commands.
   - **Limitações**: only what the code shows, e.g. in-memory history, thresholds duplicated in firmware and dashboard.
4. **Verify**. Run the checks, do not eyeball them:
   - grep each constant and number cited in the README in its source file and confirm the same value;
   - in the other direction, list the constants and routes in the code and confirm each behavioural one appears in the README;
   - confirm every path and command in the README exists (`ls`, `package.json` scripts, `.ino` name);
   - confirm the thresholds in `dashboard/script.js` equal those in the firmware; when they differ, document the real values of each and report the mismatch in the final message.
   Fix mismatches until none remain.

## Rules

- The README text is Brazilian Portuguese: short sentences, English only for proper technical names (GPIO, JSON, POST, Wi-Fi, Express).
- Variable, function and route names stay as in the code, in backticks.
- The thresholds exist twice (firmware constants and dashboard chart lines). Say so in the README so that a reader changing one knows to change the other.
- Agent-facing conventions and gotchas live in `AGENTS.md`; the README addresses people using the project and does not repeat them.
- Real credentials, IPs and Wi-Fi names never appear in the document.
- Document what exists. Do not invent features, scripts or deployment steps the code does not have; if something is missing (for example no `start` script), write the command that works today.
- Bugs or oddities noticed while reading the code (typos in identifiers, stale references in other skills or `AGENTS.md`) are reported in the final message, not fixed as part of this task.
