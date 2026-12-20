// =====================================================================
// panel.js — o painel de controles, feito só com o DOM do p5
// (createSlider, createSelect, createColorPicker, createCheckbox, createButton…).
// Cada controle faz duas coisas: escreve no CONFIG e chama mudou().
// =====================================================================

// Lista de funções que copiam o CONFIG de volta para os controles
// (usada ao resetar, trocar de preset ou importar JSON).
const sincronizadores = [];
// "Grupos" que aparecem ou somem conforme outras escolhas (ex.: sliders da bezier).
// CONCEITO JS — objeto vazio {} que vamos preenchendo: grupos.bezier = …
const grupos = {};
let miniCurva;     // p5.Graphics da miniatura do easing
let amostras;      // <div> dos swatches
let contador;      // texto "quadro x/y · loop n"
let areaCodigo;    // <textarea> do código gerado
let resultadoTeste;

function criarPainel() {
  // select('#id'): pega um elemento do HTML pelo id (igual a um seletor CSS).
  const painel = select('#painel');
  contador = select('#contador');

  // ---------- Ponto de partida ----------
  const topo = secao(painel, 'Ponto de partida', true);
  const linhaPreset = linhaCampo(topo, 'Preset');
  // createSelect(): cria um <select>. .option(rótulo, valor) adiciona opções.
  const preset = createSelect();
  preset.parent(linhaPreset);
  preset.option('Vídeo original', 'video');
  preset.option('Orgânica colorida', 'organicaColorida');
  preset.option('Senoide clássica (linha)', 'senoideClassica');
  preset.option('Tríade pulsante', 'triadePulsante');
  // .changed(função): roda a função quando o usuário escolhe outra opção.
  // CONCEITO JS — "callback": passamos uma função para o p5 chamar DEPOIS,
  // quando o evento acontecer (como um :hover que só "liga" na hora certa).
  preset.changed(() => carregarConfig(copiarConfig(preset.value())));

  // ---------- Onda ----------
  const onda = secao(painel, 'Onda', true);
  seletor(onda, 'Desenho da onda', 'forma', [
    ['Vídeo (fase medida)', 'video'],
    ['Senoide', 'senoide'],
    ['Triangular', 'triangular'],
    ['Serrilhada', 'serrilhada'],
    ['Quadrada suavizada', 'quadrada'],
    ['Orgânica (noise)', 'organica'],
    ['Composta (senoide + harmônicos)', 'composta']
  ]);
  slider(onda, 'Picos / vales na largura', 'picos', 0, 20, 1, (v) => v + (v === 1 ? ' ciclo' : ' ciclos'));
  slider(onda, 'Amplitude', 'amplitude', 0, 120, 1, (v) => v + ' px');
  slider(onda, 'Defasagem entre ondas', 'defasagem', 0, 360, 1, (v) => v + '°');
  grupos.organica = grupo(onda);
  slider(grupos.organica, 'Escala do noise', 'ruidoEscala', 0.01, 0.3, 0.005, (v) => v.toFixed(3));
  slider(grupos.organica, 'Voltas de fase do noise', 'ruidoVoltas', 0, 12, 0.5);
  slider(grupos.organica, 'Seed do relevo', 'seedOnda', 1, 100, 1);

  // ---------- Movimento ----------
  const mov = secao(painel, 'Movimento', false);
  slider(mov, 'Duração do loop', 'duracao', 1, 12, 0.5, (v) => v + ' s · ' + quadrosPorLoop(CONFIG) + ' quadros');
  slider(mov, 'Velocidade', 'velocidade', -5, 5, 1, (v) => (v > 0 ? '+' : '') + v + ' ciclo(s)/loop');
  seletor(mov, 'Modo', 'modo', [['Só ida', 'ida'], ['Ping-pong (vai e volta)', 'pingpong']]);
  seletor(mov, 'Tipo de animação (easing)', 'easing', [
    ['linear', 'linear'], ['ease', 'ease'], ['ease-in', 'ease-in'], ['ease-out', 'ease-out'],
    ['ease-in-out', 'ease-in-out'], ['easeInOutSine', 'easeInOutSine'], ['easeInOutCubic', 'easeInOutCubic'],
    ['cubic-bezier(…) personalizado', 'bezier']
  ]);
  grupos.bezier = grupo(mov);
  slider(grupos.bezier, 'x1', 'bezier', 0, 1, 0.01, null, 0);
  slider(grupos.bezier, 'y1', 'bezier', -0.5, 1.5, 0.01, null, 1);
  slider(grupos.bezier, 'x2', 'bezier', 0, 1, 0.01, null, 2);
  slider(grupos.bezier, 'y2', 'bezier', -0.5, 1.5, 0.01, null, 3);
  // Miniatura da curva: createGraphics(w, h) cria um "canvas de rascunho".
  const caixaCurva = createDiv();
  caixaCurva.parent(mov);
  caixaCurva.class('mini-curva');
  miniCurva = createGraphics(168, 168);
  // .elt é o elemento HTML de verdade; o canvas do Graphics nasce escondido,
  // então o colocamos dentro da caixa e mostramos.
  caixaCurva.elt.appendChild(miniCurva.elt);
  miniCurva.elt.style.display = 'block';
  grupos.textoBezier = createP('');
  grupos.textoBezier.parent(caixaCurva);
  grupos.textoBezier.class('legenda');

  // ---------- Quantidade e área ----------
  const area = secao(painel, 'Quantidade e área', false);
  slider(area, 'Quantas ondas', 'ondas', 1, 80, 1);
  slider(area, 'Pontos por onda', 'pontosPorOnda', 2, 200, 1);
  caixa(area, 'Tocar as laterais', 'tocarLaterais');
  caixa(area, 'Tocar topo e base', 'tocarTopoBase');
  seletor(area, 'Estilo', 'estilo', [['Pontos (como no vídeo)', 'pontos'], ['Linha contínua', 'linha']]);
  grupos.pontos = grupo(area);
  slider(grupos.pontos, 'Tamanho do ponto', 'tamanhoPonto', 1, 12, 0.5, (v) => v + ' px');
  grupos.linha = grupo(area);
  slider(grupos.linha, 'Espessura da linha', 'espessuraLinha', 0.5, 6, 0.5, (v) => v + ' px');
  // Bordas irregulares: o início e/ou o fim de cada onda deixam de ficar alinhados.
  slider(area, 'Início irregular', 'corteInicio', 0, 60, 1, (v) => 'até ' + v + '%');
  slider(area, 'Final irregular', 'corteFinal', 0, 60, 1, (v) => 'até ' + v + '%');
  grupos.bordas = grupo(area);
  seletor(grupos.bordas, 'Formato das bordas', 'formatoCorte', [
    ['Aleatório (cada onda a sua)', 'aleatorio'], ['Suave (vizinhas parecidas)', 'suave'],
    ['Diagonal', 'diagonal'], ['Arco (meio mais comprido)', 'arco']
  ]);
  grupos.seedBordas = grupo(grupos.bordas);
  const linhaSeedBordas = linhaCampo(grupos.seedBordas, 'Seed das bordas');
  const textoSeedBordas = createSpan('');
  textoSeedBordas.parent(linhaSeedBordas);
  textoSeedBordas.class('valor');
  const sortearBordas = createButton('Sortear de novo');
  sortearBordas.parent(linhaSeedBordas);
  sortearBordas.mousePressed(() => { CONFIG.seedBordas = Math.floor(Math.random() * 99999) + 1; sincronizar(); mudou(); });
  sincronizadores.push(() => textoSeedBordas.html(CONFIG.seedBordas));

  // ---------- Cores ----------
  const cores = secao(painel, 'Cores', false);
  corPicker(cores, 'Fundo', 'fundo');
  // O <input type="color"> não tem transparência, então a opacidade é um slider à parte.
  slider(cores, 'Opacidade do fundo', 'opacidadeFundo', 0, 100, 1, (v) => v + '%');
  seletor(cores, 'Modo de cor das ondas', 'modoCor', [
    ['Uma cor só', 'uma'], ['Várias cores aleatórias', 'aleatorias'], ['Paleta a partir de um hex', 'paleta']
  ]);
  slider(cores, 'Opacidade das ondas', 'opacidadeOndas', 0, 100, 1, (v) => v + '%');
  grupos.uma = grupo(cores);
  corPicker(grupos.uma, 'Cor das ondas', 'corOndas');
  grupos.sorteio = grupo(cores);
  const linhaSeed = linhaCampo(grupos.sorteio, 'Seed das cores');
  const textoSeed = createSpan('');
  textoSeed.parent(linhaSeed);
  textoSeed.class('valor');
  const sortear = createButton('Sortear de novo');
  sortear.parent(linhaSeed);
  // Math.random() é o sorteio "de verdade" do JavaScript. Não usamos o random()
  // do p5 aqui porque ele está "preso" à seed (randomSeed) usada no desenho.
  sortear.mousePressed(() => { CONFIG.seed = Math.floor(Math.random() * 99999) + 1; sincronizar(); mudou(); });
  sincronizadores.push(() => textoSeed.html(CONFIG.seed));

  grupos.paleta = grupo(cores);
  hexInput(grupos.paleta, 'Cor base (hex)', 'hexBase');
  grupos.harmonia = grupo(cores);
  seletor(grupos.harmonia, 'Harmonia', 'harmonia', [
    ['Monocromática', 'monocromatica'], ['Análoga (±30°)', 'analoga'], ['Complementar (180°)', 'complementar'],
    ['Complementar dividida (150°/210°)', 'dividida'], ['Tríade (120°)', 'triade'], ['Tetrádica / quadrada (90°)', 'tetradica']
  ]);
  slider(grupos.harmonia, 'Nº de cores da paleta', 'nCores', 2, 6, 1);
  grupos.distribuicao = grupo(cores);
  seletor(grupos.distribuicao, 'Distribuir pelas ondas', 'distribuicao', [
    ['Degradê em sequência', 'degrade'], ['Alternado', 'alternado'], ['Aleatório (com seed)', 'aleatorio']
  ]);
  amostras = createDiv();
  amostras.parent(cores);
  amostras.class('amostras');

  caixa(cores, 'Mudar cores a cada fim de loop', 'mudarCorNoLoop');
  grupos.mudanca = grupo(cores);
  seletor(grupos.mudanca, 'Como mudar', 'mudanca', [
    ['Girar o matiz um passo da harmonia', 'girar'], ['Sortear nova seed', 'seed'], ['Percorrer a lista de cores', 'lista']
  ]);
  seletor(grupos.mudanca, 'Transição', 'transicao', [['Corte seco', 'corte'], ['Suave (lerpColor)', 'suave']]);
  grupos.suave = grupo(grupos.mudanca);
  slider(grupos.suave, 'Duração da transição', 'transicaoPct', 5, 100, 5, (v) => v + '% do loop');
  grupos.avisoBranco = createP('Dica: girar o matiz de branco/cinza não muda nada — escolha uma cor com saturação.');
  grupos.avisoBranco.parent(grupos.mudanca);
  grupos.avisoBranco.class('legenda');

  // ---------- Exportar ----------
  const exp = secao(painel, 'Exportar', false);
  const botoes1 = createDiv();
  botoes1.parent(exp);
  botoes1.class('botoes');
  botao(botoes1, 'Gerar código', () => { areaCodigo.value(gerarCodigo(CONFIG)); });
  botao(botoes1, 'Copiar', copiarCodigo);
  botao(botoes1, 'Baixar sketch.js', baixarCodigo);
  // createElement(tag): cria qualquer tag HTML; aqui um <textarea>.
  areaCodigo = createElement('textarea');
  areaCodigo.parent(exp);
  areaCodigo.attribute('spellcheck', 'false');
  areaCodigo.attribute('placeholder', 'Clique em "Gerar código"…');
  const botoes2 = createDiv();
  botoes2.parent(exp);
  botoes2.class('botoes');
  botao(botoes2, 'Conferir exportado × painel', () => conferirExportado());
  resultadoTeste = createP('');
  resultadoTeste.parent(exp);
  resultadoTeste.class('legenda');

  const botoes3 = createDiv();
  botoes3.parent(exp);
  botoes3.class('botoes');
  botao(botoes3, 'Exportar JSON', exportarJSON);
  // createFileInput(callback): <input type="file">; o callback recebe um p5.File.
  // Para .json, o p5 já entrega file.data convertido em objeto.
  const entrada = createFileInput((arquivo) => importarJSON(arquivo));
  entrada.parent(botoes3);
  entrada.attribute('accept', '.json,application/json');
  entrada.attribute('title', 'Importar JSON');
  botao(botoes3, 'Resetar para os valores do vídeo', () => { preset.selected('video'); carregarConfig(copiarConfig('video')); });
  botao(botoes3, 'Baixar GIF do loop', baixarGif);
  botao(botoes3, 'Baixar PNG (quadro aleatório)', baixarPNG);

  sincronizar();
  atualizarExtras();
}

// ---------------------------------------------------------------------
// Chamada por TODOS os controles depois de mudar o CONFIG.
function mudou() {
  aplicarConfig();      // sketch.js: recalcula o campo de fases
  atualizarExtras();
}

// Partes do painel que dependem de outras escolhas.
function atualizarExtras() {
  mostrar(grupos.organica, CONFIG.forma === 'organica');
  mostrar(grupos.bezier, CONFIG.easing === 'bezier');
  mostrar(grupos.pontos, CONFIG.estilo === 'pontos');
  mostrar(grupos.linha, CONFIG.estilo === 'linha');
  mostrar(grupos.bordas, CONFIG.corteInicio > 0 || CONFIG.corteFinal > 0);
  mostrar(grupos.seedBordas, CONFIG.formatoCorte === 'aleatorio' || CONFIG.formatoCorte === 'suave');
  mostrar(grupos.uma, CONFIG.modoCor === 'uma');
  mostrar(grupos.sorteio, CONFIG.modoCor !== 'uma' || (CONFIG.mudarCorNoLoop && CONFIG.mudanca === 'seed'));
  mostrar(grupos.paleta, CONFIG.modoCor === 'paleta');
  // A harmonia serve à paleta e também ao "girar"/"lista" da troca por loop.
  // CONCEITO JS — || é "ou", && é "e".
  mostrar(grupos.harmonia, CONFIG.modoCor === 'paleta' || CONFIG.mudarCorNoLoop);
  mostrar(grupos.distribuicao, CONFIG.modoCor === 'paleta');
  mostrar(grupos.mudanca, CONFIG.mudarCorNoLoop);
  mostrar(grupos.suave, CONFIG.transicao === 'suave');
  mostrar(grupos.avisoBranco, CONFIG.modoCor === 'uma' && CONFIG.mudanca === 'girar' && saturacaoHSB(color(CONFIG.corOndas)) < 5);
  desenharMiniCurva();
  desenharAmostras();
}

// Troca o CONFIG inteiro (preset, reset, JSON importado).
function carregarConfig(novo) {
  CONFIG = novo;
  quadro = 0;
  sincronizar();
  mudou();
}

function sincronizar() {
  for (let i = 0; i < sincronizadores.length; i++) sincronizadores[i]();
}

function atualizarContador() {
  const total = quadrosPorLoop(CONFIG);
  contador.html('quadro ' + ((quadro - 1) % total + 1) + ' / ' + total + ' · loop ' + Math.floor((quadro - 1) / total));
}

// ---------------------------------------------------------------------
// Miniatura da curva de easing (eixo x = tempo, eixo y = progresso).
function desenharMiniCurva() {
  const g = miniCurva;
  const m = 18;                         // margem interna
  const lado = g.width - 2 * m;
  // map(v, a1, b1, a2, b2): converte v da faixa a1–b1 para a faixa a2–b2.
  // O y vai de -0,5 a 1,5 para caber bezier que "passa do ponto".
  const px = (x) => m + x * lado;
  const py = (y) => map(y, -0.5, 1.5, g.height - m + lado * 0.25, m - lado * 0.25);
  g.background('#17171a');
  g.stroke('#2c2c31');
  g.strokeWeight(1);
  g.noFill();
  g.rect(px(0), py(1), lado, py(0) - py(1)); // quadrado 0–1
  if (CONFIG.easing === 'bezier') {
    // Alças dos pontos de controle, como no DevTools do navegador.
    const b = CONFIG.bezier;
    g.stroke('#5a5a66');
    g.line(px(0), py(0), px(b[0]), py(b[1]));
    g.line(px(1), py(1), px(b[2]), py(b[3]));
    g.noStroke();
    g.fill('#ff6a3d');
    g.circle(px(b[0]), py(b[1]), 7);
    g.circle(px(b[2]), py(b[3]), 7);
    grupos.textoBezier.html('cubic-bezier(' + b.map((v) => v.toFixed(2)).join(', ') + ')');
  } else {
    grupos.textoBezier.html(CONFIG.easing);
  }
  g.noFill();
  g.stroke('#f2f2f2');
  g.strokeWeight(2);
  g.beginShape();
  for (let i = 0; i <= 60; i++) {
    const x = i / 60;
    g.vertex(px(x), py(easing(CONFIG.easing, x, CONFIG.bezier)));
  }
  g.endShape();
}

// Swatches: as cores que a paleta (ou a lista) está usando.
function desenharAmostras() {
  amostras.html(''); // limpa
  let lista = [];
  if (CONFIG.modoCor === 'paleta') lista = paletaDaHarmonia(color(CONFIG.hexBase), CONFIG.harmonia, CONFIG.nCores);
  else if (CONFIG.modoCor === 'aleatorias') lista = coresDasOndas(CONFIG, 0).slice(0, 12);
  else if (CONFIG.mudarCorNoLoop && CONFIG.mudanca === 'lista') lista = paletaDaHarmonia(color(CONFIG.corOndas), CONFIG.harmonia, CONFIG.nCores);
  for (let i = 0; i < lista.length; i++) {
    const hex = lista[i].toString('#rrggbb'); // p5.Color → "#rrggbb"
    const s = createSpan('');
    s.parent(amostras);
    s.class('amostra');
    s.style('background', hex);   // .style(propriedade, valor): CSS inline
    s.attribute('title', hex);
  }
}

// ---------------------------------------------------------------------
// Pequenas "fábricas" de controles, para não repetir o mesmo código.

function secao(pai, titulo, aberta) {
  // <details><summary>: o HTML já sabe abrir/fechar sozinho, sem JS.
  const det = createElement('details');
  det.parent(pai);
  if (aberta) det.attribute('open', '');
  const sum = createElement('summary', titulo);
  sum.parent(det);
  const corpo = createDiv();
  corpo.parent(det);
  corpo.class('secao-corpo');
  return corpo;
}

function grupo(pai) {
  const g = createDiv();
  g.parent(pai);
  g.class('grupo');
  return g;
}

function mostrar(el, visivel) {
  if (visivel) el.removeClass('oculto'); else el.addClass('oculto');
}

function linhaCampo(pai, rotulo) {
  const linha = createDiv();
  linha.parent(pai);
  linha.class('campo');
  const r = createSpan(rotulo);
  r.parent(linha);
  r.class('rotulo');
  return linha;
}

// indice (opcional): para chaves que são listas, como bezier[0].
function slider(pai, rotulo, chave, min, max, passo, formato, indice) {
  const linha = linhaCampo(pai, rotulo);
  const valor = createSpan('');
  valor.parent(linha);
  valor.class('valor');
  const ler = () => (indice === undefined ? CONFIG[chave] : CONFIG[chave][indice]);
  // createSlider(min, max, [valor], [passo]): um <input type="range">.
  const s = createSlider(min, max, ler(), passo);
  s.parent(linha);
  const mostrarValor = () => valor.html(formato ? formato(ler()) : ler());
  s.input(() => {
    // Number(x): garante que é número (o slider devolve texto às vezes).
    const v = Number(s.value());
    if (indice === undefined) CONFIG[chave] = v; else CONFIG[chave][indice] = v;
    mudou();
    mostrarValor();
  });
  sincronizadores.push(() => { s.value(ler()); mostrarValor(); });
}

function seletor(pai, rotulo, chave, opcoes) {
  const linha = linhaCampo(pai, rotulo);
  const sel = createSelect();
  sel.parent(linha);
  for (let i = 0; i < opcoes.length; i++) sel.option(opcoes[i][0], opcoes[i][1]);
  sel.changed(() => { CONFIG[chave] = sel.value(); mudou(); });
  // .selected(valor): marca a opção com esse valor.
  sincronizadores.push(() => sel.selected(CONFIG[chave]));
}

function caixa(pai, rotulo, chave) {
  // createCheckbox(rótulo, marcado): um <input type="checkbox"> com texto.
  const c = createCheckbox(rotulo, CONFIG[chave]);
  c.parent(pai);
  c.class('caixa');
  // .checked(): true se está marcado.
  c.changed(() => { CONFIG[chave] = c.checked(); mudou(); });
  sincronizadores.push(() => c.checked(CONFIG[chave]));
}

function corPicker(pai, rotulo, chave) {
  const linha = linhaCampo(pai, rotulo);
  const valor = createSpan('');
  valor.parent(linha);
  valor.class('valor');
  // createColorPicker(cor): um <input type="color">; .value() devolve "#rrggbb".
  const p = createColorPicker(CONFIG[chave]);
  p.parent(linha);
  p.input(() => { CONFIG[chave] = p.value(); valor.html(p.value()); mudou(); });
  sincronizadores.push(() => { p.value(CONFIG[chave]); valor.html(CONFIG[chave]); });
}

function hexInput(pai, rotulo, chave) {
  const linha = linhaCampo(pai, rotulo);
  const previa = createSpan('');
  previa.parent(linha);
  previa.class('amostra pequena');
  // createInput(valor): um <input type="text">.
  const inp = createInput(CONFIG[chave]);
  inp.parent(linha);
  inp.attribute('maxlength', '7');
  inp.input(() => {
    let t = inp.value().trim();
    if (t[0] !== '#') t = '#' + t;
    // CONCEITO JS — expressão regular /…/: um "molde" de texto.
    // ^#[0-9a-f]{6}$ = começa com #, seguido de exatamente 6 dígitos hex. O i ignora maiúsculas.
    if (/^#[0-9a-f]{6}$/i.test(t)) {
      inp.removeClass('invalido');
      CONFIG[chave] = t.toLowerCase();
      previa.style('background', CONFIG[chave]);
      mudou();
    } else {
      inp.addClass('invalido'); // o CSS pinta a borda de vermelho
    }
  });
  sincronizadores.push(() => { inp.value(CONFIG[chave]); inp.removeClass('invalido'); previa.style('background', CONFIG[chave]); });
}

function botao(pai, texto, acao) {
  const b = createButton(texto);
  b.parent(pai);
  b.mousePressed(acao);
  return b;
}
