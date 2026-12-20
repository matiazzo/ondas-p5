// =====================================================================
// exporter.js — gera o sketch standalone, JSON e GIF.
// O código exportado NÃO é escrito à mão: ele é montado com o texto das
// próprias funções do engine.js (funcao.toString()). Assim o painel e o
// exportado sempre desenham igual.
// =====================================================================

const P5_CDN = 'https://cdn.jsdelivr.net/npm/p5@2.4.0/lib/p5.min.js';

function gerarCodigo(cfg) {
  // JSON.stringify(objeto, null, 2): transforma o objeto em texto com 2 espaços
  // de recuo. O .replace(...) depois só junta listas curtas numa linha só
  // (ex.: "bezier": [0.25, 0.1, 0.25, 1]) para ficar mais legível.
  const textoConfig = JSON.stringify(cfg, null, 2).replace(/\[\s+([^\[\]]*?)\s+\]/g, (tudo, dentro) => '[' + dentro.replace(/\s+/g, ' ') + ']');

  // CONCEITO JS — `template string` (crase): texto que aceita várias linhas e
  // ${expressão} no meio, como um "preencha aqui".
  let codigo = `// Ondas — sketch gerado pelo painel em ${new Date().toLocaleString('pt-BR')}.
// Cole no editor.p5js.org (p5.js 2.4.0: ${P5_CDN}).
// Para mudar a animação, edite os valores do CONFIG abaixo.

const CONFIG = ${textoConfig};
`;
  // A tabela de fases medida só entra se a forma for 'video'.
  if (cfg.forma === 'video') {
    // .map(função): cria uma lista nova transformando cada item.
    // .join(texto): junta os itens de uma lista num texto só.
    codigo += '\n// Fase (graus) de cada ponto, medida no vídeo original (40 × 40).\nconst FASE_VIDEO = [\n' +
      FASE_VIDEO.map((linha) => '  [' + linha.join(', ') + ']').join(',\n') + '\n];\n';
  }
  codigo += `
let campo;      // fases de cada ponto (calculadas 1 vez)
let quadro = 0; // contador de quadros

function setup() {
  iniciarCanvas(CONFIG);
  campo = calcularCampo(CONFIG);
}

function draw() {
  desenharQuadro(CONFIG, campo, quadro);
  quadro++;
}

// ---------------------------------------------------------------------
// Motor (copiado do engine.js do painel)
// ---------------------------------------------------------------------

`;
  // O coração do exportador: o texto de cada função do motor.
  codigo += FUNCOES_DO_MOTOR.map((f) => f.toString()).join('\n\n') + '\n';
  return codigo;
}

function copiarCodigo() {
  if (!areaCodigo.value()) areaCodigo.value(gerarCodigo(CONFIG));
  // navigator.clipboard.writeText(texto): copia para a área de transferência.
  navigator.clipboard.writeText(areaCodigo.value());
}

function baixarCodigo() {
  if (!areaCodigo.value()) areaCodigo.value(gerarCodigo(CONFIG));
  // saveStrings(lista, nome, extensão): baixa um arquivo de texto (uma linha por item).
  saveStrings([areaCodigo.value()], 'sketch', 'js');
}

function exportarJSON() {
  // saveJSON(objeto, nome, otimizar): baixa o objeto como .json.
  // false = mantém a indentação (mais fácil de ler e editar à mão).
  saveJSON(CONFIG, 'config-ondas.json', false);
}

function importarJSON(arquivo) {
  // Começa dos valores do vídeo e escreve por cima o que veio no arquivo:
  // assim um JSON antigo ou incompleto ainda funciona.
  if (!arquivo.data || typeof arquivo.data !== 'object') {
    resultadoTeste.html('Arquivo inválido: escolha um .json exportado por este painel.');
    return;
  }
  carregarConfig(Object.assign(copiarConfig('video'), arquivo.data));
}

function baixarGif() {
  // saveGif(nome, duração, opções): grava quadros do próprio sketch.
  // Zeramos o nosso contador para o GIF começar exatamente no início do loop;
  // como a duração é a do loop, o GIF fecha sem emenda.
  quadro = 0;
  // units: 'frames' = a duração é em quadros (exatamente um loop);
  // notificationDuration: segundos até o aviso de "pronto" do p5 sumir.
  saveGif('ondas', quadrosPorLoop(CONFIG), { units: 'frames', notificationDuration: 3 });
}

function baixarPNG() {
  // Sorteia um momento do loop e salva esse quadro como imagem.
  // Math.random() (e não random() do p5): o random() do p5 está preso à seed das cores.
  const total = quadrosPorLoop(CONFIG);
  const q = Math.floor(Math.random() * total);
  desenharQuadro(CONFIG, campo, q);
  // saveCanvas(nome, extensão): baixa o canvas. PNG guarda a transparência
  // (opacidade do fundo/ondas); o GIF a ignora, por isso o PNG é a melhor
  // forma de mostrar o desenho sobre outro fundo.
  saveCanvas('ondas-quadro-' + q, 'png');
}

// Teste: roda o código exportado num <iframe> escondido e compara, pixel a
// pixel, alguns quadros com os do painel.
function conferirExportado() {
  resultadoTeste.html('Conferindo…');
  const codigo = gerarCodigo(CONFIG);
  const iframe = createElement('iframe');
  iframe.style('position', 'absolute');
  iframe.style('left', '-10000px');
  iframe.style('width', CONFIG.largura + 'px');
  iframe.style('height', CONFIG.altura + 'px');
  // Um 2º <script> no iframe só para "emprestar" CONFIG e campo ao teste
  // (variáveis const/let de cima não ficam em window, mas são visíveis
  // para outros <script> da mesma página).
  iframe.elt.srcdoc = '<!DOCTYPE html><html><body style="margin:0">' +
    '<script src="' + P5_CDN + '"><\/script><script>' + codigo + '<\/script>' +
    '<script>window.pegar = function () { return { cfg: CONFIG, campo: campo }; };<\/script></body></html>';
  iframe.parent(select('body'));

  let tentativas = 0;
  const esperar = () => {
    const w = iframe.elt.contentWindow;
    const pronto = w && w.pegar && w.pegar().campo && w.document.querySelector('canvas');
    if (!pronto) {
      tentativas++;
      if (tentativas > 100) { resultadoTeste.html('O exportado não carregou (sem internet para o CDN?).'); iframe.remove(); return; }
      setTimeout(esperar, 100);
      return;
    }
    w.noLoop();
    const total = quadrosPorLoop(CONFIG);
    const quadrosTeste = [0, 1, Math.floor(total / 4), Math.floor(total / 2), total - 1, total + 3, 3 * total + 7];
    const ctxPainel = drawingContext; // contexto 2D do canvas do painel
    const ctxExport = w.document.querySelector('canvas').getContext('2d');
    // "Aquecimento": o Chrome começa desenhando o canvas na placa de vídeo (GPU)
    // e, depois de algumas leituras com getImageData, passa a desenhar no
    // processador (CPU), com um antialiasing levemente diferente nas bordas.
    // Lemos os dois canvas 3 vezes antes, para comparar "CPU com CPU".
    for (let i = 0; i < 3; i++) {
      w.desenharQuadro(w.pegar().cfg, w.pegar().campo, i);
      ctxExport.getImageData(0, 0, width, height);
      desenharQuadro(CONFIG, campo, i);
      ctxPainel.getImageData(0, 0, width, height);
    }
    let iguais = 0, maiorDiferenca = 0;
    for (let i = 0; i < quadrosTeste.length; i++) {
      const q = quadrosTeste[i];
      const dados = w.pegar();
      w.desenharQuadro(dados.cfg, dados.campo, q);
      desenharQuadro(CONFIG, campo, q);
      const a = ctxPainel.getImageData(0, 0, width, height).data;
      const b = ctxExport.getImageData(0, 0, width, height).data;
      let dif = 0;
      for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) dif++;
      if (dif === 0) iguais++;
      maiorDiferenca = Math.max(maiorDiferenca, dif);
    }
    resultadoTeste.html(iguais === quadrosTeste.length
      ? '✓ Idênticos: ' + iguais + ' de ' + quadrosTeste.length + ' quadros testados (' + quadrosTeste.join(', ') + '), 0 pixels diferentes.'
      : '✗ Diferença em ' + (quadrosTeste.length - iguais) + ' quadro(s); até ' + maiorDiferenca + ' valores de pixel.');
    iframe.remove();
  };
  esperar();
}
