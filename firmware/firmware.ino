#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// Credenciais e endpoint informados pelo usuário.
const char* ssid = "";   // Nome da rede Wi-Fi
const char* senha = "";  // Senha da rede Wi-Fi
const char* url = "";    // Endpoint da API que recebe as leituras (POST)

const int SENSOR = 34; // GPIO do potenciômetro que simula o sensor de umidade (ADC)
const int BOMBA = 2;   // GPIO de saída que aciona a bomba

// Histerese da bomba, em % de umidade. Manter LIMITE_LIGAR < LIMITE_DESLIGAR.
const float LIMITE_LIGAR = 30.0;    // Liga a bomba abaixo deste valor
const float LIMITE_DESLIGAR = 60.0; // Desliga a bomba acima deste valor

const unsigned long intervaloControle = 1000; // Período do ciclo de leitura/controle (ms)
const unsigned long intervaloEnvio = 5000;    // Período do envio ao servidor (ms)
const unsigned long timeoutWifi = 20000;      // Tempo máximo para conectar ao Wi-Fi (ms)
const uint16_t timeoutHttp = 5000;            // Timeout da requisição HTTP (ms)

const int amostras = 10; // Leituras do ADC por média, para reduzir ruído

unsigned long ultimoContole = 0; // millis() do último ciclo de controle
unsigned long ultimoEnvio = 0;   // millis() do último envio
bool bombaLigada = false;        // Estado atual da bomba (mantido entre ciclos pela histerese)
float umidadeAtual = NAN;        // Última umidade lida (%); NAN até a primeira leitura

// Lê o potenciômetro e devolve a umidade simulada.
// Retorna: percentual de 0 a 100, a partir da média de `amostras` leituras
// do ADC de 12 bits (0-4095). Bloqueia por cerca de amostras * 2 ms.
float lerPotenciometro() {
    long soma = 0;

    // Média de várias leituras; a pausa curta deixa o ADC estabilizar.
    for (int i = 0; i < amostras; i++) {
        soma += analogRead(SENSOR);
        delay(2);
    }

    float media = soma / (float) amostras;
    float percentual = media * 100.0 / 4095.0;

    return constrain(percentual, 0.0, 100.0);
}

// Atualiza o estado da bomba por histerese e aciona o pino BOMBA.
// Parâmetro: umidade em % (0 a 100). Se for NAN, não altera nada.
void controlarBomba(float umidade) {
    if (isnan(umidade)) return;

    // Entre os dois limites a bomba mantém o estado, evitando liga/desliga rápido.
    if (!bombaLigada && umidade < LIMITE_LIGAR) {
        bombaLigada = true;
    } else if (bombaLigada && umidade > LIMITE_DESLIGAR) {
        bombaLigada = false;
    }

    digitalWrite(BOMBA, bombaLigada ? HIGH : LOW);
}

// Conecta ao Wi-Fi como estação e imprime o progresso na Serial.
// Retorna: true se conectou; false se passou `timeoutWifi` sem conexão.
// Bloqueia até conectar ou estourar o tempo.
bool conexaoWifi() {
    WiFi.mode(WIFI_STA);
    WiFi.setAutoReconnect(true);
    WiFi.begin(ssid, senha);
    Serial.print("Conectando ao wifi");

    unsigned long inicio = millis();

    while(WiFi.status() != WL_CONNECTED) {
        if (millis() - inicio > timeoutWifi) {
            Serial.println("\nTimeout ao tentar conexão com wifi");
            
            return false;
        }

        delay(500);
        Serial.print(".");
    }

    Serial.println("\nConectado! IP: " + WiFi.localIP().toString());

    return true;
}

// Envia a leitura ao servidor com POST em JSON ({device, umidade, bomba}).
// Parâmetros: umidade em % e estado da bomba (true = ligada).
// Não envia se a umidade for NAN ou se o Wi-Fi estiver desconectado
// (neste caso só pede reconexão). Resultado e erros saem na Serial.
void enviarLeitura(float umidade, bool bomba) {
    if (isnan(umidade)) {
        Serial.println("Envio cancelado devido a leitura inválida do sensor.");
        
        return;
    }

    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("Sem conexão com internet, tentando reconexão.");
        WiFi.reconnect();

        return;
    }

    JsonDocument doc;
    doc["device"] = "esp32";
    // serialized() grava a umidade como número com 1 casa decimal, não como texto.
    doc["umidade"] = serialized(String(umidade, 1));
    doc["bomba"] = bomba;
    String payload;
    serializeJson(doc, payload);

    WiFiClient clientHttp;
    HTTPClient http;

    if (!http.begin(clientHttp, url)) {
        Serial.println("Fala ao iniciar HTTPClient");

        return;
    }

    http.setTimeout(timeoutHttp);
    http.addHeader("Content-Type", "application/json");
    int httpResponseCode = http.POST(payload);

    if (httpResponseCode >= 200 && httpResponseCode < 300) {
        Serial.print("Sucesso. Status HTTP: ");
        Serial.println(httpResponseCode);
        Serial.println(http.getString());
    } else {
        Serial.print("Erro. Status HTTP: ");
        Serial.println(httpResponseCode);
        Serial.println(http.getString());
    }

    http.end();
}

// Inicializa a Serial, deixa a bomba desligada e conecta ao Wi-Fi.
// Se a conexão falhar, o resultado é ignorado; o envio tenta reconectar depois.
void setup() {
    Serial.begin(115200);
    pinMode(BOMBA, OUTPUT);
    digitalWrite(BOMBA, LOW);
    conexaoWifi();
}

// Executa os dois ciclos sem bloquear: controle da bomba a cada
// `intervaloControle` e envio ao servidor a cada `intervaloEnvio`.
void loop() {
    unsigned long agora = millis();

    // Prazos por millis() (não usa delay), então um ciclo não atrasa o outro.
    if (agora - ultimoContole >= intervaloControle) {
        ultimoContole = agora;
        umidadeAtual = lerPotenciometro();
        controlarBomba(umidadeAtual);
        Serial.printf("Umidade: %.1f%% | Bomba: %s\n", umidadeAtual, bombaLigada ? "Ligada" : "Desligada");
    }

    if (agora - ultimoEnvio >= intervaloEnvio) {
        ultimoEnvio = agora;
        enviarLeitura(umidadeAtual, bombaLigada);
    }
}