/* Anima Fácil — motor do Montador.
   Tudo roda no navegador: análise da voz, divisão em cenas, legenda palavra por palavra,
   animação do personagem/câmera e desenho dos quadros. Nenhuma IA paga, nenhum servidor. */
(function (global) {
  "use strict";

  var W = 1080, H = 1920;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) {
    t = clamp(t, 0, 1);
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function soma(arr) { var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i]; return s; }

  /* ================= TEXTO ================= */
  function parseLinhas(texto) {
    return String(texto || "")
      .split(/\r?\n/)
      .map(function (s) { return s.replace(/\s+/g, " ").trim(); })
      .filter(Boolean)
      .slice(0, 120);
  }
  function palavrasDaLinha(linha) {
    return String(linha || "").split(/\s+/).filter(Boolean);
  }
  function pesoPalavra(p) {
    var limpo = p.replace(/[^\p{L}\p{N}]/gu, "");
    var peso = Math.max(1, limpo.length);
    if (/[.,;:!?…]$/.test(p)) peso += 1.4;
    return peso;
  }
  function pesoLinha(linha) {
    return soma(palavrasDaLinha(linha).map(pesoPalavra)) + 2;
  }
  function distribuirPalavras(linha, ini, fim) {
    var toks = palavrasDaLinha(linha);
    var pesos = toks.map(pesoPalavra);
    var total = soma(pesos) || 1;
    var dur = Math.max(0.2, fim - ini);
    var acc = 0, saida = [];
    for (var i = 0; i < toks.length; i++) {
      var a = ini + dur * (acc / total);
      acc += pesos[i];
      var b = ini + dur * (acc / total);
      saida.push({ texto: toks[i], inicio: a, fim: b });
    }
    return saida;
  }

  /* Quebra uma linha longa (parágrafo) em pedaços curtos de legenda/cena.
     Corta primeiro no fim de frase, depois em vírgulas/travessões e, se precisar, no limite de palavras. */
  function dividirLinha(linha, max) {
    var palavras = palavrasDaLinha(linha);
    if (palavras.length <= max) return [linha];
    var saida = [], atual = [];
    for (var i = 0; i < palavras.length; i++) {
      var p = palavras[i];
      atual.push(p);
      var prox = palavras[i + 1];
      var terminaFrase = /[.!?…]["')\]]?$/.test(p);
      var terminaPausa = /[,;:—–-]["')\]]?$/.test(p);
      var n = atual.length;
      var cortar = false;
      if (!prox) cortar = true;
      else if (terminaFrase) cortar = true;
      else if (terminaPausa && n >= Math.max(3, Math.ceil(max * 0.5))) cortar = true;
      else if (n >= max) cortar = true;
      if (cortar) { saida.push(atual.join(" ")); atual = []; }
    }
    if (atual.length) saida.push(atual.join(" "));
    // evita deixar uma única palavra órfã no fim: junta com o pedaço anterior se couber
    if (saida.length > 1) {
      var resto = saida[saida.length - 1].split(" ");
      var anterior = saida[saida.length - 2].split(" ");
      if (resto.length === 1 && anterior.length < max) {
        saida[saida.length - 2] = saida[saida.length - 2] + " " + saida[saida.length - 1];
        saida.pop();
      }
    }
    return saida;
  }

  // Devolve a lista de cenas (cada uma com poucas palavras) a partir do texto digitado.
  // Cada linha digitada pode virar várias cenas se for longa.
  function dividirEmCenas(texto, maxPalavras) {
    var max = clamp(Math.round(maxPalavras || 8), 3, 10);
    var linhas = parseLinhas(texto);
    var cenas = [];
    for (var i = 0; i < linhas.length; i++) {
      var pedacos = dividirLinha(linhas[i], max);
      for (var j = 0; j < pedacos.length; j++) cenas.push(pedacos[j]);
      if (cenas.length >= 90) break;
    }
    return cenas.slice(0, 90);
  }

  /* ================= VOZ ================= */
  function fecharBuracos(ativo, max) {
    var n = ativo.length, i = 0;
    while (i < n) {
      if (ativo[i]) { i++; continue; }
      var j = i;
      while (j < n && !ativo[j]) j++;
      if (i > 0 && j < n && j - i <= max) for (var k = i; k < j; k++) ativo[k] = 1;
      i = j;
    }
  }
  function removerCurtos(ativo, min) {
    var n = ativo.length, i = 0;
    while (i < n) {
      if (!ativo[i]) { i++; continue; }
      var j = i;
      while (j < n && ativo[j]) j++;
      if (j - i < min) for (var k = i; k < j; k++) ativo[k] = 0;
      i = j;
    }
  }

  function analisarAudio(audioBuffer) {
    var sr = audioBuffer.sampleRate;
    var duracao = audioBuffer.duration;
    var ch0 = audioBuffer.getChannelData(0);
    var ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
    var passo = 0.02;
    var hop = Math.max(1, Math.round(sr * passo));
    var n = Math.max(1, Math.floor(ch0.length / hop));
    var rms = new Float32Array(n);
    var pico = 0;
    for (var i = 0; i < n; i++) {
      var base = i * hop, s = 0;
      for (var j = 0; j < hop; j++) {
        var k = base + j;
        if (k >= ch0.length) break;
        var v = ch1 ? (ch0[k] + ch1[k]) * 0.5 : ch0[k];
        s += v * v;
      }
      var r = Math.sqrt(s / hop);
      rms[i] = r;
      if (r > pico) pico = r;
    }
    // limiar adaptativo (ignora ruído de fundo baixo)
    var ordenado = Array.prototype.slice.call(rms).sort(function (a, b) { return a - b; });
    var p25 = ordenado[Math.floor(n * 0.25)] || 0;
    // O teto em pico*0.32 evita que uma fala corrida (sem silêncio nenhum) seja tratada como "muda".
    var limiar = Math.max(pico * 0.08, Math.min(p25 * 2.0, pico * 0.32), 0.0035);
    var ativo = new Uint8Array(n);
    for (i = 0; i < n; i++) ativo[i] = rms[i] > limiar ? 1 : 0;
    fecharBuracos(ativo, 8);   // fecha pausas de até 0,16 s
    removerCurtos(ativo, 4);   // descarta estalos de até 0,08 s
    var segmentos = [], inicio = -1;
    for (i = 0; i <= n; i++) {
      var a = i < n ? ativo[i] : 0;
      if (a && inicio < 0) inicio = i;
      if (!a && inicio >= 0) {
        segmentos.push({ inicio: inicio * passo, fim: Math.min(duracao, i * passo) });
        inicio = -1;
      }
    }
    // envelope suavizado (0..1) para o personagem balançar com a voz
    var env = new Float32Array(n), suave = 0;
    for (i = 0; i < n; i++) {
      var alvo = clamp(rms[i] / Math.max(pico, 1e-6), 0, 1);
      suave = alvo > suave ? lerp(suave, alvo, 0.6) : lerp(suave, alvo, 0.18);
      env[i] = suave;
    }
    return { duracao: duracao, passo: passo, rms: rms, env: env, segmentos: segmentos, limiar: limiar };
  }

  function criarEnvelope(analise) {
    if (!analise || !analise.env || !analise.env.length) return function () { return 0; };
    var env = analise.env, passo = analise.passo || 0.02;
    return function (t) {
      var f = t / passo;
      var i = Math.floor(f);
      if (i < 0) return env[0] || 0;
      if (i >= env.length - 1) return env[env.length - 1] || 0;
      return lerp(env[i], env[i + 1], f - i);
    };
  }

  /* ================= PLANEJAMENTO DAS CENAS ================= */
  function planejarCenas(texto, analise) {
    // Quantas palavras cabem em cada cena? Depende da velocidade da fala:
    // fala rápida -> até 10 palavras por cena; fala lenta -> menos palavras (cena nunca fica longa demais).
    var maxPalavras = 8;
    var segsBase = (analise && analise.segmentos) ? analise.segmentos : [];
    if (segsBase.length) {
      var durFalaBase = Math.max(0.2, segsBase[segsBase.length - 1].fim - segsBase[0].inicio);
      var totalPalavras = 0, baseLinhas = parseLinhas(texto);
      for (var q = 0; q < baseLinhas.length; q++) totalPalavras += palavrasDaLinha(baseLinhas[q]).length;
      if (totalPalavras > 0) {
        var segPorPalavra = durFalaBase / totalPalavras;
        maxPalavras = clamp(Math.floor(4.4 / Math.max(segPorPalavra, 0.18)), 3, 10);
      }
    }
    var linhas = dividirEmCenas(texto, maxPalavras);
    var n = linhas.length;
    if (!n) return { duracao: 0, cenas: [], semVoz: true };

    // Sem voz: cada linha vira uma cena com duração proporcional ao tamanho.
    if (!analise) {
      var t = 0, cenas = [];
      for (var i = 0; i < n; i++) {
        var dur = clamp(palavrasDaLinha(linhas[i]).length * 0.42 + 0.9, 1.8, 5.5);
        cenas.push({
          indice: i, texto: linhas[i], inicio: t, fim: t + dur,
          falaIni: t + 0.12, falaFim: t + dur - 0.12,
          palavras: distribuirPalavras(linhas[i], t + 0.12, t + dur - 0.12)
        });
        t += dur;
      }
      return { duracao: t, cenas: cenas, semVoz: true };
    }

    var segs = analise.segmentos || [];
    var duracaoAudio = analise.duracao;
    var pesos = linhas.map(pesoLinha), totalP = soma(pesos);

    // Áudio mudo: divide o tempo total pelo peso de cada linha.
    if (!segs.length) {
      var ini0 = 0, acc0 = 0, cenasMudas = [];
      for (i = 0; i < n; i++) {
        acc0 += pesos[i];
        var fim0 = i === n - 1 ? duracaoAudio : duracaoAudio * acc0 / totalP;
        if (fim0 <= ini0) fim0 = ini0 + 0.2;
        cenasMudas.push({
          indice: i, texto: linhas[i], inicio: ini0, fim: fim0,
          falaIni: ini0, falaFim: fim0,
          palavras: distribuirPalavras(linhas[i], ini0, fim0)
        });
        ini0 = fim0;
      }
      return { duracao: duracaoAudio, cenas: cenasMudas, semVoz: false, semFala: true };
    }

    var falaIni = segs[0].inicio, falaFim = segs[segs.length - 1].fim;
    var duracao = Math.min(duracaoAudio, falaFim + 0.5);
    if (duracao < falaFim) duracao = duracaoAudio;

    // Lacunas (silêncios) entre trechos de fala.
    var lacunas = [];
    for (var k = 0; k < segs.length - 1; k++) {
      var g = segs[k + 1].inicio - segs[k].fim;
      if (g >= 0.08) {
        lacunas.push({
          inicio: segs[k].fim, fim: segs[k + 1].inicio,
          meio: (segs[k].fim + segs[k + 1].inicio) / 2, usado: false
        });
      }
    }

    // Limites ideais proporcionais ao texto; encaixa cada limite na pausa mais próxima
    // (tolerância curta para nenhuma cena ficar longa demais quando a fala é corrida).
    var mediaCena = (falaFim - falaIni) / Math.max(1, n);
    var tolerancia = clamp(0.3 * mediaCena, 0.25, 0.9);
    var limites = [], acc = 0, anterior = falaIni;
    for (i = 0; i < n - 1; i++) {
      acc += pesos[i];
      var alvo = falaIni + (falaFim - falaIni) * acc / totalP;
      var escolhida = null, melhorDist = Infinity;
      for (var j = 0; j < lacunas.length; j++) {
        var lac = lacunas[j];
        if (lac.usado) continue;
        var dist = Math.abs(lac.meio - alvo);
        if (dist > tolerancia || dist >= melhorDist) continue;
        if (lac.meio <= anterior + 0.45) continue;
        var restantes = n - 1 - i;
        if (falaFim - lac.meio < restantes * 0.35) continue;
        escolhida = lac; melhorDist = dist;
      }
      var limite = escolhida ? escolhida.meio : alvo;
      if (escolhida) escolhida.usado = true;
      limite = Math.max(limite, anterior + 0.4);
      if (i === n - 2) limite = Math.min(limite, falaFim - 0.4);
      limites.push(limite);
      anterior = limite;
    }
    for (i = 1; i < limites.length; i++) {
      if (limites[i] <= limites[i - 1]) limites[i] = limites[i - 1] + 0.05;
    }

    function janelaDeFala(ini, fim) {
      var a = null, b = null;
      for (var s = 0; s < segs.length; s++) {
        if (segs[s].fim > ini + 0.02 && segs[s].inicio < fim - 0.02) {
          if (a === null) a = Math.max(ini, segs[s].inicio);
          b = Math.min(fim, segs[s].fim);
        }
      }
      if (a === null || b === null || b - a < 0.15) {
        return { ini: ini + 0.08, fim: Math.max(ini + 0.3, fim - 0.08) };
      }
      return { ini: a, fim: b };
    }

    var cenas = [];
    for (i = 0; i < n; i++) {
      var inicio = i === 0 ? 0 : limites[i - 1];
      var fim = i === n - 1 ? duracao : limites[i];
      if (fim <= inicio) fim = inicio + 0.05;
      var janela = janelaDeFala(inicio, fim);
      cenas.push({
        indice: i, texto: linhas[i], inicio: inicio, fim: fim,
        falaIni: janela.ini, falaFim: janela.fim,
        palavras: distribuirPalavras(linhas[i], janela.ini, janela.fim)
      });
    }
    return { duracao: duracao, cenas: cenas, semVoz: false };
  }

  /* ================= RECORTE DE FUNDO (branco ou verde) ================= */
  function recortarFundo(canvas) {
    var ctx = canvas.getContext("2d");
    var w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    var img = ctx.getImageData(0, 0, w, h);
    var d = img.data;
    function corDe(x, y) { var i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }
    var cantos = [corDe(0, 0), corDe(w - 1, 0), corDe(0, h - 1), corDe(w - 1, h - 1)];
    function mediana(v) { v.sort(function (a, b) { return a - b; }); return (v[1] + v[2]) / 2; }
    var chave = [mediana(cantos.map(function (c) { return c[0]; })), mediana(cantos.map(function (c) { return c[1]; })), mediana(cantos.map(function (c) { return c[2]; }))];
    var tol = 96;
    var marca = new Uint8Array(w * h);
    var fila = new Int32Array(w * h), ini = 0, fim = 0;
    function parecido(p) {
      var i = p * 4;
      if (d[i + 3] === 0) return true;
      var dr = d[i] - chave[0], dg = d[i + 1] - chave[1], db = d[i + 2] - chave[2];
      return (dr * dr + dg * dg + db * db) <= tol * tol;
    }
    function empurra(p) {
      if (marca[p] || !parecido(p)) return;
      marca[p] = 1;
      fila[fim++] = p;
    }
    var x, y, p;
    for (x = 0; x < w; x++) { empurra(x); empurra((h - 1) * w + x); }
    for (y = 0; y < h; y++) { empurra(y * w); empurra(y * w + w - 1); }
    while (ini < fim) {
      p = fila[ini++];
      x = p % w; y = (p / w) | 0;
      if (x > 0) empurra(p - 1);
      if (x < w - 1) empurra(p + 1);
      if (y > 0) empurra(p - w);
      if (y < h - 1) empurra(p + w);
    }
    // recorta em volta da área remarcada (some com o "resto" do fundo) e aplica alpha 0
    for (p = 0; p < w * h; p++) if (marca[p]) d[p * 4 + 3] = 0;
    // suaviza a borda: pixels encostados no fundo e ainda parecidos ficam semitransparentes
    var copia = new Uint8ClampedArray(d);
    var limSuave = tol * 1.55;
    for (y = 1; y < h - 1; y++) {
      for (x = 1; x < w - 1; x++) {
        p = y * w + x;
        if (marca[p]) continue;
        if (!marca[p - 1] && !marca[p + 1] && !marca[p - w] && !marca[p + w]) continue;
        var i4 = p * 4;
        var dr2 = copia[i4] - chave[0], dg2 = copia[i4 + 1] - chave[1], db2 = copia[i4 + 2] - chave[2];
        var dist = Math.sqrt(dr2 * dr2 + dg2 * dg2 + db2 * db2);
        if (dist < limSuave) {
          var fator = clamp((dist - tol * 0.85) / (limSuave - tol * 0.85), 0, 1);
          d[i4 + 3] = Math.round(255 * fator);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ================= PREPARO DE IMAGENS ================= */
  function criarFundoCenario(id, largura, altura) {
    var w = largura || W, h = altura || H;
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d");
    var def = global.AF_SCENES.cenarios[id];
    if (def) {
      ctx.save();
      ctx.scale(w / W, h / H);
      def.desenhar(ctx, W, H);
      ctx.restore();
    }
    return { fonte: c, w: w, h: h };
  }
  function criarPersonagemCenario(id) {
    var c = document.createElement("canvas");
    c.width = 750; c.height = 875;
    var ctx = c.getContext("2d");
    ctx.scale(1.25, 1.25);
    var def = global.AF_SCENES.personagens[id];
    if (def) def.desenhar(ctx);
    return { fonte: c, w: 750, h: 875 };
  }
  function prepararImagemFundo(img) {
    return { fonte: img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  }
  function prepararPersonagemImagem(img, removerFundo) {
    var fw = img.naturalWidth || img.width, fh = img.naturalHeight || img.height;
    var maxLado = 1200;
    var escala = Math.min(1, maxLado / Math.max(fw, fh));
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(fw * escala));
    c.height = Math.max(1, Math.round(fh * escala));
    var ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (removerFundo !== false) recortarFundo(c);
    return { fonte: c, w: c.width, h: c.height };
  }

  /* ================= DESENHO DOS QUADROS ================= */
  function arredondado(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function desenharCover(ctx, fonte, fw, fh, dx, dy, dw, dh) {
    if (!fw || !fh) return;
    var escala = Math.max(dw / fw, dh / fh);
    var sw = dw / escala, sh = dh / escala;
    var sx = (fw - sw) / 2, sy = (fh - sh) / 2;
    ctx.drawImage(fonte, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  function fonteLegenda(tamanho) {
    return "800 " + tamanho + "px 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif";
  }
  function layoutLegenda(ctx, cena, tamanho, maxW) {
    var chave = tamanho + ":" + Math.round(maxW);
    if (cena._layout && cena._layout.chave === chave) return cena._layout;
    ctx.save();
    ctx.font = fonteLegenda(tamanho);
    var espaco = ctx.measureText(" ").width;
    var linhas = [], atual = [], larguraAtual = 0;
    (cena.palavras || []).forEach(function (p) {
      var w = ctx.measureText(p.texto).width;
      if (atual.length && larguraAtual + espaco + w > maxW) {
        linhas.push({ itens: atual, largura: larguraAtual });
        atual = []; larguraAtual = 0;
      }
      var x = atual.length ? larguraAtual + espaco : 0;
      atual.push({ p: p, w: w, x: x });
      larguraAtual = x + w;
    });
    if (atual.length) linhas.push({ itens: atual, largura: larguraAtual });
    ctx.restore();
    cena._layout = { chave: chave, linhas: linhas };
    return cena._layout;
  }
  // Escolhe o maior tamanho de fonte em que a legenda cabe em até 2 linhas.
  // Se nem no menor tamanho couber em 2, usa o menor tamanho (no máximo 3 linhas, porque a cena é curta).
  function escolherLayoutLegenda(ctx, cena, maxW, H_) {
    if (cena._tamLegenda) return layoutLegenda(ctx, cena, cena._tamLegenda, maxW);
    var base = Math.round(H_ * 0.042);
    var minimo = Math.round(H_ * 0.029);
    var escolhido = minimo, layout = null;
    for (var t = base; t >= minimo; t = Math.round(t * 0.93)) {
      layout = layoutLegenda(ctx, cena, t, maxW);
      escolhido = t;
      if (layout.linhas.length <= 2) break;
    }
    cena._tamLegenda = escolhido;
    return layout;
  }

  function desenharLegenda(ctx, cena, t, plano, W_, H_) {
    if (!cena.palavras || !cena.palavras.length) return;
    var maxW = W_ * 0.86;
    ctx.save();
    var layout = escolherLayoutLegenda(ctx, cena, maxW, H_);
    var tamanho = cena._tamLegenda || Math.round(H_ * 0.042);
    var alturaLinha = tamanho * 1.26;
    var blocoAltura = layout.linhas.length * alturaLinha;
    var centroY = H_ * (plano.legendaY || 0.84);
    var baseY = centroY - blocoAltura / 2 + tamanho * 0.82;
    var ultimaCena = plano.cenas[plano.cenas.length - 1];
    var traco = Math.max(6, Math.round(tamanho * 0.18));
    layout.linhas.forEach(function (linha, li) {
      var x0 = (W_ - linha.largura) / 2;
      var y = baseY + li * alturaLinha;
      linha.itens.forEach(function (item) {
        var p = item.p;
        var ehUltimaPalavra = cena === ultimaCena && p === cena.palavras[cena.palavras.length - 1];
        var ativo = t >= p.inicio && (t < p.fim || (ehUltimaPalavra && t >= p.fim));
        var x = x0 + item.x;
        ctx.save();
        if (ativo) {
          var cx = x + item.w / 2, cy = y - tamanho * 0.3;
          ctx.translate(cx, cy); ctx.scale(1.07, 1.07); ctx.translate(-cx, -cy);
        }
        ctx.font = fonteLegenda(tamanho);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.lineJoin = "round"; ctx.lineCap = "round";
        ctx.strokeStyle = "#0b0e22";
        ctx.lineWidth = traco;
        ctx.strokeText(p.texto, x, y);
        ctx.fillStyle = ativo ? "#ffd23f" : "#ffffff";
        ctx.fillText(p.texto, x, y);
        ctx.restore();
      });
    });
    ctx.restore();
  }

  // Mede como a legenda de uma cena vai ficar (usado em testes e diagnóstico).
  function medirLegenda(cena, largura, altura) {
    var c = document.createElement("canvas");
    var ctx = c.getContext("2d");
    var l = escolherLayoutLegenda(ctx, cena, (largura || W) * 0.86, altura || H);
    return { linhas: l.linhas.length, tamanho: cena._tamLegenda || 0 };
  }

  function desenharQuadro(ctx, t, plano) {
    var W_ = plano.largura || W, H_ = plano.altura || H;
    var cenas = plano.cenas || [];
    if (!cenas.length) { ctx.clearRect(0, 0, W_, H_); return; }
    t = clamp(t, 0, plano.duracao);
    var idx = cenas.length - 1, i;
    for (i = 0; i < cenas.length; i++) { if (t < cenas[i].fim) { idx = i; break; } }
    var cena = cenas[idx];

    ctx.save();
    ctx.fillStyle = "#0d1024";
    ctx.fillRect(0, 0, W_, H_);

    // transição de entrada da cena
    var trans = cena.indice === 0 ? 1 : easeOutCubic((t - cena.inicio) / 0.32);
    var dir = cena.indice % 2 === 0 ? 1 : -1;
    var dx = (1 - trans) * dir * W_ * 0.22;
    var escalaEntrada = 1 + (1 - trans) * 0.08;

    // câmera: zoom e passeio alternados por cena, com uma "respirada" lenta
    var u = clamp((t - cena.inicio) / Math.max(0.001, cena.fim - cena.inicio), 0, 1);
    var zoom = 1.12 + 0.085 * (cena.indice % 2 === 0 ? u : 1 - u) + Math.sin(t * 0.9) * 0.007;
    var panX = dir * (u - 0.5) * 64;
    var panY = (cena.indice % 2 === 0 ? -1 : 1) * (u - 0.5) * 28;

    // fundo (câmera)
    ctx.save();
    ctx.translate(W_ / 2 + dx, H_ / 2);
    ctx.scale(zoom * escalaEntrada, zoom * escalaEntrada);
    ctx.translate(-W_ / 2 - panX, -H_ / 2 - panY);
    if (plano.fundo) desenharCover(ctx, plano.fundo.fonte, plano.fundo.w, plano.fundo.h, -14, -14, W_ + 28, H_ + 28);
    ctx.restore();

    // personagem: respira, balança com a voz e dá um pulinho ao entrar em cada cena
    if (plano.personagem) {
      var env = plano.envelope ? plano.envelope(t) : 0;
      var fw = plano.personagem.w, fh = plano.personagem.h;
      var altura = H_ * 0.43;
      var largura = altura * fw / fh;
      if (largura > W_ * 0.86) { largura = W_ * 0.86; altura = largura * fh / fw; }
      var baseY = H_ * 0.735;
      var tempoCena = Math.max(0, t - cena.inicio);
      var entradaY = cena.indice === 0 ? 0 : (1 - easeOutCubic(tempoCena / 0.36)) * 46;
      var escalaEntrada = cena.indice === 0 ? 1 : 0.86 + 0.14 * easeOutBack(tempoCena / 0.42);
      var quique = env * 46 + Math.abs(Math.sin(t * 2.4)) * (env > 0.08 ? 8 : 4);
      var gingado = Math.sin(t * 1.8) * 9;
      var respiro = Math.sin(t * 3.1) * 0.013;
      var inclina = Math.sin(t * 2.2) * 0.014 + env * Math.sin(t * 8.6) * 0.03;
      var pulso = 1 + env * 0.035;
      var cx = W_ / 2 + dx * 0.6 + gingado;
      ctx.save();
      ctx.fillStyle = "rgba(8,10,26,.24)";
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 14, largura * 0.34 * (1 - env * 0.16), 26 - env * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(cx, baseY - quique - entradaY);
      ctx.rotate(inclina);
      ctx.scale(pulso * escalaEntrada, pulso * escalaEntrada * (1 + respiro));
      ctx.drawImage(plano.personagem.fonte, -largura / 2, -altura, largura, altura);
      ctx.restore();
    }

    // degradê para a legenda ficar legível
    var g = ctx.createLinearGradient(0, H_ * 0.62, 0, H_);
    g.addColorStop(0, "rgba(10,12,30,0)");
    g.addColorStop(0.55, "rgba(10,12,30,.36)");
    g.addColorStop(1, "rgba(10,12,30,.7)");
    ctx.fillStyle = g;
    ctx.fillRect(0, H_ * 0.62, W_, H_ * 0.38);

    desenharLegenda(ctx, cena, t, plano, W_, H_);

    if (plano.progresso !== false) {
      var px = 44, py = 44, pw = W_ - 88, ph = 12;
      ctx.fillStyle = "rgba(255,255,255,.28)";
      arredondado(ctx, px, py, pw, ph, 6); ctx.fill();
      ctx.fillStyle = "#ffd23f";
      arredondado(ctx, px, py, Math.max(ph, pw * clamp(t / Math.max(0.001, plano.duracao), 0, 1)), ph, 6); ctx.fill();
    }
    ctx.restore();
  }

  function criarPlano(opcoes) {
    return {
      cenas: opcoes.cenas || [],
      duracao: opcoes.duracao || 0,
      fundo: opcoes.fundo || null,
      personagem: opcoes.personagem || null,
      envelope: opcoes.envelope || null,
      progresso: opcoes.progresso !== false,
      legendaY: opcoes.legendaY || 0.84,
      largura: opcoes.largura || W,
      altura: opcoes.altura || H
    };
  }

  function escolherMime() {
    if (typeof MediaRecorder === "undefined") return "";
    var tipos = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=avc1.42E01E",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ];
    for (var i = 0; i < tipos.length; i++) {
      try { if (MediaRecorder.isTypeSupported(tipos[i])) return tipos[i]; } catch (e) {}
    }
    return "";
  }

  global.AF = {
    W: W, H: H,
    clamp: clamp,
    parseLinhas: parseLinhas,
    palavrasDaLinha: palavrasDaLinha,
    dividirEmCenas: dividirEmCenas,
    analisarAudio: analisarAudio,
    criarEnvelope: criarEnvelope,
    planejarCenas: planejarCenas,
    distribuirPalavras: distribuirPalavras,
    recortarFundo: recortarFundo,
    criarFundoCenario: criarFundoCenario,
    criarPersonagemCenario: criarPersonagemCenario,
    prepararImagemFundo: prepararImagemFundo,
    prepararPersonagemImagem: prepararPersonagemImagem,
    criarPlano: criarPlano,
    medirLegenda: medirLegenda,
    desenharQuadro: desenharQuadro,
    escolherMime: escolherMime
  };
})(typeof window !== "undefined" ? window : globalThis);
