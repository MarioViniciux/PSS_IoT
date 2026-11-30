const express = require("express")
const path = require("path")

// Quantidade máxima de leituras mantidas em memória; ao exceder, a mais antiga é descartada
const MAX_LEITURAS = 500
// Histórico de leituras em memória (ordem cronológica); é perdido ao reiniciar o servidor
const leituras = []

const app = express()
// Porta HTTP: variável de ambiente PORT ou 3000 por padrão
const PORT = process.env.PORT || 3000

// Interpreta o corpo das requisições como JSON (o ESP32 envia application/json)
app.use(express.json())

// Serve o painel (../dashboard) na raiz, na mesma origem da API, para o fetch("/api/leituras") funcionar
app.use(express.static(path.join(__dirname, "..", "dashboard")))

// POST /api/leituras: recebe uma leitura enviada pelo ESP32.
// Corpo esperado: { device: string, umidade: number (percentual de 0 a 100), bomba: boolean }.
// Responde 201 { ok: true } se válida, ou 400 com a mensagem de erro se algum campo faltar ou tiver tipo errado.
// Efeito colateral: guarda a leitura em `leituras` (com `recebidoEm` em ISO 8601, UTC) e escreve no console.
app.post("/api/leituras", (req, res) => {
    const { device, umidade, bomba } = req.body

    // Validação estrita de tipos e da faixa de umidade (0 a 100): o contrato dos campos é compartilhado com o firmware.
    if (typeof device !== "string" || typeof umidade !== "number" || typeof bomba !== "boolean" || umidade > 100 || umidade < 0) {
        return res.status(400).json({ erro: "Esperado: { device: string, umidade: number (entre 0 e 100), bomba: boolean }"})
    }

    const leitura = { device, umidade, bomba, recebidoEm: new Date().toISOString() }
    leituras.push(leitura)

    // Buffer limitado: remove a leitura mais antiga para a memória não crescer indefinidamente
    if (leituras.length > MAX_LEITURAS) leituras.shift()

    console.log(`[${leitura.recebidoEm}] ${device} | umidade: ${umidade} | bomba: ${bomba ? "Ligada" : "Desligada"}`)
    res.status(201).json({ ok: true })
})

// GET /api/leituras: devolve em JSON o histórico em memória (até MAX_LEITURAS, da mais antiga para a mais recente).
// Usado pelo painel; retorna lista vazia se nada foi recebido ainda.
app.get("/api/leituras", (req, res) => {
    res.json(leituras)
})

// Escuta em todas as interfaces (0.0.0.0) para o ESP32 alcançar o servidor pela rede local
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor rodando na porta ${PORT}`)
})