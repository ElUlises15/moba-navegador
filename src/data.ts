// Datos del juego: mapa, campeones, objetos. Nombres y arte 100% originales.
export const MAP = 6000;
export const refl = (p: number[]) => [MAP - p[0], MAP - p[1]];
export const TEAM_NAMES = ['Azul', 'Rojo'];
export const TEAM_COL = ['#3b8cff', '#ff4b4b'];
export const NEXUS = [[650, 5350], [5350, 650]];
export const FOUNTAIN = [[280, 5720], [5720, 280]];
// caminos de línea (de base azul a base roja)
export const LANES = [
  [[650, 5350], [600, 4450], [600, 1100], [1100, 600], [4450, 600], [5350, 650]],
  [[650, 5350], [5350, 650]],
  [[650, 5350], [1550, 5400], [4900, 5400], [5400, 4900], [5400, 1550], [5350, 650]],
];
export const LANE_NAMES = ['Superior', 'Central', 'Inferior'];
const mid = (t: number) => [650 + 4700 * t, 5350 - 4700 * t];
// torres azules por línea [exterior, interior, inhibidor], + inhibidor
export const BLUE_TOWERS = [
  [[600, 1900], [600, 3000], [600, 4000]],
  [mid(0.4), mid(0.3), mid(0.18)],
  [[4100, 5400], [3000, 5400], [2000, 5400]],
];
export const BLUE_INHIB = [[600, 4350], mid(0.12), [1650, 5400]];
export const BLUE_NEXUS_TOWERS = [[850, 4950], [1050, 5150]];
// paredes del lado azul: rects [x,y,w,h] y círculos [x,y,r]
const BR = [[950, 1400, 300, 900], [950, 3500, 300, 700], [1900, 4800, 900, 250], [3900, 4900, 700, 250]];
const BC = [[1800, 3600, 250], [1700, 2650, 200], [2600, 4000, 230], [3500, 4050, 220], [2050, 1250, 160], [4750, 3950, 160]];
export const WALL_RECTS = [...BR, ...BR.map(r => [MAP - r[0] - r[2], MAP - r[1] - r[3], r[2], r[3]])];
export const WALL_CIRCLES = [...BC, ...BC.map(c => [MAP - c[0], MAP - c[1], c[2]])];
export const RIVER = [[700, 700], [3000, 3000], [5300, 5300]];

// Monstruos de la jungla
export const MONSTERS: any = {
  azul: { name: 'Espíritu de Escarcha', hp: 1900, ad: 45, r: 55, gold: 90, xp: 160, buff: 'azul', col: '#5ad1ff' },
  roja: { name: 'Bestia Ígnea', hp: 1900, ad: 55, r: 55, gold: 90, xp: 160, buff: 'roja', col: '#ff7a33' },
  lobo: { name: 'Lobo Gris', hp: 1100, ad: 30, r: 40, gold: 55, xp: 90, col: '#9aa0a6' },
  lobito: { name: 'Lobezno', hp: 420, ad: 14, r: 26, gold: 15, xp: 25, col: '#b8bcc2' },
  cuervo: { name: 'Cuervo Mayor', hp: 900, ad: 30, r: 36, gold: 50, xp: 80, col: '#6b4f8a' },
  cuervito: { name: 'Cuervito', hp: 300, ad: 10, r: 22, gold: 12, xp: 20, col: '#8d74a8' },
  golem: { name: 'Gólem de Musgo', hp: 1200, ad: 35, r: 44, gold: 55, xp: 85, col: '#6f8f4e' },
  sapo: { name: 'Sapo Antiguo', hp: 1500, ad: 40, r: 48, gold: 80, xp: 120, col: '#4fa36b' },
  draco: { name: 'Draco del Río', hp: 4200, ad: 110, r: 75, gold: 120, xp: 350, buff: 'draco', col: '#e6c24a', epic: 1 },
  coloso: { name: 'Coloso del Abismo', hp: 8500, ad: 190, r: 95, gold: 250, xp: 700, buff: 'coloso', col: '#a64dff', epic: 1 },
};
const BCAMPS = [
  { pos: [1500, 3000], m: ['azul'], resp: 150 },
  { pos: [1450, 2200], m: ['lobo', 'lobito', 'lobito'], resp: 100 },
  { pos: [2100, 3100], m: ['cuervo', 'cuervito', 'cuervito'], resp: 100 },
  { pos: [3000, 4500], m: ['roja'], resp: 150 },
  { pos: [3600, 4650], m: ['golem', 'golem'], resp: 100 },
  { pos: [2400, 4450], m: ['sapo'], resp: 100 },
];
export const CAMPS = [
  ...BCAMPS, ...BCAMPS.map(c => ({ ...c, pos: refl(c.pos) })),
  { pos: [4150, 4250], m: ['draco'], resp: 300, first: 120 },
  { pos: [1850, 1750], m: ['coloso'], resp: 360, first: 480 },
];

export const MINIONS: any = {
  melee: { hp: 480, ad: 13, range: 110, as: 1.2, ms: 325, r: 24, gold: 21, xp: 60, armor: 10 },
  caster: { hp: 300, ad: 22, range: 480, as: 0.8, ms: 325, r: 20, gold: 15, xp: 30, ranged: 1, armor: 0 },
  siege: { hp: 900, ad: 40, range: 320, as: 0.7, ms: 325, r: 32, gold: 55, xp: 90, ranged: 1, armor: 20 },
  super: { hp: 1600, ad: 70, range: 160, as: 0.85, ms: 340, r: 36, gold: 40, xp: 90, armor: 40 },
};

// Campeones originales
export const CHAMPS: any[] = [
  { id: 'ignea', name: 'Ignea', role: 'Maga', col: '#ff8a2a', ranged: 1, range: 525, hp: 560, hpL: 92, mp: 420, mpL: 28, ad: 52, adL: 3, as: 0.64, asL: 0.015, ar: 20, arL: 4, mr: 30, mrL: 1.3, ms: 330, proj: '#ffb347',
    desc: 'Hechicera de fuego: mucho daño en área desde lejos.',
    ab: [
      { n: 'Bola de fuego', d: 'Lanza una bola de fuego que daña al primer enemigo.', cd: [7, 6.5, 6, 5.5, 5], cost: [50, 55, 60, 65, 70], range: 950, t: 'point' },
      { n: 'Columna ígnea', d: 'Tras un instante, estalla un área que daña y ralentiza.', cd: [11, 10, 9, 8, 7], cost: [70, 75, 80, 85, 90], range: 850, t: 'point' },
      { n: 'Paso de ceniza', d: 'Se teletransporta una distancia corta.', cd: [16, 14.5, 13, 11.5, 10], cost: [60, 60, 60, 60, 60], range: 420, t: 'point' },
      { n: 'Lluvia de meteoros', d: 'Gran área de daño masivo tras 1 segundo.', cd: [90, 75, 60], cost: [100, 100, 100], range: 1300, t: 'point' },
    ] },
  { id: 'vela', name: 'Vela', role: 'Tiradora', col: '#7dff8a', ranged: 1, range: 600, hp: 590, hpL: 95, mp: 330, mpL: 35, ad: 60, adL: 3.2, as: 0.68, asL: 0.03, ar: 24, arL: 4.2, mr: 30, mrL: 1.3, ms: 330, proj: '#c8ffd0',
    desc: 'Arquera: daño sostenido con ataques básicos.',
    ab: [
      { n: 'Ráfaga', d: 'Gana mucha velocidad de ataque durante 4 s.', cd: [12, 11, 10, 9, 8], cost: [40, 40, 40, 40, 40], range: 0, t: 'self' },
      { n: 'Flecha de escarcha', d: 'Flecha larga que daña y ralentiza.', cd: [10, 9, 8, 7, 6], cost: [60, 65, 70, 75, 80], range: 1150, t: 'point' },
      { n: 'Voltereta', d: 'Rueda rápidamente hacia una dirección.', cd: [14, 12.5, 11, 9.5, 8], cost: [40, 40, 40, 40, 40], range: 350, t: 'point' },
      { n: 'Disparo del horizonte', d: 'Flecha gigante que cruza el mapa y aturde al primer campeón.', cd: [90, 75, 60], cost: [100, 100, 100], range: 4000, t: 'point' },
    ] },
  { id: 'bronn', name: 'Bronn', role: 'Tanque', col: '#c9a26b', ranged: 0, range: 150, hp: 680, hpL: 115, mp: 300, mpL: 40, ad: 64, adL: 3.5, as: 0.62, asL: 0.015, ar: 36, arL: 5, mr: 32, mrL: 2, ms: 335,
    desc: 'Coloso de piedra: inicia peleas y aguanta muchísimo.',
    ab: [
      { n: 'Embestida', d: 'Carga hacia adelante, daña y aturde a los enemigos que atraviesa.', cd: [13, 12, 11, 10, 9], cost: [60, 65, 70, 75, 80], range: 550, t: 'point' },
      { n: 'Coraza de piedra', d: 'Gana un escudo que absorbe daño.', cd: [14, 13, 12, 11, 10], cost: [50, 55, 60, 65, 70], range: 0, t: 'self' },
      { n: 'Temblor', d: 'Golpea el suelo: daña y ralentiza alrededor.', cd: [8, 7.5, 7, 6.5, 6], cost: [40, 45, 50, 55, 60], range: 0, t: 'self' },
      { n: 'Puño de la montaña', d: 'Salta a una zona y aturde a todos los enemigos al caer.', cd: [110, 95, 80], cost: [100, 100, 100], range: 750, t: 'point' },
    ] },
  { id: 'nyra', name: 'Nyra', role: 'Asesina', col: '#b05cff', ranged: 0, range: 140, hp: 600, hpL: 98, mp: 320, mpL: 30, ad: 66, adL: 3.6, as: 0.66, asL: 0.025, ar: 28, arL: 4.2, mr: 32, mrL: 1.5, ms: 345,
    desc: 'Asesina de las sombras: entra, elimina y desaparece.',
    ab: [
      { n: 'Tajo sombrío', d: 'Salta hacia un enemigo y lo corta.', cd: [9, 8.5, 8, 7.5, 7], cost: [40, 45, 50, 55, 60], range: 600, t: 'unit' },
      { n: 'Velo', d: 'Se vuelve invisible 2,5 s y gana velocidad.', cd: [20, 18, 16, 14, 12], cost: [60, 60, 60, 60, 60], range: 0, t: 'self' },
      { n: 'Danza de hojas', d: 'Gira y daña a los enemigos cercanos.', cd: [7, 6.5, 6, 5.5, 5], cost: [35, 35, 35, 35, 35], range: 0, t: 'self' },
      { n: 'Ejecución', d: 'Golpe letal: más daño cuanto menos vida tenga el objetivo.', cd: [80, 65, 50], cost: [100, 100, 100], range: 450, t: 'unit' },
    ] },
  { id: 'solenne', name: 'Solenne', role: 'Soporte', col: '#ffe36b', ranged: 1, range: 550, hp: 570, hpL: 90, mp: 400, mpL: 40, ad: 50, adL: 3, as: 0.62, asL: 0.015, ar: 24, arL: 4, mr: 30, mrL: 1.3, ms: 330, proj: '#fff6b0',
    desc: 'Guardiana de luz: cura, protege e inmoviliza.',
    ab: [
      { n: 'Lazo de luz', d: 'Proyectil que daña e inmoviliza al primer enemigo.', cd: [13, 12, 11, 10, 9], cost: [60, 65, 70, 75, 80], range: 1100, t: 'point' },
      { n: 'Bendición', d: 'Cura a los aliados en un área.', cd: [12, 11, 10, 9, 8], cost: [70, 80, 90, 100, 110], range: 800, t: 'point' },
      { n: 'Égida', d: 'Escudo y velocidad para el aliado más cercano al cursor (o para ella).', cd: [12, 11, 10, 9, 8], cost: [60, 60, 60, 60, 60], range: 750, t: 'point' },
      { n: 'Aurora', d: 'Cura a los aliados cercanos y daña a los enemigos alrededor.', cd: [100, 85, 70], cost: [100, 100, 100], range: 0, t: 'self' },
    ] },
];

export const ITEMS: any[] = [
  { n: 'Espada larga', c: 350, s: { ad: 10 }, i: '🗡️' },
  { n: 'Tomo amplificador', c: 435, s: { ap: 20 }, i: '📘' },
  { n: 'Daga', c: 300, s: { as: 0.12 }, i: '🔪' },
  { n: 'Cristal de rubí', c: 400, s: { hp: 150 }, i: '❤️' },
  { n: 'Cota de malla', c: 450, s: { ar: 25 }, i: '🛡️' },
  { n: 'Capa antimagia', c: 450, s: { mr: 25 }, i: '🧥' },
  { n: 'Botas veloces', c: 300, s: { ms: 45 }, i: '👢', uniq: 1 },
  { n: 'Hoja vampírica', c: 1300, s: { ad: 35, ls: 0.12 }, i: '🩸' },
  { n: 'Arco tempestad', c: 1500, s: { ad: 25, as: 0.3, crit: 0.2 }, i: '🏹' },
  { n: 'Báculo del abismo', c: 1600, s: { ap: 90 }, i: '🔮' },
  { n: 'Orbe de eco', c: 1200, s: { ap: 50, mp: 300, cdr: 0.15 }, i: '🌀' },
  { n: 'Égida del titán', c: 1500, s: { hp: 400, ar: 40 }, i: '🏰' },
  { n: 'Velo espectral', c: 1400, s: { hp: 300, mr: 45 }, i: '👻' },
  { n: 'Martillo de guerra', c: 1400, s: { ad: 30, hp: 250, cdr: 0.1 }, i: '🔨' },
  { n: 'Reliquia sagrada', c: 1100, s: { ap: 40, hp: 200, cdr: 0.1 }, i: '✨' },
];
// Compras sugeridas por los bots según campeón
export const BOT_BUILD: any = {
  ignea: [1, 6, 10, 9, 14, 3], vela: [0, 6, 8, 7, 2, 12], bronn: [3, 6, 11, 12, 13, 4],
  nyra: [0, 6, 7, 13, 8, 12], solenne: [1, 6, 14, 10, 11, 12],
};
export const xpNeed = (lv: number) => 280 + (lv - 1) * 100;
export const SPELLS = [{ n: 'Destello', k: 'D', cd: 180, i: '⚡' }, { n: 'Curar', k: 'F', cd: 160, i: '💚' }];
