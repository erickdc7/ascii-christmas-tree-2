import { CAMERA, CELL_HEIGHT, CELL_WIDTH, LIGHT, SNOW, SPARKLES } from '../config.js';
import { forEachSparkle } from '../scene/sparkles.js';
import { GLYPH_INDEX } from './glyphs.js';

const TILT_COS = Math.cos(CAMERA.tilt);
const TILT_SIN = Math.sin(CAMERA.tilt);

/** Valores por partícula de nieve: x, y, brillo y tamaño. */
export const SNOW_STRIDE = 4;
/** Brazos del destello: desplazamiento en celdas y fuerza relativa. */
const SPARKLE_ARMS = [
  [0, 0, 1],
  [-1, 0, 0.6],
  [1, 0, 0.6],
  [0, -1, 0.6],
  [0, 1, 0.6],
  [-2, 0, 0.28],
  [2, 0, 0.28],
];
/** Margen para considerar que un punto está en la superficie visible. */
const SPARKLE_DEPTH_SLACK = 0.07;

/** Dirección de la luz, ya dividida para normales guardadas de -127 a 127. */
const LIGHT_LENGTH = Math.hypot(...LIGHT.direction) * 127;
const [LIGHT_X, LIGHT_Y, LIGHT_Z] = LIGHT.direction.map((value) => value / LIGHT_LENGTH);

/** Lo lejano se oscurece para dar sensación de volumen. */
const depthShade = (depth, floor) =>
  Math.min(1, Math.max(floor, floor + ((1 - floor) * (depth + 2.2)) / 4.4));

/**
 * Convierte la escena 3D en una rejilla de celdas de carácter.
 *
 * Cada punto se gira, se inclina y se proyecta en perspectiva; en cada celda
 * gana el punto más cercano a la cámara y su color se sombrea según la
 * distancia y según cuánto mira hacia la luz. El resultado es `cells`: cuatro
 * bytes por celda (rojo, verde, azul y carácter + 1; 0 = celda vacía), listo
 * para que lo pinte cualquiera de los dos dibujantes.
 */
export class CellGrid {
  resize(columns, rows) {
    this.columns = columns;
    this.rows = rows;
    this.width = columns * CELL_WIDTH; // en píxeles virtuales
    this.height = rows * CELL_HEIGHT;
    this.cells = new Uint8Array(columns * rows * 4);
    this.nearest = new Float32Array(columns * rows);
    this.owner = new Int32Array(columns * rows);
    this.snowDots = new Float32Array(0);
    this.snowCount = 0;
  }

  update(scene, time, angle) {
    const { columns, rows, nearest, owner, cells } = this;
    const { positions, colors, normals, glyphs } = scene;
    const count = scene.visibleCount(time);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    nearest.fill(-Infinity);
    owner.fill(-1);

    for (let i = 0, offset = 0; i < count; i++, offset += 3) {
      const sourceX = positions[offset];
      const sourceZ = positions[offset + 2];
      const spunZ = cos * sourceZ - sin * sourceX;
      const z = positions[offset + 1] * TILT_SIN + spunZ * TILT_COS;
      const zoom = CAMERA.focal / (CAMERA.distance - z);

      const column = Math.floor((centerX + (cos * sourceX + sin * sourceZ) * zoom) / CELL_WIDTH);
      if (column < 0 || column >= columns) continue;
      const y = positions[offset + 1] * TILT_COS - spunZ * TILT_SIN;
      const row = Math.floor((centerY - y * zoom) / CELL_HEIGHT);
      if (row < 0 || row >= rows) continue;

      const cell = row * columns + column;
      if (z >= nearest[cell]) {
        nearest[cell] = z;
        owner[cell] = i;
      }
    }

    for (let cell = 0, out = 0; cell < owner.length; cell++, out += 4) {
      const point = owner[cell];
      if (point < 0) {
        cells[out + 3] = 0;
        continue;
      }
      let shade = depthShade(nearest[cell], 0.45);
      const normalX = normals[point * 3];
      const normalY = normals[point * 3 + 1];
      const normalZ = normals[point * 3 + 2];
      if (normalX !== 0 || normalY !== 0 || normalZ !== 0) {
        // La superficie gira con la escena; la luz se queda quieta.
        const facing =
          (cos * normalX + sin * normalZ) * LIGHT_X +
          normalY * LIGHT_Y +
          (cos * normalZ - sin * normalX) * LIGHT_Z;
        shade *= LIGHT.ambient + LIGHT.diffuse * Math.max(0, facing);
      }
      cells[out] = Math.min(255, colors[point * 3] * shade);
      cells[out + 1] = Math.min(255, colors[point * 3 + 1] * shade);
      cells[out + 2] = Math.min(255, colors[point * 3 + 2] * shade);
      cells[out + 3] = glyphs[point] + 1;
    }

    forEachSparkle(scene, time, (point, intensity) => this.paintSparkle(scene, point, intensity, angle));
  }

  /** Pinta un destello en cruz sobre el punto, si no lo tapa nada. */
  paintSparkle(scene, point, intensity, angle) {
    const { columns, rows, cells, nearest } = this;
    const { positions } = scene;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const sourceX = positions[point * 3];
    const sourceZ = positions[point * 3 + 2];
    const spunZ = cos * sourceZ - sin * sourceX;
    const y = positions[point * 3 + 1] * TILT_COS - spunZ * TILT_SIN;
    const z = positions[point * 3 + 1] * TILT_SIN + spunZ * TILT_COS;
    const zoom = CAMERA.focal / (CAMERA.distance - z);
    const column = Math.floor((this.width / 2 + (cos * sourceX + sin * sourceZ) * zoom) / CELL_WIDTH);
    const row = Math.floor((this.height / 2 - y * zoom) / CELL_HEIGHT);
    if (column < 0 || column >= columns || row < 0 || row >= rows) return;
    if (z < nearest[row * columns + column] - SPARKLE_DEPTH_SLACK) return;

    for (const [offsetColumn, offsetRow, strength] of SPARKLE_ARMS) {
      const armColumn = column + offsetColumn;
      const armRow = row + offsetRow;
      if (armColumn < 0 || armColumn >= columns || armRow < 0 || armRow >= rows) continue;
      const out = (armRow * columns + armColumn) * 4;
      const amount = intensity * strength;
      // Una celda vacía parte del negro, así el brazo también luce sobre el cielo.
      const empty = cells[out + 3] === 0;
      for (let channel = 0; channel < 3; channel++) {
        const from = empty ? 0 : cells[out + channel];
        cells[out + channel] = from + (SPARKLES.color[channel] - from) * amount;
      }
      if (offsetColumn === 0 && offsetRow === 0) cells[out + 3] = GLYPH_INDEX.star + 1;
      else if (empty) cells[out + 3] = GLYPH_INDEX.plus + 1;
    }
  }

  /**
   * Proyecta la nieve. Deja en `snowDots` cuatro valores por partícula:
   * esquina superior izquierda y lado en píxeles virtuales, y brillo de 0 a 1.
   */
  updateSnow(snow, angle) {
    if (this.snowDots.length < snow.count * SNOW_STRIDE) {
      this.snowDots = new Float32Array(snow.count * SNOW_STRIDE);
    }
    const { snowDots } = this;
    const { positions } = snow;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    for (let i = 0, offset = 0, out = 0; i < snow.count; i++, offset += 3, out += SNOW_STRIDE) {
      const size = snow.sizes[i];
      // Los puntitos se anclan por su esquina; los copos, por su centro.
      const anchor = size > SNOW.dotSize ? size / 2 : 0;
      const spunZ = cos * positions[offset + 2] - sin * positions[offset];
      const y = positions[offset + 1] * TILT_COS - spunZ * TILT_SIN;
      const z = positions[offset + 1] * TILT_SIN + spunZ * TILT_COS;
      const zoom = CAMERA.focal / (CAMERA.distance - z);
      snowDots[out] = Math.floor(centerX + (cos * positions[offset] + sin * positions[offset + 2]) * zoom - anchor);
      snowDots[out + 1] = Math.floor(centerY - y * zoom - anchor);
      snowDots[out + 2] = depthShade(z, 0.5);
      snowDots[out + 3] = size;
    }
    this.snowCount = snow.count;
  }
}
