import { GLYPH_COUNT } from '../render/glyphs.js';

/** Valores guardados por punto: posición, color, instante y orientación. */
const STRIDE = 11;
const NO_NORMAL = [0, 0, 0];

const clampChannel = (value) => Math.max(0, Math.min(255, value));

/** Mezcla los bits de un número para repartir los caracteres sin patrón visible. */
function scramble(value) {
  let mixed = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  mixed = Math.imul(mixed ^ (mixed >>> 12), 0x297a2d39);
  return (mixed ^ (mixed >>> 15)) >>> 0;
}

/**
 * Acumula puntos y los entrega en arreglos compactos, ordenados por instante
 * de aparición: así los puntos visibles en un momento dado son siempre los
 * primeros `n`.
 */
export class PointCloudBuilder {
  constructor() {
    this.values = [];
  }

  /**
   * @param {number[]} position [x, y, z]
   * @param {number[]} color [rojo, verde, azul]
   * @param {number} appearAt segundo en que aparece
   * @param {number[]} [normal] hacia dónde mira la superficie; sin ella, el
   *   punto no recibe sombreado de luz
   * @param {boolean} [shiny] si puede lanzar destellos
   */
  add(position, color, appearAt, normal = NO_NORMAL, shiny = false) {
    this.values.push(
      position[0], position[1], position[2],
      color[0], color[1], color[2],
      appearAt,
      normal[0], normal[1], normal[2],
      shiny ? 1 : 0,
    );
  }

  build() {
    const { values } = this;
    const count = values.length / STRIDE;
    const order = Uint32Array.from({ length: count }, (_, index) => index);
    order.sort((a, b) => values[a * STRIDE + 6] - values[b * STRIDE + 6]);

    const positions = new Float32Array(count * 3);
    const colors = new Uint8Array(count * 3);
    const normals = new Int8Array(count * 3);
    const appearAt = new Float32Array(count);
    const glyphs = new Uint8Array(count);
    const shiny = [];

    for (let i = 0; i < count; i++) {
      const source = order[i] * STRIDE;
      for (let axis = 0; axis < 3; axis++) {
        positions[i * 3 + axis] = values[source + axis];
        colors[i * 3 + axis] = clampChannel(values[source + 3 + axis]);
        normals[i * 3 + axis] = Math.round(values[source + 7 + axis] * 127);
      }
      appearAt[i] = values[source + 6];
      glyphs[i] = scramble(order[i]) % GLYPH_COUNT;
      if (values[source + 10]) shiny.push(i);
    }
    return new PointCloud(positions, colors, normals, appearAt, glyphs, Uint32Array.from(shiny));
  }
}

export class PointCloud {
  constructor(positions, colors, normals, appearAt, glyphs, shiny) {
    this.positions = positions;
    this.colors = colors;
    this.normals = normals;
    this.appearAt = appearAt;
    this.glyphs = glyphs;
    /** Índices de los puntos que pueden lanzar destellos. */
    this.shiny = shiny;
    this.count = appearAt.length;
  }

  /** Cuántos puntos han aparecido ya en el instante `time` (búsqueda binaria). */
  visibleCount(time) {
    let low = 0;
    let high = this.count;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (this.appearAt[middle] <= time) low = middle + 1;
      else high = middle;
    }
    return low;
  }
}
