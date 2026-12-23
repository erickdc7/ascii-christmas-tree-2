import { CELL_BACKGROUND, CELL_HEIGHT, CELL_WIDTH, SNOW } from '../config.js';
import { SNOW_STRIDE } from './cell-grid.js';
import { ATLAS_HEIGHT, ATLAS_WIDTH, createGlyphAtlas } from './glyphs.js';

const QUAD_VERTEX = `#version 300 es
in vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

/**
 * Para cada píxel de pantalla: busca su celda, lee color y carácter, y mira
 * en el atlas si cae sobre un trazo o sobre el fondo. Se toman cuatro
 * muestras por píxel para que los trazos queden uniformes aunque la celda no
 * mida un número entero de píxeles.
 */
const QUAD_FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uCells;
uniform sampler2D uGlyphs;
uniform vec2 uGrid;        // columnas, filas
uniform float uViewHeight; // alto del lienzo en píxeles reales
uniform float uVirtualPerPixel;

out vec4 outColor;

const vec2 CELL = vec2(${CELL_WIDTH}.0, ${CELL_HEIGHT}.0);
const float BACKGROUND = ${CELL_BACKGROUND.toFixed(5)};

vec3 colorAt(vec2 position) {
  vec2 gridPosition = position / CELL;
  ivec2 cell = ivec2(floor(gridPosition));
  if (cell.x < 0 || cell.y < 0 || cell.x >= int(uGrid.x) || cell.y >= int(uGrid.y)) return vec3(0.0);

  vec4 data = texelFetch(uCells, cell, 0);
  int glyph = int(data.a * 255.0 + 0.5) - 1;
  if (glyph < 0) return vec3(0.0);

  ivec2 inside = ivec2(fract(gridPosition) * CELL);
  float stroke = texelFetch(uGlyphs, ivec2(glyph * ${CELL_WIDTH} + inside.x, inside.y), 0).r;
  return data.rgb * mix(BACKGROUND, 1.0, stroke);
}

void main() {
  vec2 position = vec2(gl_FragCoord.x, uViewHeight - gl_FragCoord.y) * uVirtualPerPixel;
  float step = 0.25 * uVirtualPerPixel;
  vec3 color =
    colorAt(position + vec2(-step, -step)) +
    colorAt(position + vec2(step, -step)) +
    colorAt(position + vec2(-step, step)) +
    colorAt(position + vec2(step, step));
  outColor = vec4(color * 0.25, 1.0);
}`;

const SNOW_VERTEX = `#version 300 es
in vec4 aDot; // esquina x, y en píxeles virtuales, brillo y lado
uniform vec2 uVirtualSize;
uniform float uPixelRatio;
out float vLevel;
out float vSize;
void main() {
  vec2 center = (aDot.xy + aDot.w * 0.5) / uVirtualSize;
  gl_Position = vec4(center.x * 2.0 - 1.0, 1.0 - center.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(1.0, aDot.w * uPixelRatio);
  vLevel = aDot.z;
  vSize = aDot.w;
}`;

const SNOW_FRAGMENT = `#version 300 es
precision mediump float;
in float vLevel;
in float vSize;
out vec4 outColor;
void main() {
  // Puntito: un cuadrado macizo.
  if (vSize <= ${SNOW.dotSize.toFixed(1)}) {
    outColor = vec4(vec3(vLevel), 1.0);
    return;
  }
  // Copo: seis brazos finos que se desvanecen hacia fuera, semitransparente.
  vec2 point = gl_PointCoord * 2.0 - 1.0;
  float radius = length(point);
  float arm = abs(sin(atan(point.y, point.x) * 3.0)) * radius;
  float shape = smoothstep(0.2, 0.04, arm) * smoothstep(1.0, 0.7, radius);
  shape = max(shape, smoothstep(0.32, 0.0, radius));
  outColor = vec4(vec3(vLevel), shape * ${SNOW.flakes.opacity.toFixed(2)});
}`;

/** Dibujante principal: la tarjeta gráfica pinta los caracteres. */
export class WebGLRenderer {
  /** Devuelve un dibujante, o `null` si el equipo no tiene WebGL 2. */
  static create(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
    });
    return gl ? new WebGLRenderer(canvas, gl) : null;
  }

  constructor(canvas, gl) {
    this.canvas = canvas;
    this.gl = gl;
    this.grid = null;
    this.setup();

    canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      this.setup();
      if (this.grid) this.resize(this.grid, this.pixelRatio);
    });
  }

  setup() {
    const { gl } = this;
    this.quad = createProgram(gl, QUAD_VERTEX, QUAD_FRAGMENT);
    this.snow = createProgram(gl, SNOW_VERTEX, SNOW_FRAGMENT);

    this.quadArray = gl.createVertexArray();
    gl.bindVertexArray(this.quadArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(this.quad, 'aCorner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    this.snowArray = gl.createVertexArray();
    gl.bindVertexArray(this.snowArray);
    this.snowBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.snowBuffer);
    const dot = gl.getAttribLocation(this.snow, 'aDot');
    gl.enableVertexAttribArray(dot);
    gl.vertexAttribPointer(dot, SNOW_STRIDE, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(null);

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.glyphTexture = createTexture(gl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ATLAS_WIDTH, ATLAS_HEIGHT, 0, gl.RED, gl.UNSIGNED_BYTE, createGlyphAtlas());
    this.cellTexture = createTexture(gl);
  }

  /**
   * @param {import('./cell-grid.js').CellGrid} grid
   * @param {number} pixelRatio píxeles reales por píxel virtual
   */
  resize(grid, pixelRatio) {
    const { gl } = this;
    this.grid = grid;
    this.pixelRatio = pixelRatio;
    this.canvas.width = Math.round(grid.width * pixelRatio);
    this.canvas.height = Math.round(grid.height * pixelRatio);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    gl.bindTexture(gl.TEXTURE_2D, this.cellTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, grid.columns, grid.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    gl.useProgram(this.quad);
    gl.uniform1i(gl.getUniformLocation(this.quad, 'uCells'), 0);
    gl.uniform1i(gl.getUniformLocation(this.quad, 'uGlyphs'), 1);
    gl.uniform2f(gl.getUniformLocation(this.quad, 'uGrid'), grid.columns, grid.rows);
    gl.uniform1f(gl.getUniformLocation(this.quad, 'uViewHeight'), this.canvas.height);
    gl.uniform1f(gl.getUniformLocation(this.quad, 'uVirtualPerPixel'), grid.width / this.canvas.width);

    gl.useProgram(this.snow);
    gl.uniform2f(gl.getUniformLocation(this.snow, 'uVirtualSize'), grid.width, grid.height);
    gl.uniform1f(gl.getUniformLocation(this.snow, 'uPixelRatio'), pixelRatio);
  }

  render(grid) {
    const { gl } = this;
    if (gl.isContextLost()) return;

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTexture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.cellTexture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.columns, grid.rows, gl.RGBA, gl.UNSIGNED_BYTE, grid.cells);

    gl.useProgram(this.quad);
    gl.bindVertexArray(this.quadArray);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.useProgram(this.snow);
    gl.bindVertexArray(this.snowArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.snowBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, grid.snowDots.subarray(0, grid.snowCount * SNOW_STRIDE), gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.POINTS, 0, grid.snowCount);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}

function createTexture(gl) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function createProgram(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(`No se pudo compilar el sombreador: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`No se pudo enlazar el programa: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
}
