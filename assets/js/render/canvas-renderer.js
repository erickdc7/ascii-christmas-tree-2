import { CELL_HEIGHT, CELL_WIDTH, CELL_BACKGROUND, SNOW } from '../config.js';
import { SNOW_STRIDE } from './cell-grid.js';
import { ATLAS_WIDTH, createGlyphAtlas } from './glyphs.js';

const BLACK = 0xff000000;
const pack = (red, green, blue) => BLACK | (blue << 16) | (green << 8) | red;

/**
 * Dibujante de respaldo con lienzo 2D, para equipos sin WebGL 2.
 * Pinta un píxel real por píxel virtual y deja que el navegador lo escale.
 */
export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d', { alpha: false });
    this.atlas = createGlyphAtlas();
  }

  resize(grid) {
    this.canvas.width = grid.width;
    this.canvas.height = grid.height;
    this.image = this.context.createImageData(grid.width, grid.height);
    this.pixels = new Uint32Array(this.image.data.buffer);
  }

  render(grid) {
    const { pixels, atlas } = this;
    const { cells, columns, rows, width, height } = grid;
    pixels.fill(BLACK);

    for (let row = 0, cell = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++, cell += 4) {
        const glyph = cells[cell + 3] - 1;
        if (glyph < 0) continue;
        const red = cells[cell];
        const green = cells[cell + 1];
        const blue = cells[cell + 2];
        const stroke = pack(red, green, blue);
        const background = pack(
          red * CELL_BACKGROUND,
          green * CELL_BACKGROUND,
          blue * CELL_BACKGROUND,
        );

        let pixel = row * CELL_HEIGHT * width + column * CELL_WIDTH;
        let texel = glyph * CELL_WIDTH;
        for (let y = 0; y < CELL_HEIGHT; y++) {
          for (let x = 0; x < CELL_WIDTH; x++) {
            pixels[pixel + x] = atlas[texel + x] ? stroke : background;
          }
          pixel += width;
          texel += ATLAS_WIDTH;
        }
      }
    }

    const { snowDots } = grid;
    const plot = (x, y, color) => {
      if (x >= 0 && y >= 0 && x < width && y < height) pixels[y * width + x] = color;
    };
    for (let i = 0; i < grid.snowCount * SNOW_STRIDE; i += SNOW_STRIDE) {
      const left = snowDots[i];
      const top = snowDots[i + 1];
      const size = snowDots[i + 3] | 0;
      if (size <= SNOW.dotSize) {
        const level = (snowDots[i + 2] * 255) | 0;
        const color = pack(level, level, level);
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) plot(left + x, top + y, color);
        continue;
      }
      // Copo: una cruz fina y apagada.
      const level = (snowDots[i + 2] * 255 * SNOW.flakes.opacity) | 0;
      const color = pack(level, level, level);
      const middle = size >> 1;
      for (let step = 0; step < size; step++) {
        plot(left + step, top + middle, color);
        plot(left + middle, top + step, color);
      }
    }
    this.context.putImageData(this.image, 0, 0);
  }
}
