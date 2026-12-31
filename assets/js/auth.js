/* Anima Fácil — acesso local (demonstração).
   Em produção, troque por um backend (Supabase, Firebase, API própria):
   o checkout confirma o pagamento, gera o acesso e envia o link por e-mail. */
(function (global) {
  var CFG = global.AF_CONFIG || {};
  var CHAVE_SESSAO = "af.sessao";
  var CHAVE_CODIGOS = "af.codigos";

  function ler(chave, padrao) {
    try {
      var v = JSON.parse(localStorage.getItem(chave));
      return v == null ? padrao : v;
    } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) {}
  }

  function listaCodigos() { return ler(CHAVE_CODIGOS, []); }

  function gerarCodigo() {
    var letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var parte = function (n) {
      var s = "";
      for (var i = 0; i < n; i++) s += letras[Math.floor(Math.random() * letras.length)];
      return s;
    };
    return "AF-" + parte(4) + "-" + parte(4);
  }

  function criarCodigo(email, kit) {
    var codigos = listaCodigos();
    var codigo = gerarCodigo();
    var registro = {
      codigo: codigo,
      email: email || "",
      kit: !!kit,
      criadoEm: new Date().toISOString()
    };
    codigos.push(registro);
    gravar(CHAVE_CODIGOS, codigos);
    return registro;
  }

  function normalizar(c) { return String(c || "").trim().toUpperCase(); }

  function acharCodigo(codigo) {
    var c = normalizar(codigo);
    if (!c) return null;
    if (CFG.codigoDemo && c === normalizar(CFG.codigoDemo)) {
      return { codigo: c, email: "", kit: true, demo: true };
    }
    var lista = listaCodigos();
    for (var i = 0; i < lista.length; i++) {
      if (normalizar(lista[i].codigo) === c) return lista[i];
    }
    return null;
  }

  function entrar(email, codigo) {
    email = String(email || "").trim();
    var registro = acharCodigo(codigo);
    if (!email || email.indexOf("@") < 1) {
      return { ok: false, erro: "Digite um e-mail válido." };
    }
    if (!registro) {
      return { ok: false, erro: "Código de acesso não encontrado. Confira as letras ou fale com a gente." };
    }
    var sessao = {
      email: email,
      codigo: registro.codigo,
      kit: !!registro.kit,
      demo: !!registro.demo,
      desde: new Date().toISOString()
    };
    gravar(CHAVE_SESSAO, sessao);
    return { ok: true, sessao: sessao };
  }

  function sessao() {
    var s = ler(CHAVE_SESSAO, null);
    if (!s || !s.email || !s.codigo) return null;
    return s;
  }

  function sair() {
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) {}
  }

  // Protege uma página: sem sessão, vai para o login e volta depois.
  function proteger() {
    var s = sessao();
    if (s) return s;
    var aqui = location.pathname.split("/").pop() || "area.html";
    location.replace("entrar.html?next=" + encodeURIComponent(aqui + location.search));
    return null;
  }

  // Sempre que uma página protegida é aberta, tenta manter a sessão válida.
  global.AF_AUTH = {
    criarCodigo: criarCodigo,
    acharCodigo: acharCodigo,
    entrar: entrar,
    sessao: sessao,
    sair: sair,
    proteger: proteger
  };
})(window);
