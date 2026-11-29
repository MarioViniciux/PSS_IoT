# Simulador de Umidade do Solo

Firmware ESP32 (Arduino framework) in a single sketch, `main.ino`. A potentiometer on GPIO 34 simulates a soil-moisture sensor; a pump on GPIO 2 is switched by hysteresis; readings are POSTed as JSON over Wi-Fi.

## Conventions

- Identifiers, comments and Serial messages are in Portuguese; match that in new code.
- Timing uses `millis()` deadlines (`intervaloControle`, `intervaloEnvio`); `delay()` is reserved for the short ADC sample gaps.
- Control logic: pump turns on below `LIMITE_LIGAR` (30%) and off above `LIMITE_DESLIGAR` (60%); the gap between them is the hysteresis, keep `LIMITE_LIGAR < LIMITE_DESLIGAR`.
- JSON payload fields (`device`, `umidade`, `bomba`) are a contract with the receiving API; change them only together with the server.
- ArduinoJson v7 (`JsonDocument`, no capacity argument).

## Gotchas

- `ssid`, `senha` and `url` are credentials/endpoints supplied by the user. Leave them as the user has them, and never commit real values.
- `arduino-cli` requires the sketch folder name to equal the `.ino` name; the repo folder is `simuladorUmidadeSolo`, so builds run on a staged copy (see the `esp32-build-check` skill).
- ADC reads 0-4095 (12-bit); a real capacitive sensor reads inverted (dry = high) and needs calibration, the potentiometer does not.

## Build

Run the `esp32-build-check` skill after any edit to `main.ino`.
