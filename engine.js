// =====================================================================
// engine.js — o "motor": recebe o CONFIG + o número do quadro e desenha.
// Não sabe que o painel existe. O exportador copia ESTAS MESMAS funções
// (com nomeDaFuncao.toString()) para o sketch standalone, por isso os
// comentários importantes ficam DENTRO das funções: assim eles vão junto.
// =====================================================================

function iniciarCanvas(cfg) {
  // createCanvas(w, h): cria o <canvas> do p5 e devolve o elemento dele
  // (guardamos em 'tela' para poder devolvê-lo no fim desta função).
  const tela = createCanvas(cfg.largura, cfg.altura);
  // pixelDensity(val): 1 = um pixel do canvas por pixel da tela, igual ao vídeo
  // (em telas retina o padrão seria 2 e os quadradinhos ficariam diferentes).
  pixelDensity(1);
  // frameRate(fps): quantas vezes por segundo o draw() roda.
  frameRate(cfg.fps);
  // colorMode(mode, max1, max2, max3, maxA): trabalhamos em HSB
  // (matiz 0–360°, saturação 0–100, brilho 0–100, alfa 0–1), que é
  // o jeito mais fácil de "girar" cores numa roda de cores.
  colorMode(HSB, 360, 100, 100, 1);
  return tela;
}

function calcularCampo(cfg) {
  // Calcula UMA VEZ a fase (o "atraso", em radianos) de cada ponto da grade.
  // O draw só soma o tempo a esses números — por isso a animação é estável.
  // noiseSeed(seed): fixa a "semente" do noise(); mesma seed = mesmo desenho.
  noiseSeed(cfg.seedOnda);
  const campo = [];
  // CONCEITO JS — for (let r = 0; r < n; r++) { ... }: repete o bloco n vezes;
  // r vale 0, 1, 2 ... n-1. (r++ é "some 1 em r".)
  for (let r = 0; r < cfg.ondas; r++) {
    const linha = [];
    for (let c = 0; c < cfg.pontosPorOnda; c++) {
      // .push(x): coloca x no fim da lista.
      linha.push(faseDoPonto(cfg, r, c));
    }
    campo.push(linha);
  }
  return campo;
}

function faseDoPonto(cfg, r, c) {
  // u e v: posição do ponto de 0 a 1 (u = da esquerda para a direita, v = de cima para baixo).
  // CONCEITO JS — condição ? valorSeSim : valorSeNao (operador ternário): um "if" de uma linha.
  const u = cfg.pontosPorOnda > 1 ? c / (cfg.pontosPorOnda - 1) : 0.5;
  const v = cfg.ondas > 1 ? r / (cfg.ondas - 1) : 0.5;
  // Parte "geométrica": 'picos' ciclos ao longo da largura + atraso de cada onda.
  // radians(graus): converte graus em radianos (o sin() do p5 usa radianos por padrão).
  let fase = TWO_PI * cfg.picos * u + radians(cfg.defasagem) * r;
  // CONCEITO JS — if (condição) { ... }: só roda o bloco se a condição for verdadeira.
  // === compara se é exatamente igual (valor e tipo).
  if (cfg.forma === 'video') {
    // A tabela medida é 40 × 40; u e v viram coordenadas 0…39 dentro dela.
    fase += radians(amostrarFaseVideo(v * 39, u * 39));
  }
  if (cfg.forma === 'organica') {
    // noise(x, y): valor suave entre 0 e 1 (Perlin noise). Usamos coordenadas da
    // grade de 40 (u*39, v*39) para o desenho não mudar ao trocar o nº de pontos.
    fase += TWO_PI * cfg.ruidoVoltas * noise(u * 39 * cfg.ruidoEscala, v * 39 * cfg.ruidoEscala);
  }
  return fase;
}

function amostrarFaseVideo(y, x) {
  // Lê a tabela FASE_VIDEO entre as casas (interpolação bilinear), para quando
  // houver mais ou menos de 40 pontos/ondas. Com 40 × 40 cai exatamente nas casas.
  // Math.floor(n): arredonda para baixo. Math.min(a, b): o menor dos dois.
  const y0 = Math.min(Math.floor(y), 38);
  const x0 = Math.min(Math.floor(x), 38);
  const fy = y - y0;
  const fx = x - x0;
  const a = FASE_VIDEO[y0][x0], b = FASE_VIDEO[y0][x0 + 1];
  const c = FASE_VIDEO[y0 + 1][x0], d = FASE_VIDEO[y0 + 1][x0 + 1];
  // lerp(a, b, t): mistura a e b (t = 0 → a, t = 1 → b).
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

function formaDaOnda(forma, angulo) {
  // Recebe um ângulo (radianos) e devolve um número entre -1 e 1.
  // É o "desenho" de um ciclo da onda.
  // CONCEITO JS — % (resto da divisão): 7 % 3 = 1. Aqui ((x % 1) + 1) % 1
  // pega só a parte depois da vírgula, sempre entre 0 e 1, mesmo para x negativo.
  const ciclo = (((angulo / TWO_PI) % 1) + 1) % 1;
  if (forma === 'triangular') return 1 - 4 * Math.abs(ciclo - 0.5);       // sobe e desce em retas
  if (forma === 'serrilhada') return 2 * ciclo - 1;                         // sobe devagar, cai de uma vez
  if (forma === 'quadrada') return Math.tanh(4 * sin(angulo)) / Math.tanh(4); // quadrada com cantos arredondados
  if (forma === 'composta') {
    // Senoide + 2 harmônicos (frequência 2× e 3×). Dividir pela soma dos pesos
    // (1 + 0,5 + 0,25) garante que nunca passa de ±1.
    return (sin(angulo) + 0.5 * sin(2 * angulo) + 0.25 * sin(3 * angulo)) / 1.75;
  }
  // 'senoide', 'organica' e 'video' usam a senoide (sin(ângulo) do p5).
  return sin(angulo);
}

function cubicBezier(x1, y1, x2, y2, p) {
  // Igual ao cubic-bezier(x1, y1, x2, y2) do CSS. A curva liga (0,0) a (1,1)
  // usando dois pontos de controle. Ela é descrita por um parâmetro t (0→1):
  //   X(t) = 3(1-t)²t·x1 + 3(1-t)t²·x2 + t³   (o mesmo para Y com y1, y2)
  // O problema: nós temos o PROGRESSO p (que é o X) e queremos o Y. Então
  // primeiro descobrimos qual t dá X(t) = p, depois calculamos Y(t).
  // CONCEITO JS — arrow function: (t) => expressão é uma função curtinha sem nome;
  // é o mesmo que function (t) { return expressão; }.
  const bx = (t) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const by = (t) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  const dbx = (t) => 3 * (1 - t) * (1 - t) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2); // inclinação de X(t)
  // 1º tentativa — método de Newton: chuta t = p e corrige o chute usando a
  // inclinação da curva ("se errei por tanto e a curva sobe tão rápido, ando tanto").
  let t = p;
  for (let i = 0; i < 8; i++) {
    const erro = bx(t) - p;
    if (Math.abs(erro) < 1e-6) return by(t);
    const inclinacao = dbx(t);
    if (Math.abs(inclinacao) < 1e-6) break; // curva "deitada": Newton falha, vai para o plano B
    t -= erro / inclinacao;
  }
  // Plano B — bisseção: X(t) sempre cresce de 0 a 1, então cortamos o intervalo
  // ao meio até achar t (mais lento, mas nunca falha).
  let baixo = 0, alto = 1;
  t = p;
  for (let i = 0; i < 30; i++) {
    if (bx(t) < p) baixo = t; else alto = t;
    t = (baixo + alto) / 2;
  }
  return by(t);
}

function easing(nome, p, bezier) {
  // Transforma o progresso linear p (0→1) num progresso "com ritmo".
  // Os nomes do CSS são só atalhos de cubic-bezier.
  if (nome === 'ease') return cubicBezier(0.25, 0.1, 0.25, 1, p);
  if (nome === 'ease-in') return cubicBezier(0.42, 0, 1, 1, p);
  if (nome === 'ease-out') return cubicBezier(0, 0, 0.58, 1, p);
  if (nome === 'ease-in-out') return cubicBezier(0.42, 0, 0.58, 1, p);
  if (nome === 'easeInOutSine') return -(cos(PI * p) - 1) / 2;
  if (nome === 'easeInOutCubic') return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  if (nome === 'bezier') return cubicBezier(bezier[0], bezier[1], bezier[2], bezier[3], p);
  return p; // 'linear'
}

function quadrosPorLoop(cfg) {
  // Math.round: arredonda para o inteiro mais próximo. Math.max(1, x): nunca menos que 1.
  return Math.max(1, Math.round(cfg.duracao * cfg.fps));
}

function progressoDoLoop(cfg, quadro) {
  // p vai de 0 até quase 1 dentro de cada loop e volta a 0.
  const total = quadrosPorLoop(cfg);
  let p = (quadro % total) / total;
  // Ping-pong: vai na 1ª metade do loop e volta na 2ª.
  if (cfg.modo === 'pingpong') p = p < 0.5 ? p * 2 : 2 - p * 2;
  // Como easing(0) = 0 e easing(1) = 1 e a velocidade é inteira, o fim de
  // um loop cai exatamente no começo do próximo: sem emenda.
  return easing(cfg.easing, p, cfg.bezier);
}

function geometria(cfg) {
  // Calcula onde fica a pilha de ondas, garantindo que nada vaze do canvas.
  // Metade do ponto (ou da espessura da linha) precisa caber na borda:
  const meio = (cfg.estilo === 'linha' ? cfg.espessuraLinha : cfg.tamanhoPonto) / 2;
  const mx = cfg.tocarLaterais ? meio : Math.max(meio, cfg.margemX);
  const my = cfg.tocarTopoBase ? meio : Math.max(meio, cfg.margemY);
  // A amplitude não pode ser maior que metade da altura disponível.
  const amp = Math.max(0, Math.min(cfg.amplitude, (cfg.altura - 2 * my) / 2));
  // Linhas-base: da 1ª (my + amp) até a última (altura - my - amp).
  const topo = my + amp;
  const base = cfg.altura - my - amp;
  // CONCEITO JS — objeto devolvido com várias informações de uma vez.
  return {
    x0: mx,
    x1: cfg.largura - mx,
    topo: topo,
    base: base,
    amp: amp
  };
}

function bordasDasOndas(cfg) {
  // Decide em qual ponto cada onda começa e termina, para o início e o fim
  // das linhas não ficarem alinhados. Devolve uma lista com { de, ate } por onda:
  // a onda r desenha só os pontos de 'de' até 'ate' (contando as colunas).
  // Os pontos que sobram ficam nas MESMAS colunas de sempre, então o
  // alinhamento vertical dos pontos (a cara do vídeo) continua.
  const nx = cfg.pontosPorOnda, ny = cfg.ondas;
  // randomSeed(seed): o sorteio dos cortes sai sempre igual para a mesma seed.
  randomSeed(cfg.seedBordas);
  // Um número de 0 a 1 por onda, para o início (a) e para o fim (b).
  const a = [], b = [];
  for (let r = 0; r < ny; r++) { a.push(random()); b.push(random()); }
  const bordas = [];
  for (let r = 0; r < ny; r++) {
    const v = ny > 1 ? r / (ny - 1) : 0.5; // posição da onda: 0 = topo, 1 = base
    let fa, fb;
    if (cfg.formatoCorte === 'diagonal') {
      // De cima para baixo, o início vai entrando e o fim vai saindo: um paralelogramo.
      fa = v; fb = 1 - v;
    } else if (cfg.formatoCorte === 'arco') {
      // As ondas do meio são as mais compridas; as de cima e de baixo, as mais curtas.
      // sin(PI * v) vale 0 nas pontas e 1 no meio.
      fa = 1 - sin(PI * v); fb = fa;
    } else if (cfg.formatoCorte === 'suave') {
      // Sorteia um valor a cada 6 ondas e passa suavemente de um para o outro,
      // então ondas vizinhas têm cortes parecidos.
      const k = Math.floor(r / 6), t = (r % 6) / 6;
      const suaviza = t * t * (3 - 2 * t); // curva em "S": sai e chega devagar
      fa = lerp(a[k * 6], a[Math.min(ny - 1, (k + 1) * 6)], suaviza);
      fb = lerp(b[k * 6], b[Math.min(ny - 1, (k + 1) * 6)], suaviza);
    } else {
      fa = a[r]; fb = b[r]; // 'aleatorio': cada onda sorteia o seu
    }
    // Quantos pontos tirar de cada lado. Math.round: arredonda para o inteiro mais próximo.
    let tiraIni = Math.round(fa * (cfg.corteInicio / 100) * (nx - 1));
    let tiraFim = Math.round(fb * (cfg.corteFinal / 100) * (nx - 1));
    // Garante que cada onda fique com pelo menos 2 pontos.
    const sobra = nx - 2;
    if (tiraIni + tiraFim > sobra) {
      const escala = sobra / (tiraIni + tiraFim);
      tiraIni = Math.floor(tiraIni * escala);
      tiraFim = Math.floor(tiraFim * escala);
    }
    bordas.push({ de: tiraIni, ate: nx - 1 - tiraFim });
  }
  return bordas;
}

function saturacaoHSB(cor) {
  // Por que não usar saturation() direto? No p5 2.x, para uma cor criada a partir
  // de um hex (como '#ff6a3d'), saturation() devolve a saturação do modelo HSL,
  // que é outra conta. Recriar a cor em HSB com esse número a deixava saturada
  // demais (o salmão #ff6a3d virava o laranja puro #ff3b00).
  // Por isso calculamos a saturação HSB à mão: (maior canal − menor) ÷ maior.
  // red(), green(), blue(): leem os canais de cor. Math.max/Math.min: maior/menor valor.
  const r = red(cor), g = green(cor), b = blue(cor);
  const maior = Math.max(r, g, b), menor = Math.min(r, g, b);
  return maior === 0 ? 0 : ((maior - menor) / maior) * 100;
}

function girarMatiz(cor, graus) {
  // hue(), brightness(): leem o matiz e o brilho de uma cor (saturação: ver acima).
  // color(h, s, b): cria a cor de volta com o matiz girado na roda.
  return color((((hue(cor) + graus) % 360) + 360) % 360, saturacaoHSB(cor), brightness(cor));
}

function comOpacidade(cor, porcento) {
  // Devolve a mesma cor com transparência (alfa). 100% = opaca: aí devolvemos
  // a cor original sem mexer, para não alterar nem um pixel do desenho opaco.
  if (porcento >= 100) return cor;
  // color(h, s, b, alfa): no nosso colorMode o alfa vai de 0 (invisível) a 1 (opaco).
  return color(hue(cor), saturacaoHSB(cor), brightness(cor), porcento / 100);
}

function corAleatoriaBonita() {
  // random(min, max): sorteia entre min e max. Limitamos saturação e brilho
  // a uma faixa "agradável" (nem lavada, nem escura, nem neon demais).
  return color(random(0, 360), random(45, 80), random(80, 100));
}

function passoDaHarmonia(harmonia) {
  // Quantos graus a roda gira a cada "passo" de cada harmonia.
  const passos = { monocromatica: 30, analoga: 30, complementar: 180, dividida: 150, triade: 120, tetradica: 90 };
  return passos[harmonia] || 30;
}

function paletaDaHarmonia(corBase, harmonia, n) {
  // Gera n cores a partir de uma cor base, girando o matiz na roda de cores.
  const h = hue(corBase), s = saturacaoHSB(corBase), b = brightness(corBase);
  const lista = [];
  if (harmonia === 'monocromatica') {
    // Mesmo matiz; varia saturação e brilho, do claro/suave ao escuro/intenso.
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      lista.push(color(h, lerp(Math.max(15, s - 40), Math.min(100, s + 10), t), lerp(Math.min(100, b + 20), Math.max(30, b - 40), t)));
    }
    return lista;
  }
  // Ângulos de cada harmonia (em graus, a partir da cor base).
  // Na análoga, a sua cor (0°) fica no meio e as vizinhas vão em ordem na roda
  // (−30°, 0°, +30°, +60°…), para o degradê passar por ela sem pular de lado.
  const inicioAnaloga = -Math.floor((n - 1) / 2) * 30;
  const angulos = {
    analoga: [0, 1, 2, 3, 4, 5].slice(0, n).map((k) => inicioAnaloga + k * 30),
    complementar: [0, 180],
    dividida: [0, 150, 210],
    triade: [0, 120, 240],
    tetradica: [0, 90, 180, 270]
  }[harmonia] || [0];
  for (let i = 0; i < n; i++) {
    // Se pedirem mais cores do que a harmonia tem, repetimos os ângulos
    // com um brilho um pouco menor para diferenciar.
    const volta = Math.floor(i / angulos.length);
    const cor = color(h, s, Math.max(25, b - volta * 22));
    lista.push(girarMatiz(cor, angulos[i % angulos.length]));
  }
  return lista;
}

function coresDasOndas(cfg, loop) {
  // Devolve uma lista com a cor de cada onda, para o loop número 'loop'.
  // Se "mudar cores a cada loop" estiver desligado, é sempre o loop 0.
  const k = cfg.mudarCorNoLoop ? loop : 0;
  const giro = cfg.mudarCorNoLoop && cfg.mudanca === 'girar' ? k * passoDaHarmonia(cfg.harmonia) : 0;
  const seed = cfg.seed + (cfg.mudarCorNoLoop && cfg.mudanca === 'seed' ? k : 0);
  const desloca = cfg.mudarCorNoLoop && cfg.mudanca === 'lista' ? k : 0;
  // randomSeed(seed): todo random() depois disto sai sempre igual para a mesma seed.
  randomSeed(seed);
  const n = cfg.ondas;
  const cores = [];

  if (cfg.modoCor === 'aleatorias') {
    const sorteadas = [];
    for (let i = 0; i < n; i++) sorteadas.push(girarMatiz(corAleatoriaBonita(), giro));
    // 'lista': a cor de cada onda "anda" uma onda para baixo a cada loop.
    for (let i = 0; i < n; i++) cores.push(sorteadas[(((i - desloca) % n) + n) % n]);
    return cores;
  }

  if (cfg.modoCor === 'paleta') {
    let base = color(cfg.hexBase);
    // 'seed' com k ≠ 0: sorteia um matiz novo para a cor base.
    if (seed !== cfg.seed) base = color(random(0, 360), saturacaoHSB(base), brightness(base));
    let paleta = paletaDaHarmonia(girarMatiz(base, giro), cfg.harmonia, cfg.nCores);
    // 'lista': gira a ordem da paleta um passo por loop.
    // .slice(i) = do item i até o fim; .concat(outra) = junta duas listas.
    const d = ((desloca % paleta.length) + paleta.length) % paleta.length;
    paleta = paleta.slice(d).concat(paleta.slice(0, d));
    for (let i = 0; i < n; i++) {
      if (cfg.distribuicao === 'alternado') {
        cores.push(paleta[i % paleta.length]);
      } else if (cfg.distribuicao === 'aleatorio') {
        // random(lista): sorteia um item da lista.
        cores.push(random(paleta));
      } else {
        // 'degrade': a pilha atravessa a paleta em sequência, misturando
        // vizinhas com lerpColor(c1, c2, quanto).
        const pos = n > 1 ? (i / (n - 1)) * (paleta.length - 1) : 0;
        const j = Math.min(Math.floor(pos), paleta.length - 2);
        cores.push(paleta.length > 1 ? lerpColor(paleta[j], paleta[j + 1], pos - j) : paleta[0]);
      }
    }
    return cores;
  }

  // 'uma': todas as ondas com a mesma cor.
  let cor = girarMatiz(color(cfg.corOndas), giro);
  if (seed !== cfg.seed) cor = corAleatoriaBonita(); // 'seed': uma cor nova sorteada
  if (desloca !== 0) {
    // 'lista': percorre a paleta da harmonia escolhida, a partir da cor das ondas.
    const lista = paletaDaHarmonia(color(cfg.corOndas), cfg.harmonia, cfg.nCores);
    cor = lista[((desloca % lista.length) + lista.length) % lista.length];
  }
  for (let i = 0; i < n; i++) cores.push(cor);
  return cores;
}

function coresNoQuadro(cfg, quadro) {
  // Cores de cada onda neste quadro, já com a transição entre loops.
  const total = quadrosPorLoop(cfg);
  const loop = Math.floor(quadro / total);
  const atuais = coresDasOndas(cfg, loop);
  if (!cfg.mudarCorNoLoop || cfg.transicao !== 'suave') return atuais; // ! = "não"
  // Nos primeiros transicaoPct% do loop, mistura as cores do loop anterior com as novas.
  const p = (quadro % total) / total;
  const janela = cfg.transicaoPct / 100;
  if (janela <= 0 || p >= janela) return atuais;
  const anteriores = coresDasOndas(cfg, loop - 1);
  const misturadas = [];
  for (let i = 0; i < atuais.length; i++) misturadas.push(lerpColor(anteriores[i], atuais[i], p / janela));
  return misturadas;
}

function desenharQuadro(cfg, campo, quadro) {
  // Desenha o quadro número 'quadro' (0, 1, 2…). Tudo vem do cfg + quadro:
  // o mesmo quadro sempre sai igual.
  // clear(): apaga o canvas deixando-o 100% transparente. Sem isso, um fundo
  // semitransparente se acumularia quadro após quadro (rastro) e o desenho
  // deixaria de depender só do número do quadro.
  clear();
  // background(cor): pinta o fundo inteiro (aqui, com a opacidade escolhida).
  background(comOpacidade(color(cfg.fundo), cfg.opacidadeFundo));
  const g = geometria(cfg);
  // Quanto a onda "andou" neste quadro: velocidade × uma volta × progresso.
  const andou = TWO_PI * cfg.velocidade * progressoDoLoop(cfg, quadro);
  // Onde cada onda começa e termina (calculado antes das cores, que usam a própria seed).
  const bordas = bordasDasOndas(cfg);
  const cores = coresNoQuadro(cfg, quadro);
  // Aplica a opacidade das ondas em todas as cores (qualquer modo de cor).
  for (let i = 0; i < cores.length; i++) cores[i] = comOpacidade(cores[i], cfg.opacidadeOndas);
  const nx = cfg.pontosPorOnda, ny = cfg.ondas;
  // rectMode(CENTER): rect(x, y, w, h) passa a usar (x, y) como CENTRO do quadrado.
  rectMode(CENTER);
  for (let r = 0; r < ny; r++) {
    const yBase = ny > 1 ? lerp(g.topo, g.base, r / (ny - 1)) : (g.topo + g.base) / 2;
    if (cfg.estilo === 'linha') {
      noFill();                           // noFill(): sem preenchimento
      stroke(cores[r]);                   // stroke(cor): cor do traço
      strokeWeight(cfg.espessuraLinha);   // strokeWeight(px): espessura do traço
      beginShape();                       // beginShape() … vertex(x, y) … endShape(): uma linha ligando os pontos
    } else {
      noStroke();                         // noStroke(): sem contorno
      fill(cores[r]);                     // fill(cor): cor de preenchimento
    }
    for (let c = bordas[r].de; c <= bordas[r].ate; c++) {
      const x = nx > 1 ? lerp(g.x0, g.x1, c / (nx - 1)) : cfg.largura / 2;
      const y = yBase + g.amp * formaDaOnda(cfg.forma, campo[r][c] + andou);
      if (cfg.estilo === 'linha') vertex(x, y);
      else rect(x, y, cfg.tamanhoPonto, cfg.tamanhoPonto); // rect(x, y, w, h)
    }
    if (cfg.estilo === 'linha') endShape();
  }
}

// Lista das funções do motor, na ordem em que o exportador vai copiá-las.
const FUNCOES_DO_MOTOR = [
  iniciarCanvas, calcularCampo, faseDoPonto, amostrarFaseVideo, formaDaOnda,
  cubicBezier, easing, quadrosPorLoop, progressoDoLoop, geometria, bordasDasOndas,
  saturacaoHSB, girarMatiz, comOpacidade, corAleatoriaBonita, passoDaHarmonia, paletaDaHarmonia,
  coresDasOndas, coresNoQuadro, desenharQuadro
];
