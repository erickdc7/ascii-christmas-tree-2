import { SNOW, TREE } from '../config.js';

const DEPTH_HALF = 3;

/**
 * Nieve que cae por todo el volumen visible y gira con la escena. Hay dos
 * tipos de partícula: puntitos menudos y unos pocos copos grandes y tenues,
 * más lentos y con más vaivén.
 */
export class Snow {
  constructor(random) {
    this.random = random;
    this.count = 0;
    this.halfWidth = SNOW.halfWidth;
    this.top = SNOW.top;
    this.positions = new Float32Array(0);
    this.sizes = new Float32Array(0);
    this.fallSpeeds = new Float32Array(0);
    this.sways = new Float32Array(0);
    this.phases = new Float32Array(0);
  }

  /**
   * Ajusta el volumen de nieve para cubrir la pantalla: más ancho en
   * pantallas apaisadas y más alto en pantallas verticales.
   */
  resize(halfWidth, top) {
    const { random } = this;
    this.halfWidth = Math.max(SNOW.halfWidth, halfWidth);
    this.top = Math.max(SNOW.top, top);

    const baseVolume = SNOW.halfWidth * (SNOW.top - TREE.baseY);
    const volume = (this.halfWidth * (this.top - TREE.baseY)) / baseVolume;
    const flakes = Math.round(SNOW.flakes.count * volume);
    this.count = flakes + Math.round(SNOW.count * volume);

    this.positions = new Float32Array(this.count * 3);
    this.sizes = new Float32Array(this.count);
    this.fallSpeeds = new Float32Array(this.count);
    this.sways = new Float32Array(this.count);
    this.phases = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      const kind = i < flakes ? SNOW.flakes : SNOW;
      this.positions[i * 3] = random.range(-this.halfWidth, this.halfWidth);
      this.positions[i * 3 + 1] = random.range(TREE.baseY, this.top);
      this.positions[i * 3 + 2] = random.range(-DEPTH_HALF, DEPTH_HALF);
      this.sizes[i] = i < flakes ? random.range(...SNOW.flakes.size) : SNOW.dotSize;
      this.fallSpeeds[i] = random.range(...kind.fallSpeed);
      this.sways[i] = kind.sway;
      this.phases[i] = random.range(0, Math.PI * 2);
    }
  }

  update(time, deltaTime) {
    const { positions, random } = this;
    for (let i = 0; i < this.count; i++) {
      const offset = i * 3;
      positions[offset + 1] -= this.fallSpeeds[i] * deltaTime;
      positions[offset] += Math.sin(time * 1.3 + this.phases[i]) * this.sways[i] * deltaTime;
      // Al tocar el suelo, vuelve a salir por arriba.
      if (positions[offset + 1] < TREE.baseY) {
        positions[offset + 1] = this.top;
        positions[offset] = random.range(-this.halfWidth, this.halfWidth);
      }
    }
  }
}
