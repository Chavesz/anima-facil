# Anima Fácil — Montador de Historinha

Sistema completo (site de vendas + Montador + login/área + checkout) para transformar
**texto + voz + desenhos** em vídeo vertical 9:16, **100% no navegador**, sem IA paga e sem
mensalidade — no modelo do "Anima Sem Aparecer", com identidade visual inspirada no projeto
Midas (tinta `#12162b`, ouro `#d9ad5c`, papel `#f7f6f2`, fontes Fraunces + Plus Jakarta Sans).

## No ar

- Site: **https://chavesz.github.io/anima-facil/**
- Login de demonstração: qualquer e-mail + código `ANIMA-DEMO`
- Repositório: **https://github.com/Chavesz/anima-facil** (público, GitHub Pages na branch `main`)

## Como abrir

Não precisa instalar nada. Duas formas:

1. **Duplo clique em `index.html`** — funciona para o site, login e checkout simulado.
2. **Servidor local (recomendado para testar voz e gravação)** — abra o terminal nesta pasta e rode:

   ```powershell
   python -m http.server 8080
   ```

   Depois abra `http://localhost:8080` no Chrome ou Edge. (O microfone e a gravação de vídeo
   funcionam melhor em `http://localhost` do que abrindo o arquivo direto.)

### Testar sem pagar

- **Código de demonstração:** na tela de login (`entrar.html`) use qualquer e-mail e o código
  `ANIMA-DEMO`.
- Ou faça o **checkout simulado** (`checkout.html`): ele gera um código `AF-XXXX-XXXX` e leva
  direto para a área. Nenhuma cobrança real é feita.

## O que tem no projeto

| Arquivo | O que é |
|---|---|
| `index.html` | Página de vendas (hero com prévia animada real, recursos, comparação, preço, FAQ) |
| `montador.html` | O Montador em 4 etapas: história → voz → personagem/cenário → prévia e gravação |
| `checkout.html` | Checkout simulado (R$ 19,90 + Kit Historinha opcional de R$ 9,90) |
| `entrar.html` | Login por e-mail + código de acesso |
| `area.html` | Área de membros (abre o Montador, guia, status do kit) |
| `privacidade.html` | Política de privacidade em linguagem simples |
| `materiais/guia-completo.pdf` | Guia completo (13 páginas A4) — fórmula da história, voz, personagem, passo a passo, plano de 7 dias, números, plataformas e checklist |
| `materiais/kit-historinha.pdf` | Kit Historinha (20 páginas A4) — 30 roteiros prontos, 100 ideias com virada e 100 legendas/títulos |
| `materiais/*.html` | Fontes editáveis dos PDFs (edite e gere de novo com o Chrome, ou peça para eu regerar) |
| `assets/js/config.js` | **Marca, preços, código demo, link do checkout real e história de exemplo** |
| `assets/js/auth.js` | Sessão e códigos de acesso locais (demonstração) |
| `assets/js/core.js` | Motor: análise da voz, corte em cenas, legenda palavra por palavra, animação, desenho |
| `assets/js/scenes.js` | 5 cenários + 6 personagens desenhados por código (nenhuma imagem externa) |
| `assets/js/app.js` | Interface do Montador (gravação, uploads, recorte de fundo, prévia, exportação) |
| `assets/js/landing.js` | Links de compra + prévia animada da página inicial |

## O que o Montador faz

- **Divide a história em cenas** pela pausa da voz: mede o volume do áudio (a cada 20 ms),
  acha os silêncios e encaixa cada cena na pausa mais próxima. Se você demorar mais numa
  frase, ele distribui o tempo proporcionalmente ao tamanho do texto.
- **Frases longas viram cenas curtas automaticamente:** se você colar um parágrafo inteiro
  numa linha, o texto é cortado em fim de frase, vírgula ou a cada ~4–10 palavras (o número
  se adapta à velocidade da fala para nenhuma cena passar de ~4–5 s). Assim a legenda nunca
  cobre a tela nem o personagem.
- **Legenda palavra por palavra** em amarelo, com contorno, quebrando linhas automaticamente.
  O tamanho da fonte se ajusta sozinho para caber em no máximo 2 linhas na parte de baixo.
- **Personagem animado:** balança com a voz (envelope do áudio), respira, dá um pulinho ao
  entrar em cada cena; câmera com zoom/passeio alternado, transição de entrada e barra de
  progresso.
- **Recorte de fundo branco ou verde** por flood fill a partir das bordas + suavização de borda
  (o fundo é detectado pela mediana dos 4 cantos).
- **Voz:** gravação pelo microfone (`MediaRecorder`), upload de arquivo (MP3, WAV, M4A, OGG) ou
  modo "sem voz" (durações estimadas).
- **Imagens:** 6 personagens e 5 cenários inclusos, ou upload dos seus próprios desenhos.
- **Prévia com áudio sincronizado**, linha do tempo arrastável e lista de cenas clicável.
- **Exportação em tempo real:** desenha num canvas 1080×1920, captura com `captureStream` e
  grava com `MediaRecorder` + áudio (`AudioBufferSourceNode` → `MediaStreamDestination`).
  Escolhe MP4 (H.264/AAC) se o navegador suportar; senão grava WebM (o CapCut converte).

## Publicar de graça

O site é 100% estático. Dá para subir a pasta inteira na **Vercel**, **Netlify**, **Cloudflare
Pages** ou **GitHub Pages** (arrastar a pasta ou conectar o repositório). Não precisa de
servidor nem banco.

## Para virar produto de verdade

1. **Pagamento real:** crie o produto no seu checkout (GG Checkout, Kiwify, Hotmart, Stripe,
   Mercado Pago...), copie o link e cole em `checkoutUrl` dentro de `assets/js/config.js`.
   Todos os botões de compra passam a apontar para ele automaticamente.
2. **Entrega automática:** hoje o código de acesso é gerado no próprio navegador (demonstração).
   Para produção, use o webhook do checkout → uma função serverless (Vercel/Cloudflare) gera o
   código, salva num banco (Supabase, por exemplo) e envia o e-mail com o link de acesso
   (`entrar.html?codigo=...&email=...`). Troque `assets/js/auth.js` por chamadas a esse backend.
3. **Materiais:** anexe os PDFs do guia e do kit na sua área de membros (ou sirva de um Drive/
   Supabase Storage) e ajuste os cartões em `area.html`.
4. **Domínio próprio:** aponte o domínio na Vercel/Netlify e troque os textos da marca em
   `config.js` e nos HTMLs, se quiser outro nome.

## Observações e limites (iguais aos do modelo original)

- O personagem **não anda nem mexe a boca** — ele balança com a voz, a câmera se move e as
  cenas trocam.
- A gravação acontece **em tempo real**: um vídeo de 40 s leva ~40 s para gravar. Mantenha a
  aba aberta durante a exportação.
- O MP4 depende do suporte do navegador ao `MediaRecorder` com H.264; no Chrome/Edge recentes
  costuma funcionar, e o WebM é o plano B.
- Em celulares antigos a gravação de voz pode falhar; o próprio Montador orienta a usar o
  computador ou enviar um arquivo de áudio.
- Não há IA embutida (roteiro, voz ou imagens geradas): o sistema é determinístico e gratuito
  por vídeo, exatamente como o "sem Claude" do site original.
- A autenticação local serve só para demonstração: qualquer pessoa com acesso ao navegador
  consegue ler o `localStorage`. Não use como segurança de verdade sem o backend.
