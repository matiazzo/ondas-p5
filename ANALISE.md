# Análise do `video-ondas.mp4`

Medido com `ffprobe` e `ffmpeg` (100 frames extraídos em PNG), mais scripts Python (Pillow + NumPy) que leem os pixels.
Os números abaixo são medidos. Onde é hipótese, está escrito "hipótese".

## Arquivo
| item | valor |
|---|---|
| tamanho | 500 × 500 px |
| fps | 25 |
| frames | 100 (4 s) |
| loop | perfeito: a diferença do frame 99 → 0 é igual à de um passo normal (99 → 0 ≈ 8,1 e 0 → 1 ≈ 7,8 de diferença média de pixel) |
| cores | fundo `#000000`, pontos `#ffffff` |

## O ponto
- **Quadrado de 4 × 4 px.** 16.520 das ~20 mil "corridas" verticais de pixels brancos têm exatamente 4 px de altura. As colunas têm 4 ou 5 px de largura, e os 5 px vêm do antialiasing de posições fracionárias.
- O arredondamento que aparece ao dar zoom é efeito da compressão do vídeo (yuv420), não da forma do ponto.
- Quando dois pontos da mesma coluna se encostam, viram uma "barrinha" vertical (corridas de 7 a 29 px).

## A grade
- **40 colunas.** Os centros vão de x = 99,5 a x = 399,5, com passo médio de 7,692 px, ou seja **300 / 39**. Fórmula: `x = 100 + c · 300/39`.
- **40 ondas (linhas).** Medido com uma transformada de Hough em cada coluna: procurei todas as trajetórias `y(t) = base + A·sen(2π·t + fase)` que ficam brancas nos 100 frames. Encontrei 40 por coluna, com bases de y ≈ 99,5 até ≈ 399. O espaçamento é o mesmo passo de **300/39 ≈ 7,69 px**: `base = 100 + r · 300/39`.
- Ou seja, é uma **grade de 40 × 40 pontos** num quadrado de 300 × 300 px, centralizado, e cada ponto só se mexe na vertical.
- Margens: 100 px nas laterais e **80 px** em cima e embaixo. A extensão vertical medida em todos os frames é y = 78…421, que é o centro mais a amplitude (100 − 20 = 80 e 400 + 20 = 420) mais metade do ponto.

## O movimento
- O "quimógrafo" de uma coluna (a coluna empilhada ao longo do tempo) mostra que **cada ponto descreve uma senoide pura no tempo, com exatamente 1 ciclo por loop**.
- **Amplitude A = 20 px**: o ajuste testou 18…22, e só 19–21 encontram as 40 trajetórias; o melhor ajuste por ponto dá 19,5 / 20 / 20,5 com média 20.
- Fórmula do vídeo, com p = frame/100 (0 ≤ p < 1):

  `y(r, c, p) = 100 + r·300/39 + 20 · sen(2π·p + fase[r][c])`

- Easing: **linear** (a senoide no tempo é perfeita; um easing deformaria o quimógrafo).
- Velocidade: **+1 ciclo por loop**.
- Direção: com o y do canvas crescendo para baixo, a fase cresce com o tempo. Em média a fase cai 6,5° por coluna, então as cristas deslizam devagar **para a direita**. Ela também cai 10° por onda, então as cristas também "sobem" pela pilha. Mas o campo é irregular (veja abaixo), por isso a direção varia de região para região.

## A fase de cada ponto (a parte "orgânica")
- Ajustei a fase dos 1.600 pontos (em passos de 0,5°). Pior ajuste: 233/255 de brilho mínimo ao longo dos 100 frames, ou seja, todos os pontos encaixam.
- O campo de fase é **contínuo e suave, sem singularidades** (0 "resíduos" de fase). Desenrolado, ele cobre **3,45 voltas** (0° … 1.241°).
- Testei se seria uma onda **composta** (soma de poucas senoides). **Não é**: com 51 termos o erro ainda é de 29°, e com 171 termos é de 8°.
- A autocorrelação cai à metade em cerca de 10 colunas e 7 linhas, e esse é o comportamento típico de **Perlin noise**. Conclusão: a onda do vídeo é **orgânica** (fase vinda de noise), não composta.
- Por onda, a fase varia em média 2,4 voltas ao longo da largura (de 1,7 a 2,9). No frame 0 isso dá **de 3 a 7 picos visíveis por onda, média 4,2**. O número não é fixo porque o comprimento de onda muda ao longo da linha.

### Hipóteses usadas
1. **Seed do noise.** Não dá para descobrir a seed (nem se era o `noise()` do p5) só pelos pixels. Por isso o modo **"vídeo"** usa a **tabela de fases medida** (`FASE_VIDEO` em `config.js`, 40 × 40, em graus), e o resultado bate pixel a pixel. O modo **"orgânica"** gera um campo parecido com `noise()` e seed, para criar variações novas. Calibrei o padrão (`ruidoEscala` 0,03 e `ruidoVoltas` 8) para ter as mesmas estatísticas do vídeo: variação de fase de 27° por célula e 3,47 voltas no total, na média de 5 seeds. No vídeo são 27°/31° por célula e 3,45 voltas.
2. A posição em x dos pontos não muda com o tempo (medido: as colunas são fixas em todos os 100 frames).
3. O ponto é desenhado com o centro na coordenada (`rectMode(CENTER)`, 4 × 4).

## Valores padrão no CONFIG (preset "vídeo")
| CONFIG | valor |
|---|---|
| largura/altura | 500 |
| fps / duracao | 25 / 4 s |
| forma | `"video"` (senoide + tabela de fases medida) |
| picos / defasagem | 0 / 0 (a tabela já contém tudo) |
| amplitude | 20 |
| velocidade | 1 (ciclo por loop), modo "ida", easing "linear" |
| ondas / pontosPorOnda | 40 / 40 |
| margemX / margemY | 100 / 80 |
| estilo / tamanhoPonto | "pontos" / 4 |
| fundo / corOndas | `#000000` / `#ffffff` |
