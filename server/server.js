const express = require("express")

const MAX_LEITURAS = 500;
const leituras = []

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())
app.use(express.static(__dirname + "/public"))

app.post("/api/leituras", (req, res) => {
    const { device, umidade, bomba } = req.body

    if (typeof device !== "string" || typeof umidade !== "number" || typeof bomba !== "boolean") {
        return res.status(400).json({ erro: "Esperado: { device: string, umidade: number, bomba: boolean }"})
    }

    const leitura = { device, umidade, bomba, recebidoEm: new Date().toISOString() }
    leituras.push(leitura)

    if (leituras.length > MAX_LEITURAS) leituras.shift()

    console.log(`[${leitura.recebidoEm}] ${device} | umidade: ${umidade} | bomba: ${bomba ? "Ligada" : "Desligada"}`)
    res.status(201).json({ ok: true })
})

app.get("/api/leituras", (req, res) => {
    res.json(leituras)
})

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor rodando na porta ${PORT}`)
})