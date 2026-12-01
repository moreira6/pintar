// Desenhos originais de Natal, feitos em código (coordenadas em um quadro de 800 x 800).
// Tipos de item:
//   s = traço preto        k = preenchimento preto (olhos, bolinhas)
//   c = apaga o que estiver dentro do formato    T = tubos vazados (chifres)

function estrelaPath(cx, cy, R, r) {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r : R;
    d += (k ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
}

function circ(cx, cy, r) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

const ORIGINAIS = {};

// ---------- Boneco de neve ----------
ORIGINAIS.boneco = [
  { t: 's', d: circ(400, 610, 140) },
  { t: 's', d: circ(400, 372, 105) },
  { t: 's', d: circ(400, 190, 80) },
  // chapéu
  { t: 's', d: 'M305 88H495V112H305Z' },
  { t: 's', d: 'M340 88V10H460V88' },
  { t: 's', d: 'M340 60H460' },
  // rosto
  { t: 'k', d: circ(372, 170, 9) },
  { t: 'k', d: circ(428, 170, 9) },
  { t: 's', d: 'M400 190L475 205L400 220Z' },
  { t: 'k', d: circ(352, 215, 5) },
  { t: 'k', d: circ(366, 230, 5) },
  { t: 'k', d: circ(384, 240, 5) },
  { t: 'k', d: circ(416, 240, 5) },
  { t: 'k', d: circ(434, 230, 5) },
  { t: 'k', d: circ(448, 215, 5) },
  // botões
  { t: 's', d: circ(400, 335, 13) },
  { t: 's', d: circ(400, 375, 13) },
  { t: 's', d: circ(400, 415, 13) },
  { t: 's', d: circ(400, 575, 14) },
  { t: 's', d: circ(400, 625, 14) },
  // braços de galho
  { t: 's', d: 'M296 330L170 270' },
  { t: 's', d: 'M215 292L185 335' },
  { t: 's', d: 'M190 280L165 245' },
  { t: 's', d: 'M504 330L630 270' },
  { t: 's', d: 'M585 292L615 335' },
  { t: 's', d: 'M610 280L635 245' },
  // estrelas e chão
  { t: 's', d: estrelaPath(110, 130, 30, 12) },
  { t: 's', d: estrelaPath(690, 150, 34, 14) },
  { t: 's', d: estrelaPath(660, 500, 24, 10) },
  { t: 's', d: estrelaPath(130, 480, 26, 11) },
  { t: 's', d: 'M40 752Q220 732 400 752T760 752' },
];

// ---------- Árvore de Natal ----------
ORIGINAIS.arvore = [
  { t: 's', d: estrelaPath(400, 68, 45, 19) },
  { t: 's', d: 'M400 105L300 250H340L230 420H280L150 610H650L520 420H570L460 250H500Z' },
  { t: 's', d: 'M340 250H460' },
  { t: 's', d: 'M280 420H520' },
  { t: 's', d: 'M365 610V720H435V610' },
  { t: 's', d: 'M60 720H740' },
  // bolas
  { t: 's', d: circ(400, 205, 15) },
  { t: 's', d: circ(355, 320, 17) },
  { t: 's', d: circ(445, 335, 17) },
  { t: 's', d: circ(400, 390, 15) },
  { t: 's', d: circ(300, 510, 19) },
  { t: 's', d: circ(430, 490, 19) },
  { t: 's', d: circ(520, 555, 19) },
  { t: 's', d: circ(360, 565, 17) },
  { t: 's', d: circ(255, 570, 17) },
  // presentes
  { t: 's', d: 'M200 645H330V720H200Z' },
  { t: 's', d: 'M265 645V720' },
  { t: 's', d: circ(247, 631, 14) },
  { t: 's', d: circ(283, 631, 14) },
  { t: 's', d: 'M470 655H600V720H470Z' },
  { t: 's', d: 'M535 655V720' },
  { t: 's', d: circ(517, 641, 14) },
  { t: 's', d: circ(553, 641, 14) },
  // estrelinhas
  { t: 's', d: estrelaPath(150, 140, 30, 12) },
  { t: 's', d: estrelaPath(650, 190, 34, 14) },
  { t: 's', d: estrelaPath(100, 380, 22, 9) },
  { t: 's', d: estrelaPath(710, 430, 24, 10) },
];

// ---------- Presente ----------
ORIGINAIS.presente = [
  { t: 's', d: 'M200 360H600V700H200Z' },
  { t: 's', d: 'M170 280H630V360H170Z' },
  { t: 's', d: 'M365 280V700' },
  { t: 's', d: 'M435 280V700' },
  { t: 's', d: 'M400 280C340 285 235 280 235 215C235 165 335 150 400 280Z' },
  { t: 's', d: 'M400 280C460 285 565 280 565 215C565 165 465 150 400 280Z' },
  { t: 's', d: circ(400, 285, 26) },
  // bolinhas
  { t: 's', d: circ(270, 450, 20) },
  { t: 's', d: circ(310, 560, 20) },
  { t: 's', d: circ(250, 640, 20) },
  { t: 's', d: circ(520, 440, 20) },
  { t: 's', d: circ(500, 560, 20) },
  { t: 's', d: circ(550, 650, 20) },
  // estrelas
  { t: 's', d: estrelaPath(110, 150, 32, 13) },
  { t: 's', d: estrelaPath(700, 120, 36, 15) },
  { t: 's', d: estrelaPath(710, 430, 24, 10) },
  { t: 's', d: estrelaPath(95, 420, 22, 9) },
];

// ---------- Meia de Natal ----------
ORIGINAIS.meia = [
  { t: 's', d: 'M250 100H500V190H250Z' },
  { t: 's', d: 'M290 100V70C290 40 340 40 340 70V100' },
  { t: 's', d: 'M270 190V500C270 590 290 640 400 660L560 690C650 705 700 640 650 600C620 575 560 570 520 540C490 520 480 490 480 450V190' },
  { t: 's', d: 'M270 250H480' },
  { t: 's', d: 'M270 315H480' },
  { t: 's', d: 'M270 380H480' },
  { t: 's', d: estrelaPath(480, 625, 38, 16) },
  { t: 's', d: estrelaPath(620, 170, 28, 12) },
  { t: 's', d: estrelaPath(130, 250, 30, 12) },
  { t: 's', d: estrelaPath(150, 560, 24, 10) },
  { t: 's', d: estrelaPath(650, 400, 22, 9) },
];

// ---------- Rena ----------
const _cabecaRena = 'M400 250C290 250 230 330 250 450C265 540 330 640 400 650C470 640 535 540 550 450C570 330 510 250 400 250Z';
ORIGINAIS.rena = [
  // chifres (tubos vazados)
  { t: 'T', w: 34, ds: [
    'M338 285C300 210 292 150 255 70',
    'M300 190C260 180 230 150 215 110',
    'M283 140C320 130 340 110 345 75',
    'M462 285C500 210 508 150 545 70',
    'M500 190C540 180 570 150 585 110',
    'M517 140C480 130 460 110 455 75',
  ] },
  // orelhas
  { t: 's', d: 'M268 330C200 290 140 320 135 375C185 410 245 405 278 385Z' },
  { t: 's', d: 'M532 330C600 290 660 320 665 375C615 410 555 405 522 385Z' },
  // cabeça (apaga o que passou por dentro e refaz o contorno)
  { t: 'c', d: _cabecaRena },
  { t: 's', d: _cabecaRena },
  // rosto
  { t: 'k', d: circ(345, 420, 15) },
  { t: 'k', d: circ(455, 420, 15) },
  { t: 'c', d: circ(350, 414, 5) },
  { t: 'c', d: circ(460, 414, 5) },
  { t: 's', d: 'M315 385Q345 365 378 385' },
  { t: 's', d: 'M485 385Q455 365 422 385' },
  { t: 's', d: circ(400, 585, 48) },
  { t: 's', d: circ(300, 505, 22) },
  { t: 's', d: circ(500, 505, 22) },
  // estrelas
  { t: 's', d: estrelaPath(110, 160, 30, 12) },
  { t: 's', d: estrelaPath(700, 150, 34, 14) },
  { t: 's', d: estrelaPath(110, 570, 26, 11) },
  { t: 's', d: estrelaPath(700, 560, 28, 12) },
];
