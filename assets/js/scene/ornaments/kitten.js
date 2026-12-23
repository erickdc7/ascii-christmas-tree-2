/**
 * Gatito sentado: cabeza redonda con orejas en punta, cuerpo pequeño, patas
 * delanteras y cola. Cada gato se define por su pelaje.
 */

const EYE = [24, 22, 26];
const NOSE = [255, 140, 160];
const EAR_INSIDE = [255, 176, 190];
const WHITE = [248, 248, 248];

const solid = (color) => () => color;

/**
 * @param {object} coat
 * @param {number[]} coat.fur color principal
 * @param {number[]} [coat.stripes] color de las rayas atigradas
 * @param {boolean} [coat.bib] hocico, pecho y patas blancos
 * @param {number[]} [coat.eyes] color de los ojos
 */
export function createKitten({ fur, stripes, bib = false, eyes = EYE }) {
  const paws = bib ? WHITE : fur;

  const paintHead = ([x, y, z]) => {
    const side = Math.abs(x);
    if (z > 0.2) {
      // Ojos grandes y altos, simétricos.
      if (Math.abs(side - 0.4) < 0.13 && y > -0.2 && y < 0.24) return eyes;
      if (side < 0.11 && y < -0.26 && y > -0.42 && z > 0.5) return NOSE;
      if (bib && z > 0.45 && y < -0.2 && side < 0.5) return WHITE;
    }
    // Rayas en la frente y la nuca.
    if (stripes && y > 0.4 && Math.floor(side * 7) % 2 === 1) return stripes;
    return fur;
  };

  const paintBody = ([x, y, z]) => {
    if (bib && z > 0.35 && Math.abs(x) < 0.5 && y > -0.6) return WHITE;
    if (stripes && z < 0.2 && Math.floor((y + 1) * 3.5) % 2 === 1) return stripes;
    return fur;
  };

  const ear = (side) => ({
    center: [side * 0.062, -0.04, 0],
    radii: [0.03, 0.042, 0.022],
    color: ([x, y, z]) => (z > 0.45 && y < 0.5 && Math.abs(x) < 0.6 ? EAR_INSIDE : fur),
  });

  return {
    height: 0.36,
    parts: [
      ear(-1),
      ear(1),
      { center: [0, -0.125, 0], radii: [0.098, 0.086, 0.088], color: paintHead },
      { center: [0, -0.262, -0.005], radii: [0.072, 0.086, 0.066], color: paintBody },
      // Patas delanteras juntas y cola a un lado.
      { center: [-0.034, -0.326, 0.05], radii: [0.024, 0.026, 0.032], color: solid(paws) },
      { center: [0.034, -0.326, 0.05], radii: [0.024, 0.026, 0.032], color: solid(paws) },
      {
        center: [0.088, -0.275, -0.03],
        radii: [0.021, 0.07, 0.021],
        color: ([, y]) => (stripes && Math.floor((y + 1) * 3) % 2 === 1 ? stripes : fur),
      },
    ],
  };
}
