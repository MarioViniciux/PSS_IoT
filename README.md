# Simulador de Umidade do Solo

## Uso de IA
O Claude foi utilizado como apoio operacional no fluxo de desenvolvimento por meio das seguintes skills:
   - document-code: documentação de código em arquivos como server/server.js.
   - readme-project: estruturação e atualização da documentação do projeto.
   - esp32-build-check: verificação da compilação do código destinado ao ESP32.

## Visão geral

Simulador de um sistema de irrigação com três partes. Um ESP32 lê um potenciômetro que faz o papel do sensor de umidade do solo e liga ou desliga uma bomba por histerese. As leituras são enviadas por Wi-Fi a um servidor Node.js, e um painel web mostra os dados quase em tempo real.

```
ESP32 --POST JSON--> servidor (Express) <--GET /api/leituras-- painel (navegador)
```

## Estrutura do projeto

```
firmware/firmware.ino   Sketch do ESP32 (Arduino): leitura, bomba e envio
server/server.js        API Express e servidor do painel
server/package.json     Dependências e script de início
dashboard/              Painel estático (index.html, script.js, style.css)
```

## Hardware

| Componente    | GPIO | Função                                              |
|---------------|------|-----------------------------------------------------|
| Potenciômetro | 34   | Simula o sensor de umidade do solo (`SENSOR`)       |
| Bomba         | 2    | Saída digital que liga e desliga a bomba (`BOMBA`)  |

O ADC lê de 0 a 4095 (12 bits). O valor é convertido para um percentual de 0 a 100%.

## Firmware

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

## Servidor e API

O servidor usa Express e escuta em `0.0.0.0`, na porta da variável de ambiente `PORT` (padrão 3000). Assim, o ESP32 alcança o servidor pela rede local.

| Método | Rota             | Corpo                                          | Respostas                                  |
|--------|------------------|------------------------------------------------|--------------------------------------------|
| POST   | `/api/leituras`  | `{ device, umidade, bomba }` em JSON           | `201 { ok: true }` ou `400 { erro }`       |
| GET    | `/api/leituras`  | –                                              | `200` com a lista de leituras em JSON      |

- O POST valida os tipos: `device` é texto, `umidade` é número entre 0 e 100, `bomba` é booleano.
- Cada leitura guardada recebe `recebidoEm`, com data e hora em ISO 8601 (UTC).
- O servidor mantém no máximo `MAX_LEITURAS` (500) leituras em memória. Ao passar disso, descarta a mais antiga.
- O histórico é perdido quando o servidor reinicia.
- O GET devolve as leituras da mais antiga para a mais recente, ou uma lista vazia.

## Painel (dashboard)

O servidor entrega a pasta `dashboard/` na raiz, na mesma origem da API. Por isso o `fetch("/api/leituras")` do painel funciona sem CORS. Abra o painel pelo servidor, não como arquivo solto.

O painel consulta a API a cada `INTERVALO` (3 s) e mostra:

- cards com a umidade atual, o estado da bomba, o dispositivo e o total de leituras recebidas;
- um gráfico da umidade ao longo do tempo, com linhas tracejadas nos limites de 30% e 60%;
- uma tabela com as 20 últimas leituras.

Se o servidor não responder, o painel mostra "Sem conexão com o servidor".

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

Esses campos são um contrato: o firmware os envia, o servidor os valida e o painel os lê. Ao mudar um deles, mude nas três partes.

## Configuração

### Firmware

Preencha as constantes no início de `firmware/firmware.ino`:

```cpp
const char* ssid = "MinhaRede";
const char* senha = "minha-senha";
const char* url = "http://192.168.0.10:3000/api/leituras";
```

O firmware usa `WiFiClient` simples, então `url` deve começar com `http://`. O endereço é o IP, na rede local, do computador que roda o servidor. Não grave credenciais reais em repositórios públicos.

### Servidor

A porta padrão é 3000. Para mudar, defina `PORT`:

```sh
PORT=8080 node server.js
```

## Como executar

1. Inicie o servidor:

   ```sh
   cd server
   npm install
   node server.js
   ```

2. Abra o painel em `http://localhost:3000`.

3. Compile e grave o firmware. Requisitos:

   - core `esp32:esp32`;
   - biblioteca ArduinoJson v7.

   ```sh
   arduino-cli core install esp32:esp32
   arduino-cli lib install ArduinoJson
   arduino-cli compile --fqbn esp32:esp32:esp32 firmware
   arduino-cli upload --fqbn esp32:esp32:esp32 -p <porta> firmware
   ```

   A pasta `firmware` tem o mesmo nome do `.ino`, como o `arduino-cli` exige. Para verificar só o build, use a skill `esp32-build-check`.

## Limitações

- O histórico fica só em memória e some quando o servidor reinicia.
- Os limites de 30% e 60% existem duas vezes: nas constantes do firmware e no `dashboard/script.js`. Ao mudar um, mude o outro.
- O potenciômetro não precisa de calibração. Um sensor capacitivo real lê invertido (seco = valor alto) e precisaria de calibração.
