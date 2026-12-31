/* Anima Fácil — tela de login (demonstração local) */
(function () {
  "use strict";
  var params = new URLSearchParams(location.search);
  var next = params.get("next") || "area.html";
  // Aceita apenas páginas do próprio site como destino depois do login.
  if (!/^[a-z0-9._-]+\.html(\?.*)?$/i.test(next)) next = "area.html";

  var email = document.getElementById("email");
  var codigo = document.getElementById("codigo");
  var msg = document.getElementById("msgEntrar");
  var form = document.getElementById("formEntrar");
  var botao = document.getElementById("btnEntrar");

  if (params.get("email")) email.value = params.get("email");
  if (params.get("codigo")) codigo.value = params.get("codigo");

  function mostrarErro(texto) {
    msg.textContent = texto;
    msg.hidden = false;
  }

  function tentar(silencioso) {
    var r = window.AF_AUTH.entrar(email.value, codigo.value);
    if (!r.ok) {
      if (!silencioso) mostrarErro(r.erro);
      return false;
    }
    msg.hidden = true;
    botao.disabled = true;
    botao.textContent = "Entrando…";
    location.href = next;
    return true;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    tentar(false);
  });

  if (params.get("auto") === "1" && params.get("email") && params.get("codigo")) {
    tentar(true);
  }
})();
