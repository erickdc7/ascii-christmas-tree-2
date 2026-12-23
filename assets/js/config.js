/**
 * Parámetros de la escena. Las medidas están en unidades del mundo 3D
 * (Y hacia arriba) y los colores en [rojo, verde, azul] de 0 a 255.
 */

/** Lado, en píxeles virtuales, del cuadrado donde encaja la escena. */
export const VIEW_SIZE = 805;

/** Tamaño de una celda de carácter, en píxeles virtuales. */
export const CELL_WIDTH = 5;
export const CELL_HEIGHT = 7;

/** Brillo del fondo de cada celda respecto al trazo del carácter. */
export const CELL_BACKGROUND = 97 / 256;

export const SEED = 7;

export const TREE = {
  height: 2.5,
  radius: 1.15,
  baseY: -1.2,
  tiers: 5,
  trunkRadius: 0.13,
  trunkHeight: 0.7,
  /**
   * Tramo de tronco que queda a la vista bajo las ramas. Debe superar la
   * altura del regalo más alto (con su lazo) para que la copa no los atraviese.
   */
  trunkClearance: 0.58,
};

export const CAMERA = {
  distance: 9,
  focal: (2250 * VIEW_SIZE) / 900,
  tilt: 0.22,
  /** Velocidad de giro, en radianes por segundo. */
  spinSpeed: 0.5,
};

/**
 * Luz: viene de arriba a la izquierda y algo de frente, fija respecto a la
 * cámara, así que las caras se iluminan y oscurecen al girar la escena.
 */
export const LIGHT = {
  direction: [-0.5, 0.62, 0.6],
  ambient: 0.56,
  diffuse: 0.66,
};

export const GOLD = [255, 205, 70];
export const RED = [230, 45, 50];
export const BAUBLE_COLORS = [
  RED,
  GOLD,
  [70, 130, 255],
  [255, 125, 190],
  [255, 150, 40],
  [170, 90, 230],
];

/** Bolas que cuelgan del borde de cada piso, del segundo hacia arriba. */
export const BAUBLES_PER_TIER = [7, 6, 4, 3];

/**
 * Muñecos colgados de las puntas de las ramas: cuál, en qué piso (1 = el
 * segundo empezando por abajo) y en qué posición alrededor del árbol, en
 * grados. Están repartidos para no chocar entre sí ni con la guirnalda.
 */
export const ORNAMENTS = [
  { figure: 'elf', tier: 1, angle: 170, scale: 0.95 },
  { figure: 'capybara', tier: 1, angle: 350, scale: 1.1 },
  { figure: 'kitten-orange', tier: 1, angle: 260, scale: 1.1 },
  { figure: 'kitten-gray', tier: 1, angle: 85, scale: 1.1 },
  { figure: 'kitten-white', tier: 2, angle: 215 },
  { figure: 'kitten-tuxedo', tier: 2, angle: 20 },
];

/** Regalos: ángulo y giro en grados, distancia al tronco, tamaño [x, y, z]. */
export const GIFTS = [
  { angle: 200, distance: 1.2, size: [0.55, 0.42, 0.5], yaw: 25, color: [150, 100, 210], ribbon: GOLD, delay: 0 },
  { angle: 250, distance: 1.05, size: [0.42, 0.48, 0.42], yaw: -15, color: [60, 170, 90], ribbon: RED, delay: 0.25 },
  { angle: 320, distance: 1.3, size: [0.6, 0.4, 0.5], yaw: 40, color: RED, ribbon: GOLD, delay: 0.5 },
  { angle: 10, distance: 1.2, size: [0.45, 0.35, 0.45], yaw: 10, color: [60, 100, 230], ribbon: RED, delay: 0.75 },
  { angle: 80, distance: 1.25, size: [0.5, 0.45, 0.5], yaw: -30, color: [235, 120, 40], ribbon: GOLD, delay: 1 },
  { angle: 140, distance: 1.1, size: [0.38, 0.3, 0.38], yaw: 20, color: RED, ribbon: GOLD, delay: 1.25 },
];

export const SNOW = {
  /** Copos en el volumen base; se escala si la pantalla es más ancha o alta. */
  count: 380,
  halfWidth: 3,
  top: 2.4,
  fallSpeed: [0.25, 0.7],
  sway: 0.15,
  /** Lado de cada puntito, en píxeles virtuales. */
  dotSize: 2,
  /** Copos grandes y tenues, más lentos y con más vaivén. */
  flakes: {
    count: 30,
    size: [7, 12],
    fallSpeed: [0.1, 0.24],
    sway: 0.3,
    opacity: 0.48,
  },
};

/** Destellos ocasionales sobre bolas, estrella, cintas y lazos. */
export const SPARKLES = {
  /** Turnos independientes; cada uno enciende un destello cada cierto tiempo. */
  count: 6,
  /** Segundos entre destellos del turno más rápido. */
  period: 1.7,
  /** Parte de ese tiempo en que el destello está encendido. */
  share: 0.4,
  color: [255, 250, 225],
};

/** Giro manual arrastrando con el ratón o el dedo. */
export const DRAG = {
  /** Con qué rapidez el giro vuelve a su velocidad normal al soltar. */
  settle: 1.6,
  /** Tope de velocidad al lanzar el árbol, en radianes por segundo. */
  maxSpeed: 9,
  /** Radianes por pulsación de las flechas del teclado. */
  keyStep: 0.35,
};

/** Instante en que la escena ya está montada por completo, en segundos. */
export const BUILD_DURATION = 9;

/** Tope de píxeles reales del lienzo, para no saturar equipos modestos. */
export const MAX_CANVAS_PIXELS = 8_000_000;
