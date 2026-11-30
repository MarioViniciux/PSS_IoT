// Limiar (%) abaixo do qual o firmware liga a bomba; desenhado como linha tracejada no gráfico
const LIMITE_LIGAR = 30
// Limiar (%) acima do qual o firmware desliga a bomba; a faixa entre os dois é a histerese.
// Os valores são copiados do firmware (não vêm da API): mudando lá, mude aqui também
const LIMITE_DESLIGAR = 60
// Intervalo entre consultas à API, em milissegundos
const INTERVALO = 3000

// Atalho para document.getElementById
const $ = id => document.getElementById(id)
// Lê o valor de uma variável CSS (ex.: "--accent") do :root, sem espaços nas pontas
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
// Leituras mais recentes recebidas de GET /api/leituras: { device, umidade (0 a 100), bomba, recebidoEm (ISO 8601) }
let dados = []

// Desenha o gráfico de umidade no canvas #grafico: grade, linhas de limiar, série e horários das pontas.
// Redesenha tudo a cada chamada (o canvas é redimensionado e limpo); sem leituras, mostra só grade e limiares.
function desenhar() {
    const c = $("grafico")
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    const g = c.getContext("2d") 
    // Margens (px) da área do gráfico: esquerda, direita, topo e base (rótulos de %, e horários)
    const m = { l: 36, r: 10, t: 10, b: 24 }
    const pw = w - m.l - m.r, ph = h - m.t - m.b
    // Converte umidade (0 a 100%) em coordenada Y; 100% fica no topo (eixo invertido do canvas)
    const y = v => m.t + ph * (1 - v / 100)

    // Buffer do canvas em pixels físicos (tamanho CSS x dpr) para ficar nítido em telas HiDPI;
    // atribuir width/height também limpa o desenho anterior e zera a transformação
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

    // Linhas tracejadas dos limiares de liga/desliga da bomba
    g.setLineDash([5, 4]); g.strokeStyle = css("--warn")

    for (const v of [LIMITE_LIGAR, LIMITE_DESLIGAR]) {
        g.beginPath()
        g.moveTo(m.l, y(v))
        g.lineTo(w - m.r, y(v))
        g.stroke()
    }

    g.setLineDash([])

    if (dados.length < 1) return

    // Converte o índice da leitura em coordenada X, espaçando os pontos igualmente (não pelo horário real);
    // com uma única leitura, centraliza o ponto para evitar divisão por zero
    const x = i => m.l + (dados.length === 1 ? pw / 2 : pw * i / (dados.length - 1))

    g.strokeStyle = css("--accent")
    g.lineWidth = 2
    g.beginPath()

    dados.forEach((d, i) => i ? g.lineTo(x(i), y(d.umidade)) : g.moveTo(x(i), y(d.umidade)))

    g.stroke()

    // Pontos da série: maiores e com a cor "ligada" quando a bomba estava ligada naquela leitura
    dados.forEach((d, i) => {
      g.fillStyle = d.bomba ? css("--on") : css("--accent")
      g.beginPath()
      g.arc(x(i), y(d.umidade), d.bomba ? 3.5 : 2.5, 0, 7)
      g.fill()
    })

    g.fillStyle = css("--muted")

    // Horário de recebimento da leitura, no fuso do navegador (recebidoEm vem em UTC)
    const hora = d => new Date(d.recebidoEm).toLocaleTimeString("pt-BR")
    
    // Rótulos de tempo: primeira leitura à esquerda, última à direita
    g.textAlign = "left"
    g.fillText(hora(dados[0]), m.l, h - 6)
    g.textAlign = "right"
    g.fillText(hora(dados[dados.length - 1]), w - m.r, h - 6)
}

// Atualiza a página a partir de `dados`: contador, cartões da última leitura, tabela e gráfico.
// Mostra a mensagem de "vazio" quando não há leituras e mantém os cartões como estavam nesse caso.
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

    // Tabela com as 20 leituras mais recentes, da mais nova para a mais antiga
    $("tabela").innerHTML = dados.slice(-20).reverse().map(d => `
    <tr>
        <td>${new Date(d.recebidoEm).toLocaleTimeString("pt-BR")}</td>
        <td>${d.device}</td>
        <td>${d.umidade.toFixed(1)}%</td>
        <td>${d.bomba ? "Ligada" : "Desligada"}</td>
    </tr>`).join("")
    desenhar()
}

// Busca as leituras em GET /api/leituras, guarda em `dados` e re-renderiza a página.
// Em erro de rede (ou resposta que não seja JSON) só mostra "Sem conexão" e mantém os dados anteriores na tela.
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

// Redesenha o gráfico ao redimensionar a janela, pois o canvas depende do tamanho atual
window.addEventListener("resize", desenhar)
// Primeira carga imediata; depois, polling periódico a cada INTERVALO ms
atualizar()
setInterval(atualizar, INTERVALO)