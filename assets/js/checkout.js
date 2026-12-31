/* Anima Fácil — checkout simulado (demonstração do fluxo de compra -> código -> login) */
(function () {
  "use strict";
  var CFG = window.AF_CONFIG;
  var addKit = document.getElementById("addKit");
  var linhaKit = document.getElementById("linhaKit");
  var total = document.getElementById("totalCheckout");
  var form = document.getElementById("formCheckout");
  var msg = document.getElementById("msgCheckout");
  var botao = form.querySelector('button[type="submit"]');

  function brl(v) {
    return "R$ " + Number(v).toFixed(2).replace(".", ",");
  }
  function valorTotal() {
    return CFG.preco + (addKit.checked ? CFG.precoKit : 0);
  }
  function atualizar() {
    var kit = addKit.checked;
    linhaKit.hidden = !kit;
    total.textContent = brl(valorTotal());
    botao.textContent = "Pagar " + brl(valorTotal()) + " e liberar acesso";
  }
  function mostrarErro(texto) {
    msg.textContent = texto;
    msg.hidden = false;
  }

  var params = new URLSearchParams(location.search);
  if (params.get("kit") === "1") addKit.checked = true;
  addKit.addEventListener("change", atualizar);
  atualizar();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    msg.hidden = true;
    var nome = document.getElementById("nome").value.trim();
    var email = document.getElementById("emailCheckout").value.trim();
    if (nome.length < 2) { mostrarErro("Digite o seu nome."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { mostrarErro("Digite um e-mail válido para receber o acesso."); return; }

    botao.disabled = true;
    botao.textContent = "Confirmando o pagamento…";

    // Simula a confirmação do checkout. No sistema real, quem gera o código
    // é o webhook do seu gateway de pagamento (GG Checkout, Kiwify, Stripe...).
    setTimeout(function () {
      var registro = window.AF_AUTH.criarCodigo(email, addKit.checked);
      document.getElementById("gradeCheckout").hidden = true;
      document.getElementById("sucessoCheckout").hidden = false;
      document.getElementById("codigoGerado").textContent = registro.codigo;
      document.getElementById("linkEntrarAgora").href =
        "entrar.html?email=" + encodeURIComponent(email) +
        "&codigo=" + encodeURIComponent(registro.codigo) +
        "&auto=1&next=area.html";
      try { sessionStorage.setItem("af.ultimoEmail", email); } catch (err) {}
    }, 650);
  });
})();
