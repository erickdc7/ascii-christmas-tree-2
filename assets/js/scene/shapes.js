import { TREE } from '../config.js';

const TAU = Math.PI * 2;
/** Ángulo áureo: girar esto entre punto y punto reparte sin dejar huecos. */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const STAR_POINTS = 5;
const STAR_INNER_RADIUS = 0.42;
const TIER_TAPER = 0.38;

/** Alto del follaje: el árbol menos el tramo de tronco que queda a la vista. */
export const FOLIAGE_HEIGHT = TREE.height - TREE.trunkClearance;

/** Altura en el mundo de un punto del follaje (0 abajo, 1 en la punta). */
export const foliageY = (height) => TREE.baseY + TREE.trunkClearance + height * FOLIAGE_HEIGHT;

/**
 * Radio del árbol a una altura relativa `height` (0 abajo, 1 arriba).
 * Cada piso se ensancha hacia abajo, como ramas que cuelgan.
 */
export function treeRadius(height) {
  const withinTier = (height * TREE.tiers) % 1;
  return TREE.radius * (1 - height) * (1 - TIER_TAPER * withinTier);
}

/** Cuánto cambia el radio al subir (siempre negativo dentro de un piso). */
function treeRadiusSlope(height) {
  const withinTier = (height * TREE.tiers) % 1;
  return TREE.radius * (-(1 - TIER_TAPER * withinTier) - (1 - height) * TIER_TAPER * TREE.tiers);
}

/** Dirección hacia la que mira la superficie del árbol en un punto. */
export function treeNormal(height, angle) {
  const upward = -treeRadiusSlope(height) / FOLIAGE_HEIGHT;
  const length = Math.hypot(1, upward);
  return [Math.cos(angle) / length, upward / length, Math.sin(angle) / length];
}

/**
 * Alturas para `count` puntos repartidos por igual sobre la superficie del
 * árbol: cada franja recibe puntos en proporción a su área, así los pisos
 * anchos de abajo quedan tan tupidos como la punta.
 */
export function treeSurfaceHeights(count) {
  const steps = 4000;
  const cumulative = new Float64Array(steps + 1);
  for (let step = 0; step < steps; step++) {
    const height = (step + 0.5) / steps;
    const run = Math.hypot(FOLIAGE_HEIGHT, treeRadiusSlope(height)) / steps;
    cumulative[step + 1] = cumulative[step] + treeRadius(height) * run;
  }

  const heights = new Float32Array(count);
  let step = 0;
  for (let i = 0; i < count; i++) {
    const target = ((i + 0.5) / count) * cumulative[steps];
    while (cumulative[step + 1] < target) step++;
    const within = (target - cumulative[step]) / (cumulative[step + 1] - cumulative[step]);
    heights[i] = (step + within) / steps;
  }
  return heights;
}

/** Dirección `index` de `count` repartidas por igual sobre una esfera. */
export function sphereDirection(index, count) {
  const y = 1 - (2 * (index + 0.5)) / count;
  const ring = Math.sqrt(1 - y * y);
  const angle = index * GOLDEN_ANGLE;
  return [ring * Math.cos(angle), y, ring * Math.sin(angle)];
}

/** Indica si el punto (x, y) cae dentro de una estrella de cinco puntas de radio 1. */
export function isInsideStar(x, y) {
  const sector = TAU / STAR_POINTS;
  const turned = Math.atan2(y, x) - Math.PI / 2 + sector / 2;
  // Distancia angular a la punta más cercana.
  const offset = Math.abs((((turned % sector) + sector) % sector) - sector / 2);
  return Math.hypot(x, y) <= 1 + (STAR_INNER_RADIUS - 1) * (offset / (sector / 2));
}

/** Gira un punto o una dirección alrededor del eje vertical. */
export function rotateY([x, y, z], angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [cos * x + sin * z, y, -sin * x + cos * z];
}
