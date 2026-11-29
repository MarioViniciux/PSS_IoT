#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = ;
const char* senha = ;
const char* url = ;

const int SENSOR = 34;
const int BOMBA = 2;

const float LIMITE_LIGAR = 30.0;
const float LIMITE_DESLIGAR = 60.0;

const unsigned long intervaloControle = 1000;
const unsigned long intervaloEnvio = 5000;
const unsigned long timeoutWifi = 20000;
const uint16_t timeoutHttp = 5000;

const int amostras = 10;

unsigned long ultimoContole = 0;
unsigned long ultimoEnvio = 0;
bool bombaLigada = false;
float umidadeAtual = NAN;

float lerPotenciometro() {
    long soma = 0;

    for (int i = 0; i < amostras; i++) {
        soma += analogRead(SENSOR);
        delay(2);
    }

    float media = soma / (float) amostras;
    float percentual = media * 100.0 / 4095.0;

    return constrain(percentual, 0.0, 100.0);
}

void controlarBomba(float umidade) {
    if (isnan(umidade)) return;

    if (!bombaLigada && umidade < LIMITE_LIGAR) {
        bombaLigada = true;
    } else if (bombaLigada && umidade > LIMITE_DESLIGAR) {
        bombaLigada = false;
    }

    digitalWrite(BOMBA, bombaLigada ? HIGH : LOW);
}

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

void setup() {
    Serial.begin(115200);
    pinMode(BOMBA, OUTPUT);
    digitalWrite(BOMBA, LOW);
    conexaoWifi();
}

void loop() {
    unsigned long agora = millis();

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