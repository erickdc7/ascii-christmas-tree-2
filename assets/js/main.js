import {
  BUILD_DURATION,
  CAMERA,
  CELL_HEIGHT,
  CELL_WIDTH,
  DRAG,
  MAX_CANVAS_PIXELS,
  SEED,
  TREE,
  VIEW_SIZE,
} from './config.js';
import { CanvasRenderer } from './render/canvas-renderer.js';
import { CellGrid } from './render/cell-grid.js';
import { WebGLRenderer } from './render/webgl-renderer.js';
import { buildScene } from './scene/build-scene.js';
import { Snow } from './scene/snow.js';
import { createRandom } from './utils/random.js';

/** Saltos de tiempo máximos: evita un brinco al volver a la pestaña. */
const MAX_DELTA = 0.1;
/** Píxeles virtuales por unidad del mundo a la altura del árbol. */
const PIXELS_PER_UNIT = CAMERA.focal / CAMERA.distance;

class App {
  constructor() {
    this.stage = document.getElementById('stage');
    this.canvas = document.getElementById('scene');
    this.pauseButton = document.getElementById('pause');
    this.replayButton = document.getElementById('replay');

    const random = createRandom(SEED);
    this.scene = buildScene(random);
    this.snow = new Snow(random);
    this.grid = new CellGrid();
    this.renderer = WebGLRenderer.create(this.canvas) ?? new CanvasRenderer(this.canvas);

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // `?t=segundos` congela la escena en ese instante (útil para revisar).
    const frozen = Number.parseFloat(new URLSearchParams(location.search).get('t'));
    this.frozenTime = Number.isFinite(frozen) ? frozen : null;

    this.time = this.startTime();
    this.angle = 0;
    this.spinSpeed = 0;
    this.dragging = false;
    this.paused = false;
    this.built = false;
    this.lastFrame = 0;

    this.bindEvents();
    this.layout();
    requestAnimationFrame((now) => {
      this.lastFrame = now;
      this.tick(now);
    });
  }

  /** Con movimiento reducido la escena empieza ya montada. */
  startTime() {
    return this.reducedMotion.matches ? BUILD_DURATION : 0;
  }

  bindEvents() {
    new ResizeObserver(() => this.layout()).observe(this.stage);
    this.bindDrag();
    this.pauseButton.addEventListener('click', () => this.togglePause());
    this.replayButton.addEventListener('click', () => this.replay());
    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.repeat && !event.key.startsWith('Arrow')) return;
      if (event.code === 'Space') {
        // Sobre un botón, la barra espaciadora ya lo activa por sí sola.
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        this.togglePause();
      } else if (event.key.toLowerCase() === 'r') {
        this.replay();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.angle += event.key === 'ArrowRight' ? DRAG.keyStep : -DRAG.keyStep;
      }
    });
  }

  togglePause() {
    this.paused = !this.paused;
    this.pauseButton.setAttribute('aria-pressed', String(this.paused));
    this.pauseButton.setAttribute('aria-label', this.paused ? 'Reanudar' : 'Pausar');
    this.pauseButton.title = this.paused ? 'Reanudar (Espacio)' : 'Pausar (Espacio)';
  }

  replay() {
    this.time = 0;
  }

  /**
   * Encaja la escena en la ventana. El lado corto equivale siempre a
   * VIEW_SIZE píxeles virtuales, así el árbol ocupa lo mismo en cualquier
   * pantalla; el lado largo solo añade más cielo con nieve.
   */
  layout() {
    const width = this.stage.clientWidth;
    const height = this.stage.clientHeight;
    if (!width || !height) return;

    const cssPerVirtual = Math.min(width, height) / VIEW_SIZE;
    this.grid.resize(
      Math.ceil(width / cssPerVirtual / CELL_WIDTH),
      Math.ceil(height / cssPerVirtual / CELL_HEIGHT),
    );
    const { width: virtualWidth, height: virtualHeight } = this.grid;

    // Nitidez: píxeles reales por píxel virtual, con un tope de tamaño.
    const affordable = Math.sqrt(MAX_CANVAS_PIXELS / (virtualWidth * virtualHeight));
    const pixelRatio = Math.min(cssPerVirtual * (window.devicePixelRatio || 1), affordable);
    this.renderer.resize(this.grid, pixelRatio);
    this.canvas.style.width = `${virtualWidth * cssPerVirtual}px`;
    this.canvas.style.height = `${virtualHeight * cssPerVirtual}px`;

    this.snow.resize(
      virtualWidth / 2 / PIXELS_PER_UNIT,
      virtualHeight / 2 / PIXELS_PER_UNIT + 0.4,
    );
    this.draw();
  }

  tick(now) {
    const deltaTime = Math.min(MAX_DELTA, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (this.frozenTime === null) {
      const speed = this.reducedMotion.matches ? 0.3 : 1;
      if (!this.paused) {
        this.time += deltaTime;
        this.snow.update(this.time, deltaTime * speed);
      }
      this.spin(deltaTime, this.paused ? 0 : CAMERA.spinSpeed * speed);
      this.draw();
    }
    requestAnimationFrame((next) => this.tick(next));
  }

  /**
   * Avanza el giro. Mientras se arrastra manda el dedo; al soltar, el árbol
   * conserva el impulso y vuelve poco a poco a su velocidad normal.
   */
  spin(deltaTime, restSpeed) {
    if (this.dragging) return;
    this.spinSpeed += (restSpeed - this.spinSpeed) * Math.min(1, deltaTime * DRAG.settle);
    this.angle += this.spinSpeed * deltaTime;
  }

  /** Giro manual: arrastrar con ratón o dedo, o flechas del teclado. */
  bindDrag() {
    const { stage } = this;
    let lastX = 0;
    let lastTime = 0;

    stage.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('button')) return;
      this.dragging = true;
      this.spinSpeed = 0;
      lastX = event.clientX;
      lastTime = event.timeStamp;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
    });

    stage.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      // El frente del árbol sigue al dedo: un radio de árbol por radián.
      const radius = this.grid.width && (TREE.radius * PIXELS_PER_UNIT * stage.clientWidth) / this.grid.width;
      const turn = (event.clientX - lastX) / (radius || 1);
      const elapsed = (event.timeStamp - lastTime) / 1000;
      this.angle += turn;
      if (elapsed > 0) {
        const speed = Math.max(-DRAG.maxSpeed, Math.min(DRAG.maxSpeed, turn / elapsed));
        this.spinSpeed += (speed - this.spinSpeed) * 0.5;
      }
      lastX = event.clientX;
      lastTime = event.timeStamp;
    });

    const release = (event) => {
      if (!this.dragging) return;
      this.dragging = false;
      // Si el dedo se detuvo antes de soltar, no hay impulso que conservar.
      if (event.timeStamp - lastTime > 120) this.spinSpeed = 0;
      stage.classList.remove('is-dragging');
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
  }

  draw() {
    const time = this.frozenTime ?? this.time;
    // El saludo aparece cuando el árbol termina de montarse.
    const built = time >= BUILD_DURATION;
    if (built !== this.built) {
      this.built = built;
      this.stage.classList.toggle('is-built', built);
    }
    const angle = this.frozenTime === null ? this.angle : time * CAMERA.spinSpeed;
    this.grid.update(this.scene, time, angle);
    this.grid.updateSnow(this.snow, angle);
    this.renderer.render(this.grid);
  }
}

new App();
