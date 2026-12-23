/**
 * Duende navideño: gorro verde en punta con pompón, cara redonda, casaca
 * roja con cinturón y botas.
 */

const HAT = [40, 160, 80];
const TRIM = [248, 248, 248];
const SKIN = [255, 208, 172];
const EYE = [26, 22, 24];
const CHEEK = [255, 150, 150];
const COAT = [220, 44, 50];
const BELT = [40, 36, 40];
const BUCKLE = [250, 206, 70];
const LEGS = [46, 140, 76];
const BOOT = [96, 62, 40];

const solid = (color) => () => color;

function paintHead([x, y, z]) {
  const side = Math.abs(x);
  if (z > 0.2) {
    // Ojos altos y simétricos, mofletes y sonrisa.
    if (Math.abs(side - 0.36) < 0.12 && y > -0.3 && y < 0.12) return EYE;
    if (Math.abs(side - 0.62) < 0.14 && y < -0.3 && y > -0.56) return CHEEK;
    if (side < 0.3 && y < -0.56 && y > -0.76) return TRIM;
  }
  return SKIN;
}

const paintArm = ([, y]) => (y > -0.4 ? COAT : SKIN);
const paintLeg = ([, y]) => (y < -0.3 ? BOOT : LEGS);

export const ELF = {
  height: 0.47,
  parts: [
    // Pompón, gorro en punta y borde de pelo blanco.
    { center: [0, -0.025, 0], radii: [0.026, 0.026, 0.026], color: solid(TRIM) },
    { center: [0, -0.085, 0], radii: [0.05, 0.065, 0.05], color: solid(HAT) },
    { center: [0, -0.125, 0], radii: [0.092, 0.05, 0.092], color: ([, y]) => (y < -0.1 ? TRIM : HAT) },
    { center: [0, -0.21, 0], radii: [0.108, 0.1, 0.102], color: paintHead },
    // Orejas puntiagudas.
    { center: [-0.11, -0.2, 0], radii: [0.03, 0.022, 0.014], color: solid(SKIN) },
    { center: [0.11, -0.2, 0], radii: [0.03, 0.022, 0.014], color: solid(SKIN) },
    {
      // Casaca roja con cinturón negro y hebilla dorada.
      center: [0, -0.345, 0],
      radii: [0.066, 0.056, 0.054],
      color: ([x, y, z]) => {
        if (y < -0.2 && y > -0.6) return z > 0.6 && Math.abs(x) < 0.25 ? BUCKLE : BELT;
        return COAT;
      },
    },
    { center: [-0.088, -0.34, 0], radii: [0.022, 0.045, 0.022], color: paintArm },
    { center: [0.088, -0.34, 0], radii: [0.022, 0.045, 0.022], color: paintArm },
    { center: [-0.032, -0.425, 0], radii: [0.023, 0.038, 0.023], color: paintLeg },
    { center: [0.032, -0.425, 0], radii: [0.023, 0.038, 0.023], color: paintLeg },
  ],
};
