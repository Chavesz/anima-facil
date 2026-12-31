/* Anima Fácil — Montador (interface em 4 etapas) */
(function () {
  "use strict";

  var sessao = window.AF_AUTH.proteger();
  if (!sessao) return;

  var CFG = window.AF_CONFIG;
  var AF = window.AF, SC = window.AF_SCENES;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  function fmt(seg) {
    seg = Math.max(0, Math.floor(seg || 0));
    var m = Math.floor(seg / 60), s = seg % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function fmt1(seg) {
    seg = Math.max(0, seg || 0);
    var m = Math.floor(seg / 60), s = seg - m * 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1).replace(".", ",");
  }
  function mostrarErro(el, msg) { el.textContent = msg; el.hidden = false; }
  function esconderErro(el) { el.hidden = true; el.textContent = ""; }

  /* ---------- elementos ---------- */
  var usuario = $("#usuario"), btnSair = $("#btnSair");
  // etapa 1
  var elHistoria = $("#historia"), elContador = $("#contador"), btnExemplo = $("#btnExemplo");
  var erro1 = $("#erro1"), btnIr2 = $("#btnIr2");
  // etapa 2
  var btnGravar = $("#btnGravar"), estadoGrav = $("#estadoGrav"), tempoGrav = $("#tempoGrav");
  var arquivoAudio = $("#arquivoAudio"), btnSemVoz = $("#btnSemVoz"), erro2 = $("#erro2");
  var vozAtual = $("#vozAtual"), vozTitulo = $("#vozTitulo"), vozDetalhe = $("#vozDetalhe");
  var audioEl = $("#vozPlayer"), btnRemoverVoz = $("#btnRemoverVoz"), btnIr3 = $("#btnIr3");
  // etapa 3
  var gradePersonagens = $("#gradePersonagens"), gradeCenarios = $("#gradeCenarios");
  var arquivoPersonagem = $("#arquivoPersonagem"), removerFundo = $("#removerFundo");
  var previaPersonagem = $("#previaPersonagem"), canvasPersonagemCustom = $("#canvasPersonagemCustom");
  var detalheCustomPersonagem = $("#detalheCustomPersonagem"), btnUsarCustomPersonagem = $("#btnUsarCustomPersonagem");
  var arquivoCenario = $("#arquivoCenario"), previaCenario = $("#previaCenario"), canvasCenarioCustom = $("#canvasCenarioCustom");
  var detalheCustomCenario = $("#detalheCustomCenario"), btnUsarCustomCenario = $("#btnUsarCustomCenario");
  var erro3 = $("#erro3"), btnIr4 = $("#btnIr4");
  // etapa 4
  var palco = $("#palco"), palcoCtx = palco.getContext("2d");
  var cenaInfo = $("#cenaInfo"), btnTocar = $("#btnTocar"), linhaTempo = $("#linhaTempo"), relogio = $("#relogio");
  var btnExportar = $("#btnExportar"), barraExport = $("#barraExport"), progressoExport = $("#progressoExport");
  var statusExport = $("#statusExport"), baixarVideo = $("#baixarVideo"), listaCenas = $("#listaCenas");
  var btnRecomecar = $("#btnRecomecar");

  /* ---------- estado ---------- */
  var estado = {
    etapa: 1, texto: "", linhas: [],
    modoVoz: null,            // 'audio' | 'semvoz' | null
    audioBlob: null, audioBuffer: null, audioUrl: null,
    gravandoVoz: false, gravador: null, gravChunks: [], gravStream: null, gravInicio: 0, gravTimer: null,
    personagem: { tipo: "builtin", id: "gato" },
    cenario: { tipo: "builtin", id: "cidade" },
    customPersonagem: null,   // { img, preparado }
    customCenario: null,      // { img, preparado }
    plano: null, analise: null,
    tocando: false, tempo: 0, tempoOrigem: 0, inicioRelogio: 0, exportando: false
  };
  var ctxAudio = null;
  function pegarCtxAudio() {
    if (!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
    return ctxAudio;
  }

  /* ================= NAVEGAÇÃO ENTRE ETAPAS ================= */
  function mostrarEtapa(n) {
    if (estado.etapa === 4 && n !== 4) pausarPreview();
    estado.etapa = n;
    $$(".etapa").forEach(function (sec) {
      var ativa = Number(sec.dataset.etapa) === n;
      sec.classList.toggle("ativa", ativa);
      if (ativa) sec.removeAttribute("hidden"); else sec.setAttribute("hidden", "");
    });
    $$("#passos li").forEach(function (li) {
      var p = Number(li.dataset.passo);
      li.classList.toggle("ativo", p === n);
      li.classList.toggle("feito", p < n);
    });
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
  }
  $$("[data-voltar]").forEach(function (b) {
    b.addEventListener("click", function () { mostrarEtapa(Number(b.dataset.voltar)); });
  });

  /* ================= ETAPA 1 — HISTÓRIA ================= */
  function atualizarContador() {
    var linhas = AF.parseLinhas(elHistoria.value);
    var cenas = AF.dividirEmCenas(elHistoria.value);
    var dur = 0;
    for (var i = 0; i < cenas.length; i++) {
      var n = AF.palavrasDaLinha(cenas[i]).length;
      dur += AF.clamp(n * 0.42 + 0.9, 1.8, 5.5);
    }
    var texto = "";
    if (linhas.length) {
      texto = cenas.length > linhas.length
        ? linhas.length + (linhas.length === 1 ? " frase" : " frases") + " → " + cenas.length + " cenas"
        : linhas.length + (linhas.length === 1 ? " cena" : " cenas");
      texto += " · ~" + fmt(dur) + " sem voz";
    }
    elContador.textContent = texto;
    btnIr2.disabled = linhas.length === 0;
    try { localStorage.setItem("af.rascunho", elHistoria.value); } catch (e) {}
  }
  elHistoria.addEventListener("input", function () { esconderErro(erro1); atualizarContador(); });
  btnExemplo.addEventListener("click", function () {
    elHistoria.value = (CFG.exemplo || []).join("\n");
    esconderErro(erro1);
    atualizarContador();
  });
  btnIr2.addEventListener("click", function () {
    var linhas = AF.parseLinhas(elHistoria.value);
    if (!linhas.length) { mostrarErro(erro1, "Escreva pelo menos uma frase para continuar."); return; }
    var cenas = AF.dividirEmCenas(elHistoria.value);
    if (cenas.length > 90) { mostrarErro(erro1, "A história ficou longa demais (mais de 90 cenas). Divida em duas partes e monte um vídeo para cada uma."); return; }
    estado.texto = linhas.join("\n");
    estado.linhas = linhas;
    esconderErro(erro1);
    mostrarEtapa(2);
  });

  /* ================= ETAPA 2 — VOZ ================= */
  function atualizarBotoesVoz() {
    btnIr3.disabled = !(estado.modoVoz === "audio" || estado.modoVoz === "semvoz");
  }
  function limparAudio(manterAviso) {
    if (estado.audioUrl) { try { URL.revokeObjectURL(estado.audioUrl); } catch (e) {} }
    estado.audioBlob = null; estado.audioBuffer = null; estado.audioUrl = null; estado.modoVoz = null;
    audioEl.pause();
    audioEl.removeAttribute("src");
    try { audioEl.load(); } catch (e) {}
    if (!manterAviso) { vozAtual.hidden = true; audioEl.hidden = false; }
    atualizarBotoesVoz();
  }
  function carregarAudioBlob(blob, titulo) {
    esconderErro(erro2);
    vozTitulo.textContent = "Processando o áudio…";
    vozDetalhe.textContent = "";
    vozAtual.hidden = false;
    audioEl.hidden = true;
    var ctx = pegarCtxAudio();
    blob.arrayBuffer().then(function (dados) {
      return ctx.decodeAudioData(dados);
    }).then(function (buffer) {
      if (buffer.duration > 305) {
        mostrarErro(erro2, "O áudio passa de 5 minutos. Divida a história em partes menores.");
        vozAtual.hidden = true; return;
      }
      if (buffer.duration < 0.6) {
        mostrarErro(erro2, "O áudio é curto demais. Grave novamente ou envie outro arquivo.");
        vozAtual.hidden = true; return;
      }
      limparAudio(true);
      estado.audioBlob = blob; estado.audioBuffer = buffer; estado.modoVoz = "audio";
      estado.audioUrl = URL.createObjectURL(blob);
      audioEl.src = estado.audioUrl;
      audioEl.hidden = false;
      vozAtual.hidden = false;
      vozTitulo.textContent = titulo;
      vozDetalhe.textContent = "Duração " + fmt1(buffer.duration) + " · " + (buffer.numberOfChannels > 1 ? "estéreo" : "mono");
      atualizarBotoesVoz();
    }).catch(function () {
      vozAtual.hidden = true;
      mostrarErro(erro2, "Não consegui ler esse áudio. Tente um arquivo MP3 ou WAV.");
    });
  }
  function definirSemVoz() {
    limparAudio(true);
    estado.modoVoz = "semvoz";
    vozAtual.hidden = false;
    audioEl.hidden = true;
    vozTitulo.textContent = "Seguir sem voz";
    vozDetalhe.textContent = "O vídeo será montado sem áudio, com duração estimada por frase.";
    atualizarBotoesVoz();
  }
  btnSemVoz.addEventListener("click", function () { esconderErro(erro2); definirSemVoz(); });
  btnRemoverVoz.addEventListener("click", function () {
    limparAudio();
    estado.modoVoz = null;
    atualizarBotoesVoz();
  });
  arquivoAudio.addEventListener("change", function () {
    var file = this.files && this.files[0];
    this.value = "";
    if (!file) return;
    esconderErro(erro2);
    if (file.size > 80 * 1024 * 1024) { mostrarErro(erro2, "Arquivo muito grande (limite de 80 MB)."); return; }
    carregarAudioBlob(file, "Arquivo: " + file.name);
  });

  function atualizarUIGravacao() {
    if (estado.gravandoVoz) {
      btnGravar.textContent = "Parar gravação";
      btnGravar.classList.add("gravando-btn");
      estadoGrav.hidden = false;
    } else {
      btnGravar.textContent = "Começar a gravar";
      btnGravar.classList.remove("gravando-btn");
      estadoGrav.hidden = true;
      tempoGrav.textContent = "0:00";
    }
  }
  function encerrarStreamGravacao() {
    if (estado.gravTimer) { clearInterval(estado.gravTimer); estado.gravTimer = null; }
    if (estado.gravStream) {
      try { estado.gravStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      estado.gravStream = null;
    }
    estado.gravador = null;
  }
  function pararGravacao() {
    if (estado.gravador && estado.gravador.state !== "inactive") {
      try { estado.gravador.stop(); } catch (e) { encerrarStreamGravacao(); estado.gravandoVoz = false; atualizarUIGravacao(); }
    }
  }
  function iniciarGravacao() {
    esconderErro(erro2);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      mostrarErro(erro2, "Seu navegador não permite gravar áudio aqui. Envie um arquivo de áudio ou use o Chrome no computador.");
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var opcoes = {};
      var candidatos = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      for (var i = 0; i < candidatos.length; i++) {
        try { if (MediaRecorder.isTypeSupported(candidatos[i])) { opcoes.mimeType = candidatos[i]; break; } } catch (e) {}
      }
      var rec = new MediaRecorder(stream, opcoes);
      estado.gravStream = stream;
      estado.gravador = rec;
      estado.gravChunks = [];
      estado.gravandoVoz = true;
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) estado.gravChunks.push(ev.data); };
      rec.onstop = function () {
        var blob = new Blob(estado.gravChunks, { type: rec.mimeType || "audio/webm" });
        encerrarStreamGravacao();
        estado.gravandoVoz = false;
        atualizarUIGravacao();
        if (blob.size > 1000) carregarAudioBlob(blob, "Voz gravada agora");
        else mostrarErro(erro2, "A gravação saiu vazia. Tente de novo.");
      };
      try { rec.start(250); } catch (e) {
        encerrarStreamGravacao(); estado.gravandoVoz = false; atualizarUIGravacao();
        mostrarErro(erro2, "Não foi possível iniciar a gravação neste navegador.");
        return;
      }
      estado.gravInicio = Date.now();
      estado.gravTimer = setInterval(function () {
        var seg = (Date.now() - estado.gravInicio) / 1000;
        tempoGrav.textContent = fmt(seg);
        if (seg >= 180) pararGravacao();
      }, 200);
      atualizarUIGravacao();
    }).catch(function () {
      mostrarErro(erro2, "Não foi possível acessar o microfone. Verifique a permissão do navegador ou envie um arquivo de áudio.");
    });
  }
  btnGravar.addEventListener("click", function () {
    if (estado.gravandoVoz) pararGravacao(); else iniciarGravacao();
  });
  btnIr3.addEventListener("click", function () {
    if (estado.modoVoz !== "audio" && estado.modoVoz !== "semvoz") return;
    mostrarEtapa(3);
  });

  /* ================= ETAPA 3 — PERSONAGEM E CENÁRIO ================= */
  function montarMiniaturaPersonagem(canvas, id) {
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(canvas.width / 600, canvas.height / 700);
    SC.personagens[id].desenhar(ctx);
    ctx.restore();
  }
  function montarMiniaturaCenario(canvas, id) {
    var ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(canvas.width / 1080, canvas.height / 1920);
    SC.cenarios[id].desenhar(ctx, 1080, 1920);
    ctx.restore();
  }
  function construirGrades() {
    Object.keys(SC.personagens).forEach(function (id) {
      var def = SC.personagens[id];
      var b = document.createElement("button");
      b.type = "button"; b.className = "opcao opcao-personagem";
      b.setAttribute("role", "radio"); b.dataset.id = id;
      b.setAttribute("aria-checked", id === estado.personagem.id ? "true" : "false");
      b.setAttribute("aria-label", def.nome + " (" + def.tipo + ")");
      var ar = document.createElement("span"); ar.className = "opcao-arte";
      var cv = document.createElement("canvas"); cv.width = 108; cv.height = 126; cv.setAttribute("aria-hidden", "true");
      montarMiniaturaPersonagem(cv, id);
      ar.appendChild(cv); b.appendChild(ar);
      var nm = document.createElement("span"); nm.className = "opcao-nome"; nm.textContent = def.nome;
      b.appendChild(nm);
      var tp = document.createElement("span"); tp.className = "opcao-tipo"; tp.textContent = def.tipo;
      b.appendChild(tp);
      b.addEventListener("click", function () {
        estado.personagem = { tipo: "builtin", id: id };
        $$("#gradePersonagens .opcao").forEach(function (o) { o.setAttribute("aria-checked", o === b ? "true" : "false"); });
        previaPersonagem.classList.remove("custom-ativa");
      });
      gradePersonagens.appendChild(b);
    });
    Object.keys(SC.cenarios).forEach(function (id) {
      var def = SC.cenarios[id];
      var b = document.createElement("button");
      b.type = "button"; b.className = "opcao opcao-cenario";
      b.setAttribute("role", "radio"); b.dataset.id = id;
      b.setAttribute("aria-checked", id === estado.cenario.id ? "true" : "false");
      b.setAttribute("aria-label", "Cenário " + def.nome);
      var ar = document.createElement("span"); ar.className = "opcao-arte";
      var cv = document.createElement("canvas"); cv.width = 72; cv.height = 128; cv.setAttribute("aria-hidden", "true");
      montarMiniaturaCenario(cv, id);
      ar.appendChild(cv); b.appendChild(ar);
      var nm = document.createElement("span"); nm.className = "opcao-nome"; nm.textContent = def.nome;
      b.appendChild(nm);
      b.addEventListener("click", function () {
        estado.cenario = { tipo: "builtin", id: id };
        $$("#gradeCenarios .opcao").forEach(function (o) { o.setAttribute("aria-checked", o === b ? "true" : "false"); });
        previaCenario.classList.remove("custom-ativa");
      });
      gradeCenarios.appendChild(b);
    });
  }

  function carregarImagem(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("imagem inválida")); };
      img.src = url;
    });
  }
  function fundoXadrez(ctx, w, h) {
    var t = 11;
    for (var y = 0; y < h; y += t) {
      for (var x = 0; x < w; x += t) {
        ctx.fillStyle = ((x / t + y / t) % 2 === 0) ? "#242b52" : "#1b2140";
        ctx.fillRect(x, y, t, t);
      }
    }
  }
  function desenharPreviaPersonagem() {
    var c = canvasPersonagemCustom, ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    fundoXadrez(ctx, c.width, c.height);
    var prep = estado.customPersonagem && estado.customPersonagem.preparado;
    if (!prep) return;
    var pad = 6, dw = c.width - pad * 2, dh = c.height - pad * 2;
    var esc = Math.min(dw / prep.w, dh / prep.h);
    var w = prep.w * esc, h = prep.h * esc;
    ctx.drawImage(prep.fonte, (c.width - w) / 2, (c.height - h) / 2, w, h);
  }
  function desenharPreviaCenario() {
    var c = canvasCenarioCustom, ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    var prep = estado.customCenario && estado.customCenario.preparado;
    if (!prep) return;
    var esc = Math.max(c.width / prep.w, c.height / prep.h);
    var sw = c.width / esc, sh = c.height / esc;
    ctx.drawImage(prep.fonte, (prep.w - sw) / 2, (prep.h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  }
  function processarCustomPersonagem() {
    if (!estado.customPersonagem) return;
    var img = estado.customPersonagem.img;
    var prep = AF.prepararPersonagemImagem(img, removerFundo.checked);
    estado.customPersonagem.preparado = prep;
    detalheCustomPersonagem.textContent = prep.w + " × " + prep.h + " px · " + (removerFundo.checked ? "fundo recortado" : "sem recorte");
    desenharPreviaPersonagem();
  }
  arquivoPersonagem.addEventListener("change", function () {
    var file = this.files && this.files[0];
    this.value = "";
    if (!file) return;
    esconderErro(erro3);
    carregarImagem(file).then(function (img) {
      estado.customPersonagem = { img: img, preparado: null };
      processarCustomPersonagem();
      previaPersonagem.hidden = false;
    }).catch(function () {
      mostrarErro(erro3, "Não consegui abrir essa imagem. Tente um arquivo PNG ou JPG.");
    });
  });
  removerFundo.addEventListener("change", function () {
    if (estado.customPersonagem) {
      processarCustomPersonagem();
      if (estado.personagem.tipo === "custom") estado.personagem = { tipo: "custom" };
    }
  });
  btnUsarCustomPersonagem.addEventListener("click", function () {
    if (!estado.customPersonagem || !estado.customPersonagem.preparado) return;
    estado.personagem = { tipo: "custom", id: "custom" };
    $$("#gradePersonagens .opcao").forEach(function (o) { o.setAttribute("aria-checked", "false"); });
    previaPersonagem.classList.add("custom-ativa");
  });
  arquivoCenario.addEventListener("change", function () {
    var file = this.files && this.files[0];
    this.value = "";
    if (!file) return;
    esconderErro(erro3);
    carregarImagem(file).then(function (img) {
      estado.customCenario = { img: img, preparado: AF.prepararImagemFundo(img) };
      detalheCustomCenario.textContent = (img.naturalWidth || img.width) + " × " + (img.naturalHeight || img.height) + " px";
      desenharPreviaCenario();
      previaCenario.hidden = false;
    }).catch(function () {
      mostrarErro(erro3, "Não consegui abrir essa imagem. Tente um arquivo PNG ou JPG.");
    });
  });
  btnUsarCustomCenario.addEventListener("click", function () {
    if (!estado.customCenario || !estado.customCenario.preparado) return;
    estado.cenario = { tipo: "custom", id: "custom" };
    $$("#gradeCenarios .opcao").forEach(function (o) { o.setAttribute("aria-checked", "false"); });
    previaCenario.classList.add("custom-ativa");
  });

  /* ================= ETAPA 4 — PRÉVIA E GRAVAÇÃO ================= */
  function construirPlano() {
    var fundo = (estado.cenario.tipo === "custom" && estado.customCenario)
      ? estado.customCenario.preparado
      : AF.criarFundoCenario(estado.cenario.id);
    var personagem = (estado.personagem.tipo === "custom" && estado.customPersonagem)
      ? estado.customPersonagem.preparado
      : AF.criarPersonagemCenario(estado.personagem.id);
    var analise = null, cenas, envelope, resultado;
    if (estado.modoVoz === "audio" && estado.audioBuffer) {
      analise = AF.analisarAudio(estado.audioBuffer);
      resultado = AF.planejarCenas(estado.texto, analise);
      envelope = AF.criarEnvelope(analise);
    } else {
      resultado = AF.planejarCenas(estado.texto, null);
      envelope = function () { return 0; };
    }
    if (!resultado.cenas.length) throw new Error("A história está vazia.");
    estado.analise = analise;
    estado.plano = AF.criarPlano({
      cenas: resultado.cenas,
      duracao: resultado.duracao,
      fundo: fundo,
      personagem: personagem,
      envelope: envelope,
      progresso: true,
      legendaY: 0.84,
      largura: 1080, altura: 1920
    });
  }
  function indiceDaCena(t) {
    var cenas = estado.plano.cenas, idx = cenas.length - 1;
    for (var i = 0; i < cenas.length; i++) { if (t < cenas[i].fim) { idx = i; break; } }
    return idx;
  }
  function desenharAtual() {
    if (!estado.plano) return;
    AF.desenharQuadro(palcoCtx, estado.tempo, estado.plano);
    var total = estado.plano.cenas.length;
    cenaInfo.textContent = "Cena " + (indiceDaCena(estado.tempo) + 1) + " de " + total + " · " + fmt(estado.tempo) + " / " + fmt(estado.plano.duracao);
  }
  function atualizarTempoUI() {
    if (!estado.plano) return;
    var dur = estado.plano.duracao;
    linhaTempo.value = Math.round((estado.tempo / dur) * 1000);
    relogio.textContent = fmt(estado.tempo) + " / " + fmt(dur);
  }
  function atualizarListaCenas() {
    listaCenas.innerHTML = "";
    estado.plano.cenas.forEach(function (c, i) {
      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = "Cena " + (i + 1) + " · " + fmt(c.inicio) + "–" + fmt(c.fim);
      li.appendChild(b);
      li.appendChild(document.createTextNode(" " + c.texto));
      li.addEventListener("click", function () {
        pausarPreview();
        estado.tempo = Math.min(c.inicio + 0.01, estado.plano.duracao);
        sincronizarAudioComTempo();
        desenharAtual(); atualizarTempoUI();
      });
      li.tabIndex = 0;
      listaCenas.appendChild(li);
    });
  }
  function sincronizarAudioComTempo() {
    if (estado.modoVoz === "audio" && estado.audioBuffer) {
      var maxDur = Math.max(0, (estado.audioBuffer.duration || estado.plano.duracao) - 0.03);
      try { audioEl.currentTime = Math.min(estado.tempo, maxDur); } catch (e) {}
    }
  }
  function pausarPreview() {
    estado.tocando = false;
    if (estado.audioUrl) { try { audioEl.pause(); } catch (e) {} }
    btnTocar.textContent = "▶ Tocar";
  }
  function tocarPreview() {
    if (!estado.plano || estado.exportando) return;
    if (estado.tempo >= estado.plano.duracao - 0.05) estado.tempo = 0;
    if (estado.modoVoz === "audio" && estado.audioBuffer) {
      sincronizarAudioComTempo();
      var p = audioEl.play();
      if (p && p.catch) p.catch(function () {});
    } else {
      estado.tempoOrigem = estado.tempo;
      estado.inicioRelogio = performance.now();
    }
    estado.tocando = true;
    btnTocar.textContent = "❚❚ Pausar";
  }
  btnTocar.addEventListener("click", function () {
    if (estado.tocando) pausarPreview(); else tocarPreview();
  });
  linhaTempo.addEventListener("input", function () {
    if (!estado.plano || estado.exportando) return;
    pausarPreview();
    estado.tempo = (Number(linhaTempo.value) / 1000) * estado.plano.duracao;
    sincronizarAudioComTempo();
    desenharAtual();
    atualizarTempoUI();
  });

  function quadro(agora) {
    if (estado.etapa === 4 && estado.plano && estado.tocando && !estado.exportando) {
      if (estado.modoVoz === "audio" && estado.audioBuffer) {
        estado.tempo = audioEl.currentTime;
      } else {
        estado.tempo = estado.tempoOrigem + (agora - estado.inicioRelogio) / 1000;
      }
      if (estado.tempo >= estado.plano.duracao) {
        estado.tempo = estado.plano.duracao;
        pausarPreview();
      }
      desenharAtual();
      atualizarTempoUI();
    }
    requestAnimationFrame(quadro);
  }

  async function abrirEtapa4() {
    esconderErro(erro3);
    btnIr4.disabled = true;
    try {
      try { await document.fonts.load('800 82px "Plus Jakarta Sans"'); } catch (e) {}
      try { await document.fonts.ready; } catch (e) {}
      construirPlano();
    } catch (e) {
      btnIr4.disabled = false;
      mostrarErro(erro3, "Não deu para montar a prévia: " + (e && e.message ? e.message : "erro desconhecido"));
      return;
    }
    btnIr4.disabled = false;
    pausarPreview();
    estado.tempo = 0;
    statusExport.textContent = "";
    baixarVideo.hidden = true;
    barraExport.hidden = true;
    mostrarEtapa(4);
    if (estado.modoVoz === "audio" && estado.audioBuffer) sincronizarAudioComTempo();
    desenharAtual();
    atualizarTempoUI();
    atualizarListaCenas();
  }
  btnIr4.addEventListener("click", abrirEtapa4);

  async function exportarVideo() {
    if (!estado.plano || estado.exportando) return;
    pausarPreview();
    estado.exportando = true;
    btnExportar.disabled = true;
    btnExportar.textContent = "Gravando…";
    baixarVideo.hidden = true;
    barraExport.hidden = false;
    progressoExport.style.width = "0%";
    statusExport.textContent = "Preparando a gravação…";
    var audioCtxExport = null;
    try {
      var mime = AF.escolherMime();
      if (!mime) throw new Error("este navegador não suporta gravação de vídeo. Use o Chrome ou o Edge atualizado.");
      var tela = document.createElement("canvas");
      tela.width = 1080; tela.height = 1920;
      var tctx = tela.getContext("2d", { alpha: false });
      var stream = tela.captureStream(30);
      var partidaAudio = 0;
      if (estado.modoVoz === "audio" && estado.audioBuffer) {
        audioCtxExport = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtxExport.state === "suspended") await audioCtxExport.resume();
        var destino = audioCtxExport.createMediaStreamDestination();
        var fonte = audioCtxExport.createBufferSource();
        fonte.buffer = estado.audioBuffer;
        fonte.connect(destino);
        destino.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
        partidaAudio = audioCtxExport.currentTime + 0.12;
        fonte.start(partidaAudio);
      }
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000, audioBitsPerSecond: 160000 });
      var pedacos = [];
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) pedacos.push(ev.data); };
      var parou = new Promise(function (res) { rec.onstop = res; });
      rec.start(400);
      var t0 = performance.now();
      var duracao = estado.plano.duracao;
      statusExport.textContent = "Gravando em tempo real… mantenha esta aba aberta.";
      await new Promise(function (resolve) {
        function desenha() {
          var t = audioCtxExport ? (audioCtxExport.currentTime - partidaAudio) : (performance.now() - t0) / 1000;
          var tt = Math.min(Math.max(t, 0), duracao);
          AF.desenharQuadro(tctx, tt, estado.plano);
          progressoExport.style.width = Math.round((tt / duracao) * 100) + "%";
          if (t >= duracao + 0.03) { resolve(); return; }
          requestAnimationFrame(desenha);
        }
        requestAnimationFrame(desenha);
      });
      await new Promise(function (r) { setTimeout(r, 200); });
      rec.stop();
      await parou;
      stream.getTracks().forEach(function (t) { t.stop(); });
      var blob = new Blob(pedacos, { type: mime.split(";")[0] });
      if (!blob.size) throw new Error("a gravação saiu vazia. Tente novamente.");
      var ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
      if (baixarVideo.dataset.url) { try { URL.revokeObjectURL(baixarVideo.dataset.url); } catch (e) {} }
      var url = URL.createObjectURL(blob);
      baixarVideo.dataset.url = url;
      baixarVideo.href = url;
      baixarVideo.download = "historia-anima-facil." + ext;
      baixarVideo.hidden = false;
      baixarVideo.textContent = "Baixar vídeo (" + ext.toUpperCase() + " · " + (blob.size / 1048576).toFixed(1).replace(".", ",") + " MB)";
      progressoExport.style.width = "100%";
      statusExport.textContent = "Vídeo pronto! O download deve começar sozinho — se não começar, toque em Baixar vídeo.";
      try { baixarVideo.click(); } catch (e) {}
    } catch (e) {
      statusExport.textContent = "Não deu para gravar: " + (e && e.message ? e.message : "erro desconhecido");
    } finally {
      if (audioCtxExport) { try { audioCtxExport.close(); } catch (e) {} }
      estado.exportando = false;
      btnExportar.disabled = false;
      btnExportar.textContent = "Gravar vídeo";
    }
  }
  btnExportar.addEventListener("click", exportarVideo);

  btnRecomecar.addEventListener("click", function () {
    if (estado.gravandoVoz) pararGravacao();
    pausarPreview();
    limparAudio();
    estado.texto = ""; estado.linhas = []; estado.plano = null; estado.analise = null; estado.tempo = 0;
    estado.modoVoz = null; estado.personagem = { tipo: "builtin", id: "gato" }; estado.cenario = { tipo: "builtin", id: "cidade" };
    estado.customPersonagem = null; estado.customCenario = null;
    elHistoria.value = "";
    previaPersonagem.hidden = true; previaCenario.hidden = true;
    previaPersonagem.classList.remove("custom-ativa"); previaCenario.classList.remove("custom-ativa");
    statusExport.textContent = ""; baixarVideo.hidden = true; barraExport.hidden = true;
    atualizarContador();
    mostrarEtapa(1);
  });

  /* ================= INICIALIZAÇÃO ================= */
  usuario.textContent = sessao.email;
  btnSair.addEventListener("click", function () {
    window.AF_AUTH.sair();
    location.href = "index.html";
  });

  try {
    var rascunho = localStorage.getItem("af.rascunho");
    if (rascunho) elHistoria.value = rascunho;
  } catch (e) {}
  atualizarContador();
  construirGrades();
  atualizarBotoesVoz();
  requestAnimationFrame(quadro);
})();
