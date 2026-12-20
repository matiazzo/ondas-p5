// =====================================================================
// config.js — os VALORES da animação (nada de lógica aqui).
// Pense neste arquivo como as "variáveis CSS" (--cor, --tamanho) do projeto:
// o desenho inteiro lê daqui; o painel só muda estes valores.
// =====================================================================

// CONCEITO JS — comentário: tudo depois de // é ignorado pelo navegador
// (igual ao /* ... */ do CSS, que também funciona em JS).

// CONCEITO JS — const: cria um "nome" para um valor que não será trocado
// por outro (o conteúdo pode mudar, o nome continua apontando para ele).
// let: igual, mas o nome pode passar a apontar para outro valor depois.

// CONCEITO JS — objeto { chave: valor, ... }: um pacote de propriedades com
// nome, como uma regra CSS { color: red; width: 10px } — só que em JS usamos
// vírgula no lugar de ponto-e-vírgula e strings vão entre aspas.

// Valores medidos no vídeo (ver ANALISE.md). É o preset "vídeo".
const CONFIG_VIDEO = {
  // --- Canvas ---
  largura: 500,          // px
  altura: 500,           // px
  fps: 25,               // quadros por segundo (o vídeo tem 25)

  // --- Onda ---
  forma: 'video',        // 'senoide' | 'triangular' | 'serrilhada' | 'quadrada' | 'organica' | 'composta' | 'video'
  picos: 0,              // ciclos completos ao longo da largura (somados ao campo de fase)
  amplitude: 20,         // px para cima e para baixo da linha-base
  defasagem: 0,          // graus de atraso de uma onda para a de baixo
  ruidoEscala: 0.03,     // só 'organica': quão "apertado" é o noise (menor = manchas maiores)
  ruidoVoltas: 8,        // só 'organica': quantas voltas de fase o noise pode somar
  seedOnda: 1,           // só 'organica': semente do noise (outro número = outro relevo)

  // --- Movimento ---
  duracao: 4,            // segundos de um loop
  velocidade: 1,         // ciclos de onda que passam por loop (inteiro; negativo = ao contrário)
  modo: 'ida',           // 'ida' | 'pingpong'
  easing: 'linear',      // 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'easeInOutSine' | 'easeInOutCubic' | 'bezier'
  bezier: [0.25, 0.1, 0.25, 1], // x1, y1, x2, y2 — igual ao cubic-bezier() do CSS

  // --- Quantidade e área ---
  ondas: 40,             // quantas linhas de onda
  pontosPorOnda: 40,     // quantos pontos em cada linha
  tocarLaterais: false,  // true = de borda a borda
  tocarTopoBase: false,  // true = a pilha ocupa toda a altura
  margemX: 100,          // px até o centro do primeiro ponto (laterais)
  margemY: 80,           // px até o ponto mais alto/baixo que a onda alcança
  estilo: 'pontos',      // 'pontos' | 'linha'
  tamanhoPonto: 4,       // px (lado do quadrado)
  espessuraLinha: 1.5,   // px (só no estilo 'linha')
  corteInicio: 0,        // % da largura que cada onda pode perder no começo (0 = todas alinhadas)
  corteFinal: 0,         // % da largura que cada onda pode perder no fim
  formatoCorte: 'aleatorio', // 'aleatorio' | 'suave' | 'diagonal' | 'arco'
  seedBordas: 1,         // muda o sorteio dos cortes ('aleatorio' e 'suave')

  // --- Cores ---
  fundo: '#000000',
  opacidadeFundo: 100,   // % (0 = fundo transparente; aparece no PNG baixado)
  corOndas: '#ffffff',
  opacidadeOndas: 100,   // % — vale para todos os modos de cor
  modoCor: 'uma',        // 'uma' | 'aleatorias' | 'paleta'
  seed: 7,               // semente: o mesmo número sempre sorteia as mesmas cores
  hexBase: '#ff6a3d',    // cor de partida da paleta
  harmonia: 'analoga',   // 'monocromatica' | 'analoga' | 'complementar' | 'dividida' | 'triade' | 'tetradica'
  nCores: 4,             // 2 a 6
  distribuicao: 'degrade', // 'degrade' | 'alternado' | 'aleatorio'
  mudarCorNoLoop: false, // avança as cores a cada fim de loop
  mudanca: 'girar',      // 'girar' | 'seed' | 'lista'
  transicao: 'suave',    // 'corte' | 'suave'
  transicaoPct: 30       // % do início do loop seguinte usado na transição suave
};

// Outros pontos de partida, para brincar. Cada um só lista o que muda
// em relação ao vídeo (o resto é copiado do CONFIG_VIDEO, ver copiarConfig).
const PRESETS = {
  video: {},
  organicaColorida: { forma: 'organica', modoCor: 'paleta', harmonia: 'analoga', seed: 3 },
  senoideClassica: { forma: 'senoide', picos: 3, defasagem: 12, amplitude: 24, estilo: 'linha', ondas: 30, pontosPorOnda: 120 },
  triadePulsante: { forma: 'composta', picos: 2, defasagem: 20, modoCor: 'paleta', harmonia: 'triade', nCores: 3,
                    distribuicao: 'alternado', easing: 'easeInOutCubic', mudarCorNoLoop: true }
};

// Cria uma cópia independente do preset (para o painel poder mexer à vontade
// sem estragar os valores originais).
// CONCEITO JS — function: um bloco de instruções com nome, que você "chama"
// depois com nome(...). Parecido com uma classe CSS reutilizável: escreve uma
// vez, usa várias. "return" devolve o resultado para quem chamou.
function copiarConfig(nomeDoPreset) {
  // JSON.parse(JSON.stringify(x)) = transforma em texto e de volta em objeto:
  // um jeito simples de fazer uma cópia "funda" (sem compartilhar nada).
  const copia = JSON.parse(JSON.stringify(CONFIG_VIDEO));
  // Object.assign(destino, origem): copia as chaves da origem por cima do destino
  // (como uma regra CSS mais específica sobrescrevendo outra).
  return Object.assign(copia, JSON.parse(JSON.stringify(PRESETS[nomeDoPreset] || {})));
}

// O CONFIG "vivo": é este objeto que o desenho lê a cada quadro.
let CONFIG = copiarConfig('video');

// Fase (em graus) de cada um dos 40 × 40 pontos, medida quadro a quadro no
// vídeo (ver ANALISE.md). Só é usada quando CONFIG.forma === 'video'.
// CONCEITO JS — array [a, b, c]: uma lista em ordem, numerada a partir de 0.
// Aqui é uma lista de listas: FASE_VIDEO[linha][coluna].
const FASE_VIDEO = [
  [ 773,  812,  851,  884,  909,  925,  940,  952,  970,  996, 1038, 1092, 1154, 1215, 1270, 1309, 1338, 1360, 1371, 1384, 1397, 1390, 1368, 1344, 1322, 1314, 1329, 1363, 1403, 1441, 1462, 1464, 1458, 1456, 1454, 1461, 1478, 1494, 1518, 1537],
  [ 778,  818,  855,  880,  895,  904,  906,  914,  922,  944,  984, 1036, 1096, 1160, 1208, 1243, 1264, 1278, 1282, 1290, 1302, 1305, 1292, 1278, 1264, 1260, 1278, 1312, 1360, 1399, 1420, 1422, 1418, 1416, 1418, 1427, 1445, 1461, 1474, 1482],
  [ 792,  827,  860,  878,  888,  883,  874,  872,  876,  894,  934,  984, 1042, 1102, 1147, 1178, 1194, 1196, 1197, 1198, 1212, 1217, 1213, 1209, 1205, 1205, 1224, 1258, 1310, 1350, 1374, 1376, 1374, 1372, 1378, 1388, 1410, 1424, 1432, 1433],
  [ 806,  841,  866,  878,  878,  865,  848,  840,  836,  855,  891,  938,  994, 1048, 1093, 1122, 1130, 1130, 1124, 1124, 1135, 1144, 1146, 1148, 1147, 1148, 1165, 1203, 1256, 1298, 1320, 1324, 1323, 1324, 1330, 1346, 1369, 1384, 1388, 1385],
  [ 828,  850,  868,  869,  861,  839,  816,  800,  797,  813,  847,  888,  940,  992, 1034, 1060, 1069, 1065, 1058, 1060, 1070, 1079, 1084, 1088, 1088, 1090, 1108, 1144, 1190, 1230, 1252, 1254, 1254, 1257, 1264, 1284, 1308, 1328, 1340, 1338],
  [ 849,  862,  864,  860,  840,  812,  786,  766,  760,  772,  800,  836,  879,  924,  962,  987, 1000, 1001, 1002, 1004, 1016, 1030, 1045, 1055, 1062, 1066, 1078, 1100, 1128, 1150, 1162, 1164, 1167, 1172, 1184, 1206, 1236, 1262, 1278, 1290],
  [ 870,  868,  860,  841,  818,  786,  756,  734,  724,  732,  758,  785,  818,  853,  886,  914,  932,  942,  952,  960,  973,  991, 1016, 1042, 1054, 1062, 1063, 1063, 1064, 1065, 1064, 1064, 1070, 1080, 1096, 1122, 1154, 1186, 1214, 1237],
  [ 885,  873,  850,  824,  794,  758,  724,  701,  691,  698,  716,  732,  754,  784,  810,  836,  859,  882,  898,  912,  928,  953,  986, 1022, 1048, 1058, 1049, 1026, 1000,  974,  962,  962,  972,  984, 1004, 1034, 1068, 1105, 1147, 1182],
  [ 896,  872,  843,  812,  776,  740,  704,  678,  666,  671,  683,  694,  710,  732,  756,  782,  810,  836,  860,  879,  893,  918,  962, 1000, 1030, 1044, 1026,  991,  946,  907,  886,  886,  896,  912,  934,  964, 1002, 1042, 1088, 1134],
  [ 898,  872,  837,  807,  770,  728,  689,  662,  648,  654,  664,  676,  688,  704,  726,  750,  777,  804,  826,  845,  857,  885,  926,  966,  997, 1009,  991,  952,  904,  862,  836,  840,  848,  864,  890,  921,  956,  998, 1045, 1092],
  [ 896,  868,  836,  801,  766,  726,  687,  662,  648,  649,  656,  661,  666,  681,  697,  720,  746,  772,  792,  806,  817,  844,  884,  928,  956,  966,  948,  910,  864,  824,  802,  802,  810,  826,  854,  886,  923,  962, 1008, 1049],
  [ 894,  864,  832,  800,  768,  731,  696,  674,  660,  660,  662,  656,  656,  660,  674,  694,  719,  744,  762,  774,  782,  810,  852,  894,  921,  928,  913,  879,  833,  798,  778,  775,  786,  806,  832,  862,  899,  936,  972, 1012],
  [ 884,  858,  826,  796,  768,  740,  712,  694,  682,  682,  675,  663,  648,  644,  654,  678,  700,  720,  737,  749,  756,  780,  824,  864,  893,  896,  878,  846,  808,  770,  753,  756,  765,  782,  808,  840,  878,  912,  942,  968],
  [ 864,  840,  814,  788,  768,  743,  725,  708,  700,  700,  689,  668,  643,  633,  642,  663,  686,  704,  717,  728,  732,  756,  792,  835,  864,  864,  842,  808,  772,  742,  724,  727,  737,  753,  780,  816,  849,  881,  905,  924],
  [ 836,  816,  792,  776,  764,  746,  734,  724,  714,  712,  699,  672,  650,  633,  640,  664,  682,  704,  715,  718,  719,  740,  781,  814,  840,  838,  814,  778,  742,  710,  692,  694,  702,  722,  748,  782,  817,  847,  868,  888],
  [ 799,  783,  769,  760,  752,  743,  734,  727,  720,  717,  702,  682,  661,  653,  661,  682,  704,  719,  731,  736,  732,  750,  778,  806,  824,  816,  786,  747,  706,  672,  656,  654,  665,  685,  708,  741,  778,  809,  833,  852],
  [ 765,  752,  744,  738,  736,  734,  726,  716,  707,  703,  697,  692,  687,  692,  704,  726,  747,  762,  772,  776,  769,  778,  790,  805,  808,  794,  760,  718,  670,  634,  618,  618,  624,  643,  668,  700,  736,  769,  806,  832],
  [ 738,  725,  716,  716,  720,  720,  711,  702,  694,  687,  693,  705,  719,  742,  764,  783,  802,  817,  828,  830,  816,  811,  808,  804,  792,  768,  731,  684,  635,  594,  575,  575,  582,  601,  624,  655,  691,  732,  777,  815],
  [ 721,  706,  699,  704,  714,  715,  708,  696,  684,  679,  690,  720,  760,  796,  824,  842,  860,  873,  883,  881,  864,  848,  830,  804,  778,  747,  708,  656,  604,  562,  539,  541,  550,  568,  590,  622,  656,  698,  752,  805],
  [ 721,  709,  704,  709,  721,  724,  718,  704,  691,  686,  700,  738,  788,  834,  864,  879,  896,  908,  916,  912,  893,  868,  838,  802,  768,  730,  684,  632,  574,  534,  508,  508,  520,  535,  558,  588,  622,  670,  727,  788],
  [ 740,  731,  726,  734,  751,  752,  746,  730,  720,  709,  723,  764,  812,  856,  881,  897,  908,  917,  919,  910,  886,  860,  825,  785,  748,  711,  662,  605,  551,  507,  484,  483,  495,  511,  534,  562,  597,  642,  700,  758],
  [ 774,  764,  766,  776,  788,  790,  782,  765,  752,  744,  754,  792,  839,  880,  906,  914,  915,  906,  896,  877,  851,  824,  794,  762,  729,  690,  641,  590,  537,  496,  476,  474,  482,  499,  520,  546,  580,  616,  664,  712],
  [ 820,  817,  816,  827,  838,  840,  828,  810,  792,  782,  792,  828,  873,  911,  929,  928,  914,  886,  854,  824,  792,  772,  752,  730,  706,  668,  622,  574,  529,  494,  477,  479,  485,  498,  513,  538,  568,  594,  624,  649],
  [ 876,  872,  876,  881,  891,  888,  876,  856,  836,  822,  834,  866,  904,  942,  955,  942,  908,  857,  806,  761,  728,  712,  704,  696,  678,  643,  600,  556,  520,  492,  481,  478,  483,  492,  507,  526,  552,  569,  576,  576],
  [ 936,  932,  934,  936,  946,  936,  919,  896,  875,  862,  868,  900,  938,  966,  973,  952,  903,  836,  764,  711,  673,  660,  662,  661,  653,  622,  579,  540,  511,  486,  480,  477,  480,  488,  494,  510,  530,  538,  526,  510],
  [ 999,  993,  990,  992,  994,  986,  966,  938,  914,  902,  904,  932,  962,  990,  992,  960,  904,  827,  748,  688,  646,  636,  638,  638,  630,  601,  556,  522,  493,  475,  462,  463,  464,  465,  471,  486,  500,  501,  482,  456],
  [1046, 1044, 1039, 1039, 1038, 1026, 1004,  980,  958,  943,  945,  962,  987,  998,  994,  961,  900,  822,  745,  686,  642,  624,  621,  618,  604,  570,  528,  492,  465,  446,  440,  436,  438,  436,  439,  446,  456,  452,  438,  417],
  [1068, 1069, 1070, 1067, 1068, 1062, 1044, 1028, 1010,  996,  990,  992,  998,  993,  978,  942,  890,  822,  754,  699,  656,  630,  614,  592,  568,  532,  490,  462,  438,  424,  415,  415,  408,  403,  400,  401,  406,  408,  404,  395],
  [1074, 1083, 1091, 1092, 1085, 1085, 1081, 1072, 1062, 1047, 1032, 1020, 1002,  984,  956,  924,  877,  826,  772,  726,  682,  643,  606,  572,  537,  494,  454,  430,  408,  401,  395,  394,  386,  375,  360,  354,  359,  366,  380,  390],
  [1072, 1088, 1099, 1100, 1096, 1100, 1106, 1106, 1101, 1090, 1064, 1036, 1005,  969,  934,  900,  866,  827,  788,  750,  702,  658,  606,  554,  508,  458,  423,  398,  385,  381,  376,  376,  362,  347,  330,  322,  320,  337,  360,  392],
  [1065, 1088, 1103, 1105, 1101, 1108, 1116, 1127, 1126, 1112, 1084, 1046, 1005,  962,  923,  891,  862,  830,  795,  760,  714,  664,  606,  544,  492,  444,  404,  384,  372,  372,  369,  366,  352,  333,  312,  300,  301,  318,  352,  390],
  [1066, 1084, 1100, 1102, 1098, 1108, 1116, 1128, 1128, 1116, 1085, 1050, 1006,  962,  923,  890,  860,  828,  800,  762,  715,  666,  605,  544,  491,  439,  403,  383,  374,  369,  368,  367,  351,  333,  312,  300,  298,  316,  348,  390],
  [1060, 1076, 1090, 1090, 1091, 1100, 1116, 1132, 1135, 1122, 1094, 1058, 1018,  974,  936,  901,  870,  836,  799,  762,  718,  664,  606,  542,  486,  438,  405,  383,  374,  372,  370,  368,  353,  332,  313,  298,  297,  312,  341,  382],
  [1050, 1058, 1067, 1068, 1071, 1092, 1115, 1136, 1144, 1136, 1108, 1075, 1034,  992,  955,  917,  882,  844,  801,  762,  718,  668,  604,  543,  486,  440,  406,  388,  374,  373,  372,  371,  356,  338,  316,  300,  296,  306,  334,  370],
  [1032, 1034, 1040, 1040, 1049, 1076, 1110, 1140, 1155, 1144, 1120, 1088, 1049, 1010,  972,  937,  894,  850,  804,  762,  720,  671,  608,  544,  488,  443,  412,  395,  387,  383,  384,  380,  364,  346,  323,  304,  299,  304,  327,  357],
  [1000, 1003, 1006, 1012, 1024, 1061, 1102, 1136, 1156, 1146, 1124, 1092, 1055, 1016,  980,  945,  903,  855,  806,  766,  723,  673,  614,  550,  495,  457,  430,  412,  406,  402,  402,  397,  386,  362,  338,  317,  306,  307,  326,  351],
  [ 960,  962,  970,  976,  997, 1037, 1082, 1124, 1148, 1140, 1118, 1087, 1051, 1011,  976,  943,  898,  854,  808,  768,  729,  682,  626,  570,  518,  478,  454,  441,  434,  432,  437,  429,  416,  390,  363,  338,  322,  322,  334,  356],
  [ 914,  926,  942,  954,  978, 1022, 1067, 1102, 1124, 1115, 1094, 1066, 1034,  996,  962,  928,  892,  849,  806,  772,  736,  695,  643,  590,  545,  506,  484,  470,  465,  463,  461,  459,  440,  417,  388,  360,  340,  332,  341,  362],
  [ 867,  894,  918,  946,  968, 1004, 1042, 1065, 1078, 1071, 1050, 1029,  999,  966,  936,  908,  872,  838,  800,  772,  742,  702,  659,  611,  571,  543,  520,  502,  492,  482,  478,  476,  461,  438,  410,  380,  358,  346,  353,  368],
  [ 819,  862,  900,  934,  962,  989, 1010, 1022, 1025, 1017, 1002,  983,  959,  930,  906,  879,  850,  820,  796,  773,  748,  716,  676,  639,  602,  580,  556,  535,  514,  500,  494,  492,  479,  458,  430,  402,  380,  363,  368,  380],
];
