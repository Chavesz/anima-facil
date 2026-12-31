/* Anima Fácil — página de vendas: links de checkout, elenco ao vivo, cabeçalho fixo, revelações e prévia animada */
(function () {
  "use strict";
  var CFG = window.AF_CONFIG || {};

  // Se houver um link real de pagamento configurado, todos os botões de compra vão para ele.
  if (CFG.checkoutUrl) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-checkout]"), function (a) {
      a.href = CFG.checkoutUrl;
    });
  }

  // ---------- elenco: desenha os personagens e cenários reais do Montador ----------
  (function montarElenco() {
    var SC = window.AF_SCENES;
    if (!SC) return;
    var boxP = document.getElementById("elencoPersonagens");
    var boxC = document.getElementById("elencoCenarios");
    if (boxP) {
      Object.keys(SC.personagens).forEach(function (id) {
        var def = SC.personagens[id];
        var fig = document.createElement("figure");
        fig.className = "elenco-pers";
        var medalhao = document.createElement("div");
        medalhao.className = "medalhao";
        var cv = document.createElement("canvas");
        cv.width = 150; cv.height = 175;
        cv.setAttribute("aria-hidden", "true");
        var ctx = cv.getContext("2d");
        ctx.save(); ctx.scale(0.25, 0.25);
        SC.personagens[id].desenhar(ctx);
        ctx.restore();
        medalhao.appendChild(cv);
        var cap = document.createElement("figcaption");
        var b = document.createElement("b"); b.textContent = def.nome;
        var s = document.createElement("span"); s.textContent = def.tipo;
        cap.appendChild(b); cap.appendChild(s);
        fig.appendChild(medalhao); fig.appendChild(cap);
        boxP.appendChild(fig);
      });
    }
    if (boxC) {
      Object.keys(SC.cenarios).forEach(function (id) {
        var def = SC.cenarios[id];
        var fig = document.createElement("figure");
        fig.className = "elenco-cena";
        var cv = document.createElement("canvas");
        cv.width = 216; cv.height = 384;
        cv.setAttribute("aria-hidden", "true");
        var ctx = cv.getContext("2d");
        ctx.save(); ctx.scale(0.2, 0.2);
        SC.cenarios[id].desenhar(ctx, 1080, 1920);
        ctx.restore();
        var cap = document.createElement("figcaption");
        cap.textContent = def.nome;
        fig.appendChild(cv); fig.appendChild(cap);
        boxC.appendChild(fig);
      });
    }
  })();

  // ---------- cabeçalho fixo com fundo ao rolar ----------
  var cabecalho = document.getElementById("cabecalho");
  if (cabecalho) {
    var aoRolar = function () { cabecalho.classList.toggle("fixo", window.scrollY > 24); };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
  }

  // ---------- revelação suave das seções ao rolar ----------
  var reduzirMov = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduzirMov && "IntersectionObserver" in window) {
    var alvos = document.querySelectorAll(
      ".secao-cabeca, .split-lado, .lista-recursos, .elenco-personagens, .elenco-cenarios, .nota-elenco, .painel, .passos-grade, .comparar, .nota-tabela, .preco-cartao, .preco-lado, .faq, .cta-final .container"
    );
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("visivel");
          observador.unobserve(e.target);
        }
      });
    }, { threshold: 0.02, rootMargin: "0px 0px -36px 0px" });
    Array.prototype.forEach.call(alvos, function (el) {
      el.classList.add("revelar");
      observador.observe(el);
    });
  }

  // ---------- prévia animada do hero (motor real do Montador) ----------
  var canvas = document.getElementById("demo");
  if (!canvas || !window.AF || !window.AF_SCENES) return;
  var AF = window.AF;
  var ctx = canvas.getContext("2d");
  var linhas = CFG.exemplo || [];
  var cenas = [], t = 0;
  linhas.forEach(function (linha, i) {
    var dur = AF.clamp(AF.palavrasDaLinha(linha).length * 0.42 + 0.95, 2.0, 5.5);
    cenas.push({
      indice: i, texto: linha, inicio: t, fim: t + dur,
      falaIni: t + 0.14, falaFim: t + dur - 0.16,
      palavras: AF.distribuirPalavras(linha, t + 0.14, t + dur - 0.16)
    });
    t += dur;
  });
  if (!cenas.length) return;

  function cenaEm(tempo) {
    for (var i = 0; i < cenas.length; i++) if (tempo < cenas[i].fim) return cenas[i];
    return cenas[cenas.length - 1];
  }
  var plano = AF.criarPlano({
    cenas: cenas,
    duracao: t,
    fundo: AF.criarFundoCenario("cidade"),
    personagem: AF.criarPersonagemCenario("gato"),
    envelope: function (tempo) {
      // "fala" imaginária só para a prévia: o personagem balança durante cada frase
      var c = cenaEm(tempo);
      if (!c || tempo < c.falaIni || tempo > c.falaFim) return 0.04;
      var u = (tempo - c.falaIni) / Math.max(0.01, c.falaFim - c.falaIni);
      var fala = 0.62 + 0.38 * Math.abs(Math.sin(tempo * 8.1)) + 0.12 * Math.sin(tempo * 3.3 + u * 6);
      var entra = Math.sin(Math.min(1, u * 6) * Math.PI / 2);
      var sai = Math.sin(Math.min(1, (1 - u) * 6) * Math.PI / 2);
      return AF.clamp(fala * entra * sai, 0, 1);
    },
    progresso: false,
    // a prévia da página é menor (540 x 960) para gastar menos e continuar nítida no celular
    largura: 540,
    altura: 960
  });

  var reduzir = reduzirMov;
  var rodando = false, tempo = 0, ultimo = 0, comecou = false;

  function desenhar(tt) { AF.desenharQuadro(ctx, tt, plano); }
  function laco(agora) {
    if (!rodando) return;
    if (!ultimo) ultimo = agora;
    if (agora - ultimo >= 33) {
      var dt = Math.min(0.1, (agora - ultimo) / 1000);
      ultimo = agora;
      tempo += dt;
      if (tempo >= plano.duracao - 0.3) tempo = 0;
      desenhar(tempo);
    }
    requestAnimationFrame(laco);
  }
  function iniciar() {
    if (rodando || reduzir) return;
    rodando = true; ultimo = 0;
    requestAnimationFrame(laco);
  }
  function parar() { rodando = false; }

  function comecar() {
    if (comecou) return;
    comecou = true;
    tempo = 0;
    desenhar(Math.min(1.2, plano.duracao - 0.05));
    if (reduzir) { desenhar(Math.min(2.6, plano.duracao - 0.05)); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) { if (e.isIntersecting) iniciar(); else parar(); });
      }, { threshold: 0.12 }).observe(canvas);
    } else {
      iniciar();
    }
  }

  if (document.fonts && document.fonts.load) {
    document.fonts.load('800 41px "Plus Jakarta Sans"').then(comecar).catch(comecar);
    setTimeout(comecar, 1800);
  } else {
    comecar();
  }
})();
