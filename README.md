# Ondas — p5.js

Reconstrução do `video-ondas.mp4` em p5.js 2.4.0, com um painel que muda a animação ao vivo e gera de volta um sketch standalone.

## Como rodar

```bash
cd ondas-p5
python3 -m http.server 8765
```

Abra http://localhost:8765. Para conferir o sketch contra o vídeo, abra http://localhost:8765/comparacao/comparar.html.

> O console mostra um `404 en-US.json` (ou `pt-BR.json`). Isso vem do próprio p5 2.x, que procura uma tradução das mensagens de erro ao lado da página e, se não acha, usa a do CDN. Não afeta nada.

## Mapa dos arquivos

| arquivo | o que tem |
|---|---|
| `index.html` | estrutura da página e ordem dos scripts |
| `style.css` | tema escuro, grid canvas + painel, mobile |
| `config.js` | o objeto `CONFIG` (valores do vídeo), os `PRESETS` e a tabela `FASE_VIDEO` medida |
| `engine.js` | o motor: formas de onda, easing/bezier, geometria, paletas, `desenharQuadro()` |
| `panel.js` | os controles (DOM do p5) e as seções colapsáveis |
| `exporter.js` | gerar código, copiar/baixar, JSON, GIF e o teste exportado × painel |
| `sketch.js` | `setup()` e `draw()` |
| `ANALISE.md` | as medidas do vídeo e as hipóteses usadas |
| `comparacao/` | 4 frames do vídeo e a página que compara com o sketch |

## Onde mexer para mudar X

| quero mudar… | onde |
|---|---|
| os valores iniciais (o que abre na página) | `CONFIG_VIDEO` em `config.js` |
| criar um preset novo | `PRESETS` em `config.js` (liste só o que muda) e uma linha `preset.option(...)` em `panel.js` |
| uma forma de onda, ou criar outra | `formaDaOnda()` em `engine.js` (e a opção no `seletor(... 'forma' ...)` do `panel.js`) |
| um easing | `easing()` em `engine.js` |
| ângulos de uma harmonia de cor | `paletaDaHarmonia()` em `engine.js` |
| a faixa "agradável" das cores aleatórias | `corAleatoriaBonita()` em `engine.js` |
| margens do vídeo (100 px / 80 px) | `margemX` / `margemY` no `CONFIG` |
| limites de um slider | a linha `slider(...)` correspondente em `panel.js` (min, max, passo) |
| como a transparência é aplicada | `comOpacidade()` e o início de `desenharQuadro()` em `engine.js` |
| formatos de borda irregular (início/fim das ondas) | `bordasDasOndas()` em `engine.js` |
| nome/momento do PNG baixado | `baixarPNG()` em `exporter.js` |
| cores e espaçamentos do painel | variáveis no `:root` do `style.css` |

## Como as peças conversam

1. `CONFIG` guarda **toda** a aparência.
2. `calcularCampo(CONFIG)` calcula **uma vez** a fase de cada ponto. Tudo que é sorteado usa `noiseSeed`/`randomSeed`.
3. A cada quadro, `desenharQuadro(CONFIG, campo, quadro)` soma o tempo à fase e desenha. O mesmo quadro sempre sai igual.
4. O painel só escreve no `CONFIG` e chama `mudou()`.
5. O exportador cola o `CONFIG` atual e o texto das **mesmas** funções do `engine.js` (`FUNCOES_DO_MOTOR`, via `.toString()`). O botão **Conferir exportado × painel** roda o código gerado num iframe e compara os pixels.

## Notas

- **Picos vão de 0 a 20** (e não de 1 a 20): o modo "vídeo" precisa de 0, porque a tabela medida já contém toda a ondulação.
- No modo **"vídeo"** a ondulação vem da tabela `FASE_VIDEO` (medida). Para variações novas com a mesma cara, use **"orgânica"**.
- O código exportado inclui a tabela `FASE_VIDEO` só quando a forma é "vídeo".
- O GIF grava exatamente um loop, a partir do quadro 0.
- **Transparência:** "Opacidade do fundo" e "Opacidade das ondas" (seção Cores) valem para todos os modos de cor. O xadrez atrás do canvas mostra onde está transparente.
  - O **PNG** guarda a transparência.
  - O **GIF ignora a opacidade** (testado): o fundo transparente sai preto e as ondas saem com a cor cheia. Para mostrar transparência, use o PNG.
- **Baixar PNG (quadro aleatório)** sorteia um momento do loop atual e salva como `ondas-quadro-N.png`. É útil para mostrar a ideia a um cliente.
- **Paletas:** a cor base entra exatamente como você digitou em todas as harmonias. Na análoga, ela fica no meio do degradê (−30°, 0°, +30°…).
  - No p5 2.x, `saturation()` de uma cor em hex devolve a saturação HSL, e não a HSB. Por isso o motor usa `saturacaoHSB()` (em `engine.js`).
- **Bordas irregulares** (seção Quantidade e área): "Início irregular" e "Final irregular" tiram pontos do começo e/ou do fim de cada onda, até o % da largura escolhido. Os pontos que sobram continuam nas mesmas colunas. Os formatos são aleatório, suave, diagonal e arco. Com 0%, fica igual ao vídeo.
