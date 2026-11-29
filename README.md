# Simulador de Umidade do Solo

## Visão geral

Firmware para ESP32 que simula um sistema de irrigação. Um potenciômetro faz o papel do sensor de umidade do solo. Uma bomba é ligada e desligada por histerese. As leituras são enviadas por Wi-Fi em um POST com JSON.

## Hardware

| Componente    | GPIO | Função                                              |
|---------------|------|-----------------------------------------------------|
| Potenciômetro | 34   | Simula o sensor de umidade do solo (`SENSOR`)       |
| Bomba         | 2    | Saída digital que liga e desliga a bomba (`BOMBA`)  |

O ADC lê de 0 a 4095 (12 bits). O valor é convertido para um percentual de 0 a 100%.

## Como funciona

### Ciclo de controle

A cada `intervaloControle` (1000 ms), o firmware:

1. Lê o potenciômetro `amostras` (10) vezes, com pausa de 2 ms entre as leituras.
2. Calcula a média e converte para percentual de umidade.
3. Aplica a histerese na bomba:
   - liga quando a umidade fica abaixo de `LIMITE_LIGAR` (30%);
   - desliga quando a umidade fica acima de `LIMITE_DESLIGAR` (60%);
   - entre os dois limites, a bomba mantém o estado atual.
4. Mostra a umidade e o estado da bomba na Serial (115200 baud).

### Ciclo de envio

A cada `intervaloEnvio` (5000 ms), o firmware envia a leitura atual com POST em JSON para `url`.

- Se a leitura for inválida (`NAN`), o envio é cancelado.
- Se o Wi-Fi estiver desconectado, o firmware tenta reconectar e pula o envio.
- A requisição tem timeout de `timeoutHttp` (5000 ms).
- Status HTTP de 200 a 299 conta como sucesso.

Na partida, o firmware tenta conectar ao Wi-Fi por até `timeoutWifi` (20000 ms).

## Payload

```json
{
  "device": "esp32",
  "umidade": 45.3,
  "bomba": false
}
```

- `device`: identificador fixo do dispositivo.
- `umidade`: percentual com uma casa decimal.
- `bomba`: `true` quando a bomba está ligada.

## Configuração

Preencha as constantes no início de `main.ino`:

```cpp
const char* ssid = "MinhaRede";
const char* senha = "minha-senha";
const char* url = "https://exemplo.com/api/leituras";
```

## Compilar e gravar

Requisitos:

- core `esp32:esp32`;
- biblioteca ArduinoJson v7.

```sh
arduino-cli core install esp32:esp32
arduino-cli lib install ArduinoJson
```

O `arduino-cli` exige que a pasta do sketch tenha o mesmo nome do `.ino`. Para verificar o build, use a skill `esp32-build-check`, que compila uma cópia em uma pasta temporária:

```sh
arduino-cli compile --fqbn esp32:esp32:esp32 <pasta>/main
arduino-cli upload --fqbn esp32:esp32:esp32 -p <porta> <pasta>/main
```
