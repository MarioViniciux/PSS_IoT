# Simulador de Umidade do Solo

Irrigation simulator in three parts; data flows ESP32 → server → dashboard.

- `firmware/firmware.ino`: ESP32 (Arduino framework), single sketch. A potentiometer on GPIO 34 simulates a soil-moisture sensor; a pump on GPIO 2 is switched by hysteresis; readings are POSTed as JSON over Wi-Fi.
- `server/server.js`: Node.js + Express 5. `POST /api/leituras` validates and stores readings in memory (last `MAX_LEITURAS`, lost on restart); `GET /api/leituras` returns them; serves `dashboard/` as static files on the same origin.
- `dashboard/`: static HTML/CSS/JS (no build). Polls `/api/leituras` every `INTERVALO` (3 s) and draws cards, a canvas chart and a table.

## Conventions

- Identifiers, comments and Serial messages are in Portuguese; match that in new code.
- Firmware timing uses `millis()` deadlines (`intervaloControle`, `intervaloEnvio`); `delay()` is reserved for the short ADC sample gaps.
- Control logic: pump turns on below `LIMITE_LIGAR` (30%) and off above `LIMITE_DESLIGAR` (60%); the gap between them is the hysteresis, keep `LIMITE_LIGAR < LIMITE_DESLIGAR`.
- The JSON payload fields (`device`, `umidade`, `bomba`) are a contract across all three parts: the firmware sends them, `server.js` validates types and the 0-100 range, the dashboard reads them. Change them in all three together.
- ArduinoJson v7 (`JsonDocument`, no capacity argument).
- Server and dashboard use plain CommonJS / vanilla JS; do not add a framework or build step without being asked.

## Gotchas

- `ssid`, `senha` and `url` in the firmware are credentials/endpoints supplied by the user. Leave them as the user has them, and never commit real values.
- The firmware posts with a plain `WiFiClient`, so `url` must be `http://<LAN IP of the server>:3000/api/leituras`; `https://` will not work. The server listens on `0.0.0.0` (env `PORT`, default 3000) so the ESP32 can reach it.
- `LIMITE_LIGAR`/`LIMITE_DESLIGAR` (30/60) are duplicated in `dashboard/script.js` for the chart lines; keep both in sync.
- ADC reads 0-4095 (12-bit); a real capacitive sensor reads inverted (dry = high) and needs calibration, the potentiometer does not.
- `.vscode/` (including its `build/` output) and `node_modules/` are gitignored.

## Commands

- Server: `cd server && npm install && node server.js` (no `start` script yet); dashboard at `http://localhost:3000`.
- Firmware build: run the `esp32-build-check` skill after any edit to `firmware/`.
- README: run the `readme-project` skill after changes to pins, thresholds, payload, routes or the dashboard.
