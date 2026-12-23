/**
 * Capibara sentado, con una naranja en la cabeza. Cabeza grande y chata,
 * orejas pequeñas y cuerpo de barril.
 */

const FUR = [176, 124, 78];
const FUR_LIGHT = [204, 158, 110];
const FUR_DARK = [104, 70, 46];
const EYE = [24, 20, 20];
const ORANGE = [255, 150, 40];
const LEAF = [70, 170, 70];

const solid = (color) => () => color;

function paintHead([x, y, z]) {
  const side = Math.abs(x);
  if (z > 0.2) {
    // Ojos pequeños y separados, en lo alto de la cara.
    if (Math.abs(side - 0.48) < 0.17 && y > -0.1 && y < 0.42) return EYE;
    // Hocico ancho y claro, con la nariz oscura en el centro.
    if (z > 0.5 && y < -0.2) return side < 0.3 && y > -0.6 ? FUR_DARK : FUR_LIGHT;
  }
  return FUR;
}

export const CAPYBARA = {
  height: 0.4,
  parts: [
    // Naranja con su hojita.
    { center: [0, -0.03, 0], radii: [0.03, 0.03, 0.03], color: ([, y]) => (y > 0.75 ? LEAF : ORANGE) },
    { center: [0, -0.13, 0.015], radii: [0.098, 0.082, 0.1], color: paintHead },
    { center: [-0.062, -0.062, -0.03], radii: [0.022, 0.024, 0.018], color: solid(FUR_DARK) },
    { center: [0.062, -0.062, -0.03], radii: [0.022, 0.024, 0.018], color: solid(FUR_DARK) },
    {
      // Cuerpo rechoncho con la barriga más clara.
      center: [0, -0.28, -0.01],
      radii: [0.102, 0.108, 0.09],
      color: ([x, y, z]) => (z > 0.45 && Math.abs(x) < 0.5 && y < 0.5 ? FUR_LIGHT : FUR),
    },
    // Patas cortas y oscuras.
    { center: [-0.052, -0.375, 0.045], radii: [0.03, 0.022, 0.036], color: solid(FUR_DARK) },
    { center: [0.052, -0.375, 0.045], radii: [0.03, 0.022, 0.036], color: solid(FUR_DARK) },
    { center: [-0.09, -0.27, 0.03], radii: [0.022, 0.04, 0.024], color: solid(FUR_DARK) },
    { center: [0.09, -0.27, 0.03], radii: [0.022, 0.04, 0.024], color: solid(FUR_DARK) },
  ],
};
