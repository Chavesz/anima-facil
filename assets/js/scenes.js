/* Anima Fácil — cenários e personagens desenhados por código (sem imagens externas, sem IA).
   Cenários: desenhados em 1080 x 1920.
   Personagens: desenhados em uma caixa 600 x 700, com fundo transparente. */
(function (global) {
  "use strict";

  var TINTA = "#1c2140";

  /* ---------- utilitários de desenho ---------- */
  function traco(ctx, lw, cor) {
    ctx.strokeStyle = cor || TINTA;
    ctx.lineWidth = lw || 10;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
  }
  function circ(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { traco(ctx, lw); ctx.stroke(); }
  }
  function elip(ctx, x, y, rx, ry, fill, stroke, lw, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { traco(ctx, lw); ctx.stroke(); }
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function bloco(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { traco(ctx, lw); ctx.stroke(); }
  }
  function gordo(ctx, pts, fill, stroke, lw) {
    // polígono fechado com cantos arredondados (via curvas pelos pontos médios)
    var n = pts.length, i, a, b, m;
    ctx.beginPath();
    m = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
    ctx.moveTo(m[0], m[1]);
    for (i = 0; i < n; i++) {
      a = pts[i];
      b = pts[(i + 1) % n];
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { traco(ctx, lw); ctx.stroke(); }
  }
  function linha(ctx, pts, cor, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    traco(ctx, lw, cor);
    ctx.stroke();
  }
  function grad(ctx, x0, y0, x1, y1, paradas) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < paradas.length; i++) g.addColorStop(paradas[i][0], paradas[i][1]);
    return g;
  }
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function nuvem(ctx, x, y, s, cor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = cor || "rgba(255,255,255,.94)";
    ctx.beginPath(); ctx.ellipse(0, 0, 78, 40, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-66, 12, 48, 28, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.ellipse(70, 10, 56, 30, 0, 0, 6.3); ctx.fill();
    ctx.restore();
  }
  function olho(ctx, x, y, r, corPupila) {
    circ(ctx, x, y, r, "#ffffff");
    circ(ctx, x, y + 2, r * 0.5, corPupila || TINTA, false);
    circ(ctx, x - r * 0.18, y - r * 0.2, r * 0.17, "#ffffff", false);
  }
  function bochecha(ctx, x, y, rx) {
    elip(ctx, x, y, rx || 26, 15, "rgba(255,120,135,.42)", false);
  }

  /* =========================================================
     CENÁRIOS (1080 x 1920)
     ========================================================= */
  var cenarios = {};

  cenarios.cidade = {
    nome: "Cidade",
    desenhar: function (ctx, W, H) {
      ctx.fillStyle = grad(ctx, 0, 0, 0, H * 0.7, [[0, "#5fb3ff"], [0.6, "#bfe3ff"], [1, "#eaf6ff"]]);
      ctx.fillRect(0, 0, W, H);
      // sol
      circ(ctx, 840, 320, 190, "rgba(255,224,138,.35)", false);
      circ(ctx, 840, 320, 112, "#ffe08a", false);
      // nuvens
      nuvem(ctx, 230, 300, 1.05);
      nuvem(ctx, 760, 560, 0.8);
      nuvem(ctx, 480, 230, 0.62);
      // prédios ao fundo
      var fundo = [[40, 700, 150, 800], [190, 820, 130, 700], [470, 760, 140, 760], [820, 720, 150, 800], [960, 840, 120, 680]];
      for (var i = 0; i < fundo.length; i++) {
        ctx.fillStyle = "#b4d5f2";
        ctx.fillRect(fundo[i][0], fundo[i][1], fundo[i][2], fundo[i][3]);
      }
      // prédio esquerdo
      ctx.fillStyle = "#ff9f6e";
      ctx.fillRect(-10, 600, 320, 900);
      ctx.fillStyle = "#f08a55";
      rr(ctx, -10, 570, 340, 46, 18); ctx.fill();
      ctx.fillStyle = "#fff3c4";
      for (var ly = 0; ly < 5; ly++) for (var lx = 0; lx < 3; lx++) rr(ctx, 26 + lx * 95, 680 + ly * 140, 62, 86, 12), ctx.fill();
      // prédio direito
      ctx.fillStyle = "#6c8cff";
      ctx.fillRect(790, 680, 310, 820);
      ctx.fillStyle = "#5876e8";
      rr(ctx, 780, 650, 330, 44, 16); ctx.fill();
      ctx.fillStyle = "#dce6ff";
      for (var ry = 0; ry < 5; ry++) for (var rx2 = 0; rx2 < 3; rx2++) rr(ctx, 830 + rx2 * 90, 760 + ry * 140, 58, 84, 12), ctx.fill();
      // prédio central
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(360, 900, 360, 620);
      ctx.fillStyle = "#f5b93a";
      rr(ctx, 350, 872, 380, 48, 18); ctx.fill();
      ctx.fillStyle = "#2b3358";
      for (var cy = 0; cy < 4; cy++) for (var cx = 0; cx < 4; cx++) rr(ctx, 395 + cx * 78, 960 + cy * 120, 52, 70, 10), ctx.fill();
      // calçada e rua
      ctx.fillStyle = "#cfd8e6";
      ctx.fillRect(0, 1440, W, 90);
      ctx.fillStyle = grad(ctx, 0, 1520, 0, H, [[0, "#76839c"], [1, "#44506a"]]);
      ctx.fillRect(0, 1520, W, 400);
      ctx.fillStyle = "rgba(255,255,255,.5)";
      for (var d = 0; d < 4; d++) rr(ctx, 80 + d * 260, 1710, 140, 22, 11), ctx.fill();
      // arbustos
      circ(ctx, 120, 1400, 62, "#4fbf73", true, 10);
      circ(ctx, 180, 1420, 48, "#63d488", true, 10);
      circ(ctx, 980, 1400, 58, "#4fbf73", true, 10);
      circ(ctx, 925, 1422, 44, "#63d488", true, 10);
    }
  };

  cenarios.quarto = {
    nome: "Quarto",
    desenhar: function (ctx, W, H) {
      ctx.fillStyle = grad(ctx, 0, 0, 0, H * 0.72, [[0, "#cbb8f2"], [1, "#efe3ff"]]);
      ctx.fillRect(0, 0, W, H);
      // chão de madeira
      ctx.fillStyle = grad(ctx, 0, H * 0.72, 0, H, [[0, "#b98255"], [1, "#966741"]]);
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
      ctx.strokeStyle = "rgba(80,45,20,.25)";
      ctx.lineWidth = 6;
      for (var i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, H * 0.72 + 70 + i * 78);
        ctx.lineTo(W, H * 0.72 + 70 + i * 78);
        ctx.stroke();
      }
      // janela com noite
      bloco(ctx, 76, 190, 350, 460, 30, "#ffffff", true, 10);
      bloco(ctx, 100, 214, 302, 412, 18, "#1d2a5e", false);
      circ(ctx, 330, 300, 46, "#ffe38f", false);
      var r = rng(7);
      for (var s = 0; s < 16; s++) circ(ctx, 118 + r() * 262, 232 + r() * 200, 3 + r() * 3, "rgba(255,255,255,.85)", false);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(251, 214); ctx.lineTo(251, 626); ctx.moveTo(100, 420); ctx.lineTo(402, 420); ctx.stroke();
      bloco(ctx, 440, 180, 48, 480, 20, "#ff8f9c", true, 10);
      bloco(ctx, 20, 180, 48, 480, 20, "#ff8f9c", true, 10);
      // quadro
      bloco(ctx, 760, 290, 230, 290, 22, "#ffffff", true, 10);
      bloco(ctx, 786, 316, 178, 238, 12, "#ffe7c2", false);
      circ(ctx, 875, 420, 52, "#ffd23f", true, 8);
      linha(ctx, [[816, 520], [860, 470], [900, 500], [940, 452]], "#ff7a8a", 14);
      // tapete
      elip(ctx, W / 2, 1660, 450, 150, "#ffb3c7", true, 10);
      elip(ctx, W / 2, 1660, 330, 100, "#ffd0dd", false);
      // planta
      bloco(ctx, 905, 1310, 110, 140, 24, "#ff8f6b", true, 10);
      elip(ctx, 960, 1220, 48, 105, "#4fbf73", true, 10, -0.35);
      elip(ctx, 905, 1240, 42, 92, "#63d488", true, 10, 0.45);
      elip(ctx, 1005, 1250, 38, 84, "#3fa861", true, 10, 0.75);
      // luminária
      bloco(ctx, 96, 1320, 26, 160, 12, "#3a3f66", true, 8);
      gordo(ctx, [[55, 1265], [150, 1265], [180, 1345], [30, 1345]], "#ffd23f", true, 10);
    }
  };

  cenarios.festa = {
    nome: "Festa",
    desenhar: function (ctx, W, H) {
      ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, "#281a66"], [0.55, "#56299f"], [1, "#7b3fc4"]]);
      ctx.fillRect(0, 0, W, H);
      // luzes
      var r = rng(21);
      var luzes = [[180, 380, 420, "255,210,63"], [900, 560, 460, "255,122,138"], [520, 980, 520, "94,230,255"]];
      for (var l = 0; l < luzes.length; l++) {
        var g = ctx.createRadialGradient(luzes[l][0], luzes[l][1], 0, luzes[l][0], luzes[l][1], luzes[l][2]);
        g.addColorStop(0, "rgba(" + luzes[l][3] + ",.22)");
        g.addColorStop(1, "rgba(" + luzes[l][3] + ",0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      // bandeirinhas
      var cores = ["#ffd23f", "#ff7a8a", "#5ee6ff", "#7bd67b", "#ff9f6e"];
      for (var fileira = 0; fileira < 2; fileira++) {
        var y0 = 150 + fileira * 95, amp = 46 + fileira * 14;
        ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 6;
        ctx.beginPath();
        for (var x = 0; x <= W; x += 12) {
          var y = y0 + Math.sin((x / W) * Math.PI * (2 + fileira)) * amp;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
        for (var bx = 40 + fileira * 30, k = 0; bx < W; bx += 86, k++) {
          var by = y0 + Math.sin((bx / W) * Math.PI * (2 + fileira)) * amp;
          gordo(ctx, [[bx - 30, by], [bx + 30, by], [bx, by + 66]], cores[(k + fileira) % cores.length], false);
        }
      }
      // balões
      function balao(x, y, cor) {
        ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x, y + 120); ctx.quadraticCurveTo(x + 30, y + 300, x - 10, y + 460); ctx.stroke();
        elip(ctx, x, y, 92, 112, cor, true, 10);
        gordo(ctx, [[x - 18, y + 108], [x + 18, y + 108], [x, y + 138]], cor, true, 8);
        elip(ctx, x - 34, y - 42, 16, 30, "rgba(255,255,255,.45)", false, 0, -0.5);
      }
      balao(130, 700, "#ff6b81");
      balao(70, 920, "#ffd23f");
      balao(950, 660, "#5ee6ff");
      balao(1010, 880, "#ff9f6e");
      // confete
      for (var c = 0; c < 70; c++) {
        var cx = r() * W, cy = r() * H, rot = r() * 6.3, cor = cores[Math.floor(r() * cores.length)];
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        ctx.fillStyle = cor; ctx.globalAlpha = 0.55 + r() * 0.4;
        rr(ctx, -9, -5, 18, 10, 4); ctx.fill();
        ctx.restore();
      }
      // chão
      ctx.fillStyle = "rgba(20,12,58,.55)";
      ctx.beginPath(); ctx.ellipse(W / 2, 1860, 640, 220, 0, 0, 6.3); ctx.fill();
      elip(ctx, W / 2, 1720, 470, 90, "rgba(255,255,255,.08)", false);
    }
  };

  cenarios.floresta = {
    nome: "Floresta",
    desenhar: function (ctx, W, H) {
      ctx.fillStyle = grad(ctx, 0, 0, 0, H * 0.72, [[0, "#8fe3dd"], [0.6, "#d4f7ef"], [1, "#f4fff9"]]);
      ctx.fillRect(0, 0, W, H);
      circ(ctx, 840, 270, 160, "rgba(255,242,168,.45)", false);
      circ(ctx, 840, 270, 92, "#fff2a8", false);
      nuvem(ctx, 250, 320, 0.9);
      // morros
      elip(ctx, 240, 1180, 640, 300, "#a9e3a0", false);
      elip(ctx, 880, 1240, 600, 280, "#86d38c", false);
      // árvores ao fundo
      function arvore(x, base, s, c1, c2, c3) {
        bloco(ctx, x - 30 * s, base - 300 * s, 60 * s, 300 * s, 18 * s, "#8a5a3b", true, 9 * s);
        circ(ctx, x - 62 * s, base - 330 * s, 92 * s, c1, true, 9 * s);
        circ(ctx, x + 62 * s, base - 330 * s, 92 * s, c2, true, 9 * s);
        circ(ctx, x, base - 420 * s, 112 * s, c3, true, 9 * s);
      }
      arvore(250, 1200, 0.78, "#66c98a", "#58bd7c", "#74d497");
      arvore(830, 1210, 0.74, "#66c98a", "#58bd7c", "#74d497");
      arvore(520, 1150, 0.55, "#8bd9a4", "#7ccf97", "#97e3af");
      // chão
      ctx.fillStyle = grad(ctx, 0, 1360, 0, H, [[0, "#6fd18a"], [1, "#3f9f63"]]);
      ctx.fillRect(0, 1400, W, H - 1400);
      ctx.beginPath(); ctx.ellipse(W / 2, 1400, 760, 90, 0, 0, 6.3); ctx.fill();
      arvore(95, 1480, 1.3, "#3fae6a", "#359e5e", "#4fc07c");
      arvore(985, 1470, 1.35, "#3fae6a", "#359e5e", "#4fc07c");
      // flores
      var r = rng(33);
      for (var i = 0; i < 26; i++) {
        var fx = 40 + r() * 1000, fy = 1500 + r() * 380;
        if (fx > 280 && fx < 800) continue;
        circ(ctx, fx, fy, 9 + r() * 6, ["#ffffff", "#ffd23f", "#ff9fbd"][Math.floor(r() * 3)], true, 5);
      }
      // cogumelo
      bloco(ctx, 150, 1670, 46, 90, 16, "#fff3df", true, 9);
      elip(ctx, 173, 1672, 82, 50, "#ff6b6b", true, 9);
      circ(ctx, 140, 1662, 11, "#fff", false);
      circ(ctx, 195, 1652, 8, "#fff", false);
      circ(ctx, 210, 1680, 9, "#fff", false);
    }
  };

  cenarios.praia = {
    nome: "Praia",
    desenhar: function (ctx, W, H) {
      ctx.fillStyle = grad(ctx, 0, 0, 0, H * 0.52, [[0, "#5fc2ff"], [0.65, "#c9edff"], [1, "#fff0d2"]]);
      ctx.fillRect(0, 0, W, H);
      circ(ctx, 810, 380, 190, "rgba(255,224,138,.4)", false);
      circ(ctx, 810, 380, 110, "#ffe08a", false);
      nuvem(ctx, 260, 300, 1);
      nuvem(ctx, 620, 210, 0.6);
      // mar
      ctx.fillStyle = grad(ctx, 0, 950, 0, 1380, [[0, "#1f97dc"], [1, "#63cdf3"]]);
      ctx.fillRect(0, 960, W, 440);
      // ondas
      for (var i = 0; i < 3; i++) {
        ctx.strokeStyle = "rgba(255,255,255," + (0.5 - i * 0.12) + ")"; ctx.lineWidth = 10 - i * 2;
        ctx.beginPath();
        for (var x = 0; x <= W; x += 14) {
          var y = 1040 + i * 85 + Math.sin(x / 70 + i * 2) * 16;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // areia
      ctx.fillStyle = grad(ctx, 0, 1360, 0, H, [[0, "#ffe4ab"], [1, "#f0c47a"]]);
      ctx.fillRect(0, 1370, W, H - 1370);
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath();
      for (var wx = 0; wx <= W; wx += 14) {
        var wy = 1376 + Math.sin(wx / 60) * 14;
        wx === 0 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy);
      }
      ctx.lineTo(W, 1410); ctx.lineTo(0, 1410); ctx.closePath(); ctx.fill();
      // palmeira
      ctx.strokeStyle = "#9c6238"; ctx.lineWidth = 46; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(180, 1560); ctx.quadraticCurveTo(110, 1230, 215, 950); ctx.stroke();
      ctx.strokeStyle = "#7d4b28"; ctx.lineWidth = 24;
      ctx.beginPath(); ctx.moveTo(180, 1560); ctx.quadraticCurveTo(110, 1230, 215, 950); ctx.stroke();
      var folhas = [[-1.05, 0.8], [-0.35, 0.95], [0.3, 0.9], [0.95, 0.8], [-1.5, 0.65], [1.45, 0.62]];
      for (var f = 0; f < folhas.length; f++) {
        ctx.save(); ctx.translate(215, 950); ctx.rotate(folhas[f][0]);
        elip(ctx, 130 * folhas[f][1], 0, 150 * folhas[f][1], 40, "#3fae6a", true, 9);
        ctx.restore();
      }
      circ(ctx, 200, 975, 26, "#8a5a3b", true, 8);
      circ(ctx, 245, 990, 24, "#8a5a3b", true, 8);
      // bola de praia
      circ(ctx, 880, 1650, 105, "#ffffff", true, 10);
      ctx.save();
      ctx.beginPath(); ctx.arc(880, 1650, 100, 0, 6.3); ctx.clip();
      ctx.fillStyle = "#ff6b81"; ctx.beginPath(); ctx.moveTo(880, 1650); ctx.arc(880, 1650, 110, -0.5, 0.45); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5ee6ff"; ctx.beginPath(); ctx.moveTo(880, 1650); ctx.arc(880, 1650, 110, 0.65, 1.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(880, 1650); ctx.arc(880, 1650, 110, 1.85, 2.7); ctx.closePath(); ctx.fill();
      ctx.restore();
      // estrela do mar
      ctx.save(); ctx.translate(700, 1780); ctx.rotate(0.3);
      ctx.fillStyle = "#ff9f6e"; ctx.strokeStyle = TINTA; ctx.lineWidth = 8; ctx.lineJoin = "round";
      ctx.beginPath();
      for (var p = 0; p < 10; p++) {
        var ang = (Math.PI / 5) * p - Math.PI / 2, rad = p % 2 ? 28 : 62;
        ctx[p ? "lineTo" : "moveTo"](Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  };

  /* =========================================================
     PERSONAGENS (caixa 600 x 700)
     ========================================================= */
  var personagens = {};

  personagens.gato = {
    nome: "Mimi",
    tipo: "Gata",
    desenhar: function (ctx) {
      // rabo
      ctx.beginPath(); ctx.moveTo(420, 560); ctx.quadraticCurveTo(565, 545, 540, 410);
      traco(ctx, 64); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(420, 560); ctx.quadraticCurveTo(565, 545, 540, 410);
      traco(ctx, 42, "#f6a04d"); ctx.stroke();
      // orelhas
      gordo(ctx, [[168, 185], [150, 42], [286, 118]], "#f6a04d", true, 10);
      gordo(ctx, [[432, 185], [450, 42], [314, 118]], "#f6a04d", true, 10);
      gordo(ctx, [[190, 146], [182, 82], [244, 118]], "#ffb3c1", false);
      gordo(ctx, [[410, 146], [418, 82], [356, 118]], "#ffb3c1", false);
      // corpo
      elip(ctx, 300, 505, 150, 158, "#f6a04d", true, 10);
      elip(ctx, 300, 528, 92, 110, "#ffe8c9", false);
      elip(ctx, 225, 662, 62, 28, "#f6a04d", true, 10);
      elip(ctx, 375, 662, 62, 28, "#f6a04d", true, 10);
      // cabeça
      circ(ctx, 300, 255, 150, "#f6a04d", true, 10);
      // listras
      linha(ctx, [[270, 128], [276, 160]], "#d97f2b", 12);
      linha(ctx, [[300, 120], [300, 156]], "#d97f2b", 12);
      linha(ctx, [[330, 128], [324, 160]], "#d97f2b", 12);
      // olhos
      olho(ctx, 248, 245, 33);
      olho(ctx, 352, 245, 33);
      bochecha(ctx, 205, 305, 26);
      bochecha(ctx, 395, 305, 26);
      // nariz e boca
      gordo(ctx, [[282, 282], [318, 282], [300, 302]], "#ff8fa3", true, 7);
      ctx.beginPath(); ctx.arc(283, 312, 20, 0.1, Math.PI * 0.9); traco(ctx, 9); ctx.stroke();
      ctx.beginPath(); ctx.arc(317, 312, 20, Math.PI * 0.1, Math.PI * 0.9); traco(ctx, 9); ctx.stroke();
      // bigodes
      linha(ctx, [[220, 300], [130, 284]], TINTA, 8);
      linha(ctx, [[220, 322], [128, 326]], TINTA, 8);
      linha(ctx, [[380, 300], [470, 284]], TINTA, 8);
      linha(ctx, [[380, 322], [472, 326]], TINTA, 8);
    }
  };

  personagens.cachorro = {
    nome: "Bolinha",
    tipo: "Cachorro",
    desenhar: function (ctx) {
      // rabo
      ctx.beginPath(); ctx.moveTo(425, 520); ctx.quadraticCurveTo(550, 500, 520, 380);
      traco(ctx, 60); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(425, 520); ctx.quadraticCurveTo(550, 500, 520, 380);
      traco(ctx, 38, "#b97745"); ctx.stroke();
      // corpo
      elip(ctx, 300, 510, 146, 150, "#b97745", true, 10);
      elip(ctx, 300, 540, 86, 100, "#f1d2b0", false);
      elip(ctx, 232, 658, 62, 28, "#a86a3c", true, 10);
      elip(ctx, 368, 658, 62, 28, "#a86a3c", true, 10);
      // orelhas
      elip(ctx, 168, 245, 56, 100, "#8f5a33", true, 10, -0.3);
      elip(ctx, 432, 245, 56, 100, "#8f5a33", true, 10, 0.3);
      // cabeça
      circ(ctx, 300, 262, 142, "#b97745", true, 10);
      elip(ctx, 245, 232, 46, 42, "#8f5a33", false);
      // coleira
      bloco(ctx, 200, 372, 200, 36, 18, "#ff6b6b", true, 9);
      circ(ctx, 300, 420, 24, "#ffd23f", true, 8);
      // focinho
      elip(ctx, 300, 318, 86, 60, "#f1d2b0", true, 9);
      elip(ctx, 300, 296, 28, 19, "#2a2238", true, 7);
      linha(ctx, [[300, 314], [300, 334]], TINTA, 8);
      ctx.beginPath(); ctx.arc(280, 332, 22, 0.15, Math.PI * 0.95); traco(ctx, 9); ctx.stroke();
      ctx.beginPath(); ctx.arc(320, 332, 22, Math.PI * 0.05, Math.PI * 0.85); traco(ctx, 9); ctx.stroke();
      gordo(ctx, [[286, 348], [314, 348], [310, 376], [300, 384], [290, 376]], "#ff7a8a", true, 7);
      // olhos
      olho(ctx, 248, 230, 30);
      olho(ctx, 352, 230, 30);
      bochecha(ctx, 205, 308, 24);
      bochecha(ctx, 395, 308, 24);
    }
  };

  personagens.padeiro = {
    nome: "Seu Pão",
    tipo: "Padeiro",
    desenhar: function (ctx) {
      // pernas e sapatos
      bloco(ctx, 236, 590, 52, 86, 20, "#3f4a7a", true, 10);
      bloco(ctx, 312, 590, 52, 86, 20, "#3f4a7a", true, 10);
      elip(ctx, 258, 676, 50, 24, "#2a2f4f", true, 10);
      elip(ctx, 342, 676, 50, 24, "#2a2f4f", true, 10);
      // braços
      linha(ctx, [[214, 452], [140, 560]], TINTA, 58);
      linha(ctx, [[214, 452], [140, 560]], "#ffffff", 40);
      circ(ctx, 138, 568, 30, "#f7c9a3", true, 10);
      linha(ctx, [[386, 452], [460, 560]], TINTA, 58);
      linha(ctx, [[386, 452], [460, 560]], "#ffffff", 40);
      circ(ctx, 462, 568, 30, "#f7c9a3", true, 10);
      // jaleco
      bloco(ctx, 188, 404, 224, 214, 62, "#ffffff", true, 10);
      linha(ctx, [[300, 430], [300, 606]], "#d9deee", 8);
      circ(ctx, 322, 470, 9, "#c9d0e4", true, 5);
      circ(ctx, 322, 520, 9, "#c9d0e4", true, 5);
      circ(ctx, 322, 570, 9, "#c9d0e4", true, 5);
      // lenço vermelho
      gordo(ctx, [[238, 398], [362, 398], [300, 470]], "#ff6b6b", true, 9);
      // orelhas e cabeça
      circ(ctx, 184, 300, 24, "#f7c9a3", true, 10);
      circ(ctx, 416, 300, 24, "#f7c9a3", true, 10);
      circ(ctx, 300, 294, 116, "#f7c9a3", true, 10);
      // chapéu de chef
      circ(ctx, 232, 126, 56, "#ffffff", true, 10);
      circ(ctx, 300, 98, 68, "#ffffff", true, 10);
      circ(ctx, 368, 126, 56, "#ffffff", true, 10);
      bloco(ctx, 196, 146, 208, 52, 22, "#ffffff", true, 10);
      // olhos e sobrancelhas
      olho(ctx, 262, 292, 26);
      olho(ctx, 338, 292, 26);
      linha(ctx, [[238, 256], [276, 250]], "#7a4a28", 11);
      linha(ctx, [[362, 256], [324, 250]], "#7a4a28", 11);
      bochecha(ctx, 222, 334, 24);
      bochecha(ctx, 378, 334, 24);
      // bigode
      elip(ctx, 268, 346, 46, 20, "#7a4a28", true, 8, -0.22);
      elip(ctx, 332, 346, 46, 20, "#7a4a28", true, 8, 0.22);
    }
  };

  personagens.menina = {
    nome: "Lia",
    tipo: "Menina",
    desenhar: function (ctx) {
      // coques
      circ(ctx, 172, 150, 50, "#3a2a55", true, 10);
      circ(ctx, 428, 150, 50, "#3a2a55", true, 10);
      bloco(ctx, 146, 186, 54, 22, 11, "#ffd23f", true, 7);
      bloco(ctx, 400, 186, 54, 22, 11, "#ffd23f", true, 7);
      // pernas e sapatos
      bloco(ctx, 262, 588, 32, 78, 16, "#f7c9a3", true, 9);
      bloco(ctx, 306, 588, 32, 78, 16, "#f7c9a3", true, 9);
      elip(ctx, 276, 672, 40, 22, "#ff6b8a", true, 9);
      elip(ctx, 324, 672, 40, 22, "#ff6b8a", true, 9);
      // braços
      linha(ctx, [[216, 470], [158, 560]], TINTA, 46);
      linha(ctx, [[216, 470], [158, 560]], "#f7c9a3", 30);
      linha(ctx, [[384, 470], [442, 560]], TINTA, 46);
      linha(ctx, [[384, 470], [442, 560]], "#f7c9a3", 30);
      // vestido
      gordo(ctx, [[240, 408], [360, 408], [420, 610], [180, 610]], "#ffd23f", true, 10);
      circ(ctx, 300, 430, 20, "#ff7a8a", true, 8);
      // cabelo de trás
      circ(ctx, 300, 262, 150, "#3a2a55", true, 10);
      // cabeça
      circ(ctx, 300, 290, 108, "#f7c9a3", true, 10);
      // franja
      ctx.beginPath(); ctx.arc(300, 270, 132, Math.PI * 1.08, Math.PI * 1.92); ctx.quadraticCurveTo(300, 190, 172, 238); ctx.closePath();
      ctx.fillStyle = "#3a2a55"; ctx.fill(); traco(ctx, 10); ctx.stroke();
      // olhos
      olho(ctx, 262, 298, 29);
      olho(ctx, 338, 298, 29);
      linha(ctx, [[246, 266], [276, 258]], "#3a2a55", 8);
      linha(ctx, [[354, 266], [324, 258]], "#3a2a55", 8);
      bochecha(ctx, 222, 336, 24);
      bochecha(ctx, 378, 336, 24);
      // boca
      ctx.beginPath(); ctx.arc(300, 336, 30, 0.2, Math.PI - 0.2); traco(ctx, 9); ctx.stroke();
    }
  };

  personagens.robo = {
    nome: "Zeca",
    tipo: "Robô",
    desenhar: function (ctx) {
      // pernas e pés
      bloco(ctx, 238, 592, 54, 72, 18, "#5b6b9a", true, 10);
      bloco(ctx, 308, 592, 54, 72, 18, "#5b6b9a", true, 10);
      elip(ctx, 258, 672, 68, 28, "#3f4a7a", true, 10);
      elip(ctx, 342, 672, 68, 28, "#3f4a7a", true, 10);
      // braços
      bloco(ctx, 112, 424, 56, 160, 26, "#9fb4d9", true, 10);
      circ(ctx, 140, 592, 34, "#c9d8ef", true, 10);
      bloco(ctx, 432, 424, 56, 160, 26, "#9fb4d9", true, 10);
      circ(ctx, 460, 592, 34, "#c9d8ef", true, 10);
      // corpo
      bloco(ctx, 188, 392, 224, 228, 46, "#9fb4d9", true, 10);
      bloco(ctx, 238, 436, 124, 86, 18, "#1c2140", true, 10);
      // coração no peito
      ctx.save(); ctx.translate(300, 480);
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.bezierCurveTo(-42, -8, -24, -36, 0, -14); ctx.bezierCurveTo(24, -36, 42, -8, 0, 22);
      ctx.fillStyle = "#ff6b81"; ctx.fill(); ctx.restore();
      circ(ctx, 262, 566, 12, "#ffd23f", true, 7);
      circ(ctx, 300, 566, 12, "#5ee6ff", true, 7);
      circ(ctx, 338, 566, 12, "#ff7a8a", true, 7);
      // orelhas laterais
      bloco(ctx, 144, 236, 34, 58, 14, "#5b6b9a", true, 10);
      bloco(ctx, 422, 236, 34, 58, 14, "#5b6b9a", true, 10);
      // antena
      linha(ctx, [[300, 166], [300, 112]], TINTA, 10);
      circ(ctx, 300, 96, 28, "#ffd23f", true, 10);
      // cabeça
      bloco(ctx, 178, 160, 244, 190, 52, "#c9d8ef", true, 10);
      circ(ctx, 248, 246, 30, "#5ee6ff", true, 10);
      circ(ctx, 352, 246, 30, "#5ee6ff", true, 10);
      circ(ctx, 248, 246, 11, "#ffffff", false);
      circ(ctx, 352, 246, 11, "#ffffff", false);
      bloco(ctx, 256, 298, 88, 24, 12, "#1c2140", false);
      for (var i = 0; i < 3; i++) linha(ctx, [[276 + i * 24, 300], [276 + i * 24, 320]], "#c9d8ef", 6);
      bochecha(ctx, 214, 286, 20);
      bochecha(ctx, 386, 286, 20);
    }
  };

  personagens.sapo = {
    nome: "Tau",
    tipo: "Sapo",
    desenhar: function (ctx) {
      // pernas
      elip(ctx, 196, 640, 88, 48, "#5fbf5f", true, 10);
      elip(ctx, 404, 640, 88, 48, "#5fbf5f", true, 10);
      // braços
      elip(ctx, 158, 520, 38, 74, "#6fcf6f", true, 10, 0.42);
      elip(ctx, 442, 520, 38, 74, "#6fcf6f", true, 10, -0.42);
      // corpo
      elip(ctx, 300, 512, 150, 142, "#6fcf6f", true, 10);
      elip(ctx, 300, 545, 96, 92, "#e6f7b0", false);
      // olhos saltados
      circ(ctx, 224, 250, 64, "#7bd67b", true, 10);
      circ(ctx, 376, 250, 64, "#7bd67b", true, 10);
      circ(ctx, 224, 250, 42, "#ffffff", true, 9);
      circ(ctx, 376, 250, 42, "#ffffff", true, 9);
      circ(ctx, 224, 254, 19, TINTA, false);
      circ(ctx, 376, 254, 19, TINTA, false);
      circ(ctx, 217, 246, 7, "#ffffff", false);
      circ(ctx, 369, 246, 7, "#ffffff", false);
      // cabeça
      elip(ctx, 300, 338, 170, 102, "#7bd67b", true, 10);
      // nariz
      circ(ctx, 286, 322, 6, "#2f7a4a", false);
      circ(ctx, 314, 322, 6, "#2f7a4a", false);
      // boca
      ctx.beginPath(); ctx.arc(300, 348, 92, 0.2, Math.PI - 0.2); traco(ctx, 12); ctx.stroke();
      linha(ctx, [[232, 372], [226, 392]], TINTA, 8);
      linha(ctx, [[368, 372], [374, 392]], TINTA, 8);
      bochecha(ctx, 178, 372, 28);
      bochecha(ctx, 422, 372, 28);
    }
  };

  global.AF_SCENES = { cenarios: cenarios, personagens: personagens };
})(window);
