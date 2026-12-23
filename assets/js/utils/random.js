/**
 * Generador pseudoaleatorio con semilla (mulberry32): la escena sale idéntica
 * en cada visita.
 */
export function createRandom(seed) {
  let state = seed >>> 0;

  /** Número uniforme en [0, 1). */
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  /** Número uniforme en [min, max). */
  random.range = (min, max) => min + random() * (max - min);

  /** Número con distribución normal estándar (Box-Muller). */
  random.normal = () => {
    const radius = Math.sqrt(-2 * Math.log(1 - random()));
    return radius * Math.cos(2 * Math.PI * random());
  };

  return random;
}
