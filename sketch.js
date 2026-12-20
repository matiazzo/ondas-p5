// =====================================================================
// sketch.js — o ponto de partida do p5 (modo global):
// setup() roda 1 vez no começo; draw() roda a cada quadro.
// =====================================================================

let campo;      // fases de cada ponto (calculadas 1 vez, ver calcularCampo no engine.js)
let quadro = 0; // nosso contador de quadros: 0, 1, 2… (o GIF e o exportado usam o mesmo)

function setup() {
  const tela = iniciarCanvas(CONFIG);
  // select('#id'): pega um elemento da página pelo seletor CSS.
  // .parent(elemento): move o <canvas> para dentro do <div id="palco">.
  tela.parent(select('#palco'));
  campo = calcularCampo(CONFIG);
  criarPainel(); // panel.js
}

function draw() {
  desenharQuadro(CONFIG, campo, quadro);
  quadro++;
  atualizarContador(); // panel.js: mostra "quadro 12/100 · loop 3"
}

// Chamada pelo painel sempre que algum valor muda: recalcula o campo de fases
// (barato: alguns milhares de números) e ajusta canvas/fps se preciso.
function aplicarConfig() {
  if (width !== CONFIG.largura || height !== CONFIG.altura) resizeCanvas(CONFIG.largura, CONFIG.altura);
  frameRate(CONFIG.fps);
  campo = calcularCampo(CONFIG);
}
