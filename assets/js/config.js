/* Anima Fácil — configuração central do site e do Montador.
   Tudo que muda com facilidade (nome, preço, links) fica aqui. */
window.AF_CONFIG = {
  marca: "Anima Fácil",
  produto: "Montador de Historinha",
  preco: 19.9,
  precoKit: 9.9,
  // Quando você tiver o link real de pagamento (GG Checkout, Kiwify, Hotmart...),
  // cole ele aqui. Se ficar vazio, os botões usam o checkout simulado (checkout.html).
  checkoutUrl: "",
  // Código de acesso de demonstração (funciona sem passar pelo checkout).
  codigoDemo: "ANIMA-DEMO",
  video: { largura: 1080, altura: 1920, fps: 30 },
  // História usada como exemplo no Montador (e na prévia da página inicial).
  exemplo: [
    "Todo mundo naquela cidade",
    "queria ficar rico sem fazer nada.",
    "Aí o padeiro inventou um pão",
    "que só crescia à meia-noite.",
    "O padeiro ficou rico.",
    "O vizinho abriu uma padaria igual.",
    "O pão não cresceu.",
    "Porque o segredo não era o pão.",
    "Era o relógio do forno."
  ]
};
