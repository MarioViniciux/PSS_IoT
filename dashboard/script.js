const LIMITE_LIGAR = 30
const LIMITE_DESLIGAR = 60
const INTERVALO = 3000

const $ = id => document.getElementById(id)
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
let dados = []

function desenhar() {
    const c = $("grafico")
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    const g = c.getContext("2d") 
    const m = { l: 36, r: 10, t: 10, b: 24 }
    const pw = w - m.l - m.r, ph = h - m.t - m.b
    const y = v => m.t + ph * (1 - v / 100)

    c.width = w * dpr
    c.height = h * dpr
    g.scale(dpr, dpr)
    g.font = "11px system-ui"
    g.fillStyle = css("--muted")
    g.strokeStyle = css("--line")
    g.lineWidth = 1

    for (const v of [0, 25, 50, 75, 100]) {
        g.beginPath()
        g.moveTo(m.l, y(v))
        g.lineTo(w - m.r, y(v))
        g.stroke()
        g.fillText(v + "%", 4, y(v) + 4)
    }

    g.setLineDash([5, 4]); g.strokeStyle = css("--warn")

    for (const v of [LIMITE_LIGAR, LIMITE_DESLIGAR]) {
        g.beginPath()
        g.moveTo(m.l, y(v))
        g.lineTo(w - m.r, y(v))
        g.stroke()
    }

    g.setLineDash([])

    if (dados.length < 1) return

    const x = i => m.l + (dados.length === 1 ? pw / 2 : pw * i / (dados.length - 1))

    g.strokeStyle = css("--accent")
    g.lineWidth = 2
    g.beginPath()

    dados.forEach((d, i) => i ? g.lineTo(x(i), y(d.umidade)) : g.moveTo(x(i), y(d.umidade)))

    g.stroke()

    dados.forEach((d, i) => {
      g.fillStyle = d.bomba ? css("--on") : css("--accent")
      g.beginPath()
      g.arc(x(i), y(d.umidade), d.bomba ? 3.5 : 2.5, 0, 7)
      g.fill()
    })

    g.fillStyle = css("--muted")

    const hora = d => new Date(d.recebidoEm).toLocaleTimeString("pt-BR")
    
    g.textAlign = "left"
    g.fillText(hora(dados[0]), m.l, h - 6)
    g.textAlign = "right"
    g.fillText(hora(dados[dados.length - 1]), w - m.r, h - 6)
}

function renderizar() {
    $("total").textContent = dados.length
    $("vazio").style.display = dados.length ? "none" : "block"
    const ult = dados[dados.length - 1]

    if (ult) {
      $("umidade").textContent = ult.umidade.toFixed(1) + "%"
      $("device").textContent = ult.device
      const b = $("bomba")

      b.textContent = ult.bomba ? "LIGADA" : "Desligada"
      b.style.background = ult.bomba ? css("--on") : css("--off")
    }

    $("tabela").innerHTML = dados.slice(-20).reverse().map(d => `
    <tr>
        <td>${new Date(d.recebidoEm).toLocaleTimeString("pt-BR")}</td>
        <td>${d.device}</td>
        <td>${d.umidade.toFixed(1)}%</td>
        <td>${d.bomba ? "Ligada" : "Desligada"}</td>
    </tr>`).join("")
    desenhar()
}

async function atualizar() {
    try {
      const r = await fetch("/api/leituras")
      dados = await r.json()
      $("status").textContent = "Atualizado às " + new Date().toLocaleTimeString("pt-BR") + " (a cada 3 s)"
      renderizar()
    } catch {
      $("status").textContent = "Sem conexão com o servidor"
    }
}

window.addEventListener("resize", desenhar)
atualizar()
setInterval(atualizar, INTERVALO)