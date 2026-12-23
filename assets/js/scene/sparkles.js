import { SPARKLES } from '../config.js';

/** Número pseudoaleatorio de 0 a 1 a partir de un entero. */
function hash(value) {
  let mixed = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  mixed = Math.imul(mixed ^ (mixed >>> 12), 0x297a2d39);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
}

/**
 * Destellos que saltan de vez en cuando sobre bolas, estrella, cintas y
 * lazos. No guardan estado: cuáles brillan y cuánto se deduce del instante,
 * así que funcionan igual al pausar, repetir o congelar la escena.
 *
 * Cada "turno" se enciende un punto brillante al azar, luce un momento y se
 * apaga; varios turnos con ritmos distintos evitan que parpadeen a la vez.
 *
 * @param {import('./point-cloud.js').PointCloud} scene
 * @param {number} time
 * @param {(point: number, intensity: number) => void} emit
 */
export function forEachSparkle(scene, time, emit) {
  const { shiny, appearAt } = scene;
  if (shiny.length === 0) return;

  for (let turn = 0; turn < SPARKLES.count; turn++) {
    const period = SPARKLES.period * (1 + 0.23 * turn);
    const progress = time / period + turn * 0.37;
    const phase = (progress % 1) / SPARKLES.share;
    if (phase >= 1) continue; // este turno está descansando

    const slot = Math.floor(progress);
    const point = shiny[Math.floor(hash(slot * 131 + turn * 977) * shiny.length)];
    if (appearAt[point] > time) continue; // el adorno aún no ha aparecido
    emit(point, Math.sin(Math.PI * phase));
  }
}
