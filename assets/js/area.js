/* Anima Fácil — área de membros (protegida por sessão local) */
(function () {
  "use strict";
  var sessao = window.AF_AUTH.proteger();
  if (!sessao) return;

  var $ = function (id) { return document.getElementById(id); };

  var nome = sessao.email.split("@")[0].replace(/[._-]+/g, " ").trim();
  $("nomeUsuario").textContent = nome || "criador";
  $("resumoPlano").textContent = sessao.kit
    ? "Montador liberado e Kit Historinha incluso no seu acesso."
    : "Montador liberado. O Kit Historinha ainda pode ser incluído no seu acesso.";

  var seloKit = $("seloKit");
  if (sessao.kit) {
    seloKit.textContent = "Liberado";
    seloKit.classList.remove("bloqueado");
    seloKit.classList.add("livre");
    $("kitSim").hidden = false;
    $("kitNao").hidden = true;
  } else {
    seloKit.textContent = "Não incluso";
    seloKit.classList.add("bloqueado");
    $("cardKit").classList.add("bloqueado");
    $("kitSim").hidden = true;
    $("kitNao").hidden = false;
  }

  $("btnSair").addEventListener("click", function () {
    window.AF_AUTH.sair();
    location.href = "index.html";
  });
})();
