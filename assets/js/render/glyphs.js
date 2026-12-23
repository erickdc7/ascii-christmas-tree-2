import { CELL_HEIGHT, CELL_WIDTH } from '../config.js';

/** Caracteres dibujados a mano en una rejilla de 5 x 7 píxeles. */
const GLYPH_ROWS = {
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '%': ['##..#', '##..#', '...#.', '..#..', '.#...', '#..##', '#..##'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.###.'],
};

const GLYPH_ORDER = '01#$%&*+=@';

export const GLYPH_COUNT = GLYPH_ORDER.length;

/** Posición de los caracteres que se usan por nombre. */
export const GLYPH_INDEX = {
  star: GLYPH_ORDER.indexOf('*'),
  plus: GLYPH_ORDER.indexOf('+'),
};
export const ATLAS_WIDTH = GLYPH_COUNT * CELL_WIDTH;
export const ATLAS_HEIGHT = CELL_HEIGHT;

/**
 * Todos los caracteres en una sola tira horizontal, un byte por píxel:
 * 255 donde hay trazo y 0 donde hay fondo.
 */
export function createGlyphAtlas() {
  const atlas = new Uint8Array(ATLAS_WIDTH * ATLAS_HEIGHT);
  [...GLYPH_ORDER].forEach((character, glyph) => {
    GLYPH_ROWS[character].forEach((row, y) => {
      for (let x = 0; x < CELL_WIDTH; x++) {
        if (row[x] === '#') atlas[y * ATLAS_WIDTH + glyph * CELL_WIDTH + x] = 255;
      }
    });
  });
  return atlas;
}
