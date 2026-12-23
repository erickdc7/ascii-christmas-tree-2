import { BAUBLE_COLORS, BAUBLES_PER_TIER, GIFTS, GOLD, ORNAMENTS, RED, TREE } from '../config.js';
import { addOrnaments } from './ornaments/index.js';
import { PointCloudBuilder } from './point-cloud.js';
import {
  foliageY,
  GOLDEN_ANGLE,
  isInsideStar,
  rotateY,
  sphereDirection,
  treeNormal,
  treeRadius,
  treeSurfaceHeights,
} from './shapes.js';

const TAU = Math.PI * 2;
const UP = [0, 1, 0];
const DOWN = [0, -1, 0];
/** Separación entre puntos de una superficie: algo menos que una celda. */
const SPACING = 0.018;

const toRadians = (degrees) => (degrees * Math.PI) / 180;
/** Separación entre dos ángulos, de 0 a π. */
const angleGap = (a, b) => Math.abs(((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
const tint = (color, factor) => [color[0] * factor, color[1] * factor, color[2] * factor];

/**
 * Construye la nube de puntos completa. Cada pieza aparece en su momento:
 * primero el suelo, luego el árbol de abajo arriba, la guirnalda, la
 * estrella, las bolas y por último los regalos.
 *
 * Los puntos de cada superficie se reparten de forma uniforme (no al azar)
 * para que no queden celdas vacías por las que se vea el fondo.
 */
export function buildScene(random) {
  const cloud = new PointCloudBuilder();
  addGround(cloud, random);
  addTrunk(cloud);
  addFoliage(cloud, random);
  addGarland(cloud, random);
  addBaubles(cloud, random);
  addStar(cloud);
  addGifts(cloud, random);
  addOrnaments(cloud, ORNAMENTS, 7.3);
  return cloud.build();
}

/** Disco de nieve que se extiende desde el centro. */
function addGround(cloud, random) {
  const count = 24000;
  for (let i = 0; i < count; i++) {
    const radius = 1.8 * Math.sqrt((i + 0.5) / count);
    const angle = i * GOLDEN_ANGLE;
    const shade = 190 + random() * 60;
    cloud.add(
      [radius * Math.cos(angle), TREE.baseY - 0.02, radius * Math.sin(angle)],
      [shade * 0.85, shade * 0.93, shade],
      radius * 0.35,
      UP,
    );
  }
}

function addTrunk(cloud) {
  const around = 46;
  const levels = Math.ceil(TREE.trunkHeight / SPACING);
  for (let level = 0; level < levels; level++) {
    for (let i = 0; i < around; i++) {
      const angle = ((i + (level % 2) / 2) / around) * TAU;
      const normal = [Math.cos(angle), 0, Math.sin(angle)];
      cloud.add(
        [TREE.trunkRadius * normal[0], TREE.baseY + (level / levels) * TREE.trunkHeight, TREE.trunkRadius * normal[2]],
        // Vetas: tiras verticales algo más claras y más oscuras.
        tint([110, 70, 40], 0.85 + 0.3 * ((i * 7) % 5) / 4),
        0.2 + (level / levels) * 0.5,
        normal,
      );
    }
  }
}

/** Follaje: cubre toda la superficie por igual y crece de abajo arriba. */
function addFoliage(cloud, random) {
  // Cara inferior de la copa, para que no se vea hueca desde abajo.
  const undersideCount = 5000;
  const outerRadius = treeRadius(0);
  for (let i = 0; i < undersideCount; i++) {
    const radius = Math.sqrt(
      TREE.trunkRadius ** 2 + ((i + 0.5) / undersideCount) * (outerRadius ** 2 - TREE.trunkRadius ** 2),
    );
    const angle = i * GOLDEN_ANGLE;
    const light = random();
    cloud.add(
      [radius * Math.cos(angle), foliageY(0), radius * Math.sin(angle)],
      [10 + 20 * light, 60 + 50 * light, 18 + 22 * light],
      0.4 + random() * 0.25,
      DOWN,
    );
  }

  const heights = treeSurfaceHeights(26000);
  heights.forEach((height, i) => {
    const angle = i * GOLDEN_ANGLE;
    // Un pequeño retranqueo irregular da textura de ramas.
    const radius = treeRadius(height) * (1 - random() ** 3 * 0.06);
    const light = random();
    cloud.add(
      [radius * Math.cos(angle), foliageY(height), radius * Math.sin(angle)],
      [15 + 35 * light, 105 + 125 * light, 25 + 40 * light],
      0.4 + height * 2.8 + random() * 0.25,
      treeNormal(height, angle),
    );
  });
}

/** Guirnalda roja que sube en espiral. */
function addGarland(cloud, random) {
  for (let i = 0; i < 3500; i++) {
    const height = random.range(0.07, 0.9);
    const angle = height * 5.5 * TAU;
    const radius = treeRadius(height) * 1.04;
    cloud.add(
      [radius * Math.cos(angle), foliageY(height) + random.range(-0.02, 0.02), radius * Math.sin(angle)],
      tint(RED, random.range(0.8, 1.1)),
      3.4 + (height - 0.07) * 2.2,
    );
  }
}

/**
 * Bolas colgadas de las puntas de las ramas: cada una pende justo debajo del
 * borde de un piso, en el hueco que deja el piso inferior, así no se mete
 * dentro del follaje.
 */
function addBaubles(cloud, random) {
  let index = 0;
  BAUBLES_PER_TIER.forEach((count, tierBelow) => {
    // El piso más bajo se salta: debajo están los regalos.
    const height = (tierBelow + 1) / TREE.tiers;
    const edgeRadius = treeRadius(height);
    const edgeY = foliageY(height);
    // Las bolas se hacen más pequeñas hacia la punta, donde hay menos sitio.
    const size = 0.06 + 0.04 * (1 - height);
    const turn = random.range(0, TAU);

    for (let i = 0; i < count; i++) {
      const angle = turn + ((i + random.range(-0.25, 0.25)) / count) * TAU;
      // Se deja libre el sitio donde cuelga cada muñeco.
      const taken = ORNAMENTS.some(
        (figure) => figure.tier === tierBelow + 1 && angleGap(angle, toRadians(figure.angle)) < 0.42,
      );
      if (taken) {
        index++;
        continue;
      }
      const distance = edgeRadius + size * 0.15;
      const center = [
        distance * Math.cos(angle),
        edgeY - size - 0.015,
        distance * Math.sin(angle),
      ];
      const appearAt = 4.6 + index * 0.12;
      addSphere(cloud, center, size, 300, BAUBLE_COLORS[index % BAUBLE_COLORS.length], appearAt);
      // Casquillo dorado por donde cuelga.
      addSphere(cloud, [center[0], center[1] + size, center[2]], 0.02, 12, GOLD, appearAt);
      index++;
    }
  });
}

function addSphere(cloud, center, radius, count, color, appearAt) {
  for (let i = 0; i < count; i++) {
    const normal = sphereDirection(i, count);
    cloud.add(
      [center[0] + normal[0] * radius, center[1] + normal[1] * radius, center[2] + normal[2] * radius],
      color,
      appearAt,
      normal,
      true,
    );
  }
}

/**
 * Estrella con volumen: dos estrellas cruzadas en ángulo recto, de modo que
 * se reconoce desde cualquier lado mientras la escena gira.
 */
function addStar(cloud) {
  const size = 0.19;
  const centerY = TREE.baseY + TREE.height + 0.13;
  const step = 0.07;
  const color = [255, 215, 80];
  for (let x = -1; x <= 1; x += step) {
    for (let y = -1; y <= 1; y += step) {
      if (!isInsideStar(x, y)) continue;
      for (const thickness of [-0.03, 0.03]) {
        cloud.add([x * size, centerY + y * size, thickness], color, 4.2, undefined, true);
        cloud.add([thickness, centerY + y * size, x * size], color, 4.2, undefined, true);
      }
    }
  }
}

/** Regalos: caja, cintas cruzadas y un lazo de dos bolitas. */
function addGifts(cloud, random) {
  for (const gift of GIFTS) {
    const angle = toRadians(gift.angle);
    const yaw = toRadians(gift.yaw);
    const { size } = gift;
    const base = [
      gift.distance * Math.cos(angle),
      TREE.baseY + size[1] / 2,
      gift.distance * Math.sin(angle),
    ];
    const place = (point) => {
      const [x, y, z] = rotateY(point, yaw);
      return [x + base[0], y + base[1], z + base[2]];
    };
    const ribbonHalfWidth = 0.06 * (size[0] + size[2]);

    // Cinco caras (la de abajo no se ve), cada una cubierta con una rejilla.
    for (const [axis, sign] of [[0, -1], [0, 1], [1, 1], [2, -1], [2, 1]]) {
      const [axisU, axisV] = [0, 1, 2].filter((other) => other !== axis);
      const columns = Math.ceil(size[axisU] / SPACING);
      const rows = Math.ceil(size[axisV] / SPACING);
      const normal = [0, 0, 0];
      normal[axis] = sign;
      const turnedNormal = rotateY(normal, yaw);

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const point = [0, 0, 0];
          point[axis] = (sign * size[axis]) / 2;
          point[axisU] = ((column + 0.5 + random.range(-0.25, 0.25)) / columns - 0.5) * size[axisU];
          point[axisV] = ((row + 0.5 + random.range(-0.25, 0.25)) / rows - 0.5) * size[axisV];

          const onRibbon =
            (Math.abs(point[0]) < ribbonHalfWidth && axis !== 0) ||
            (Math.abs(point[2]) < ribbonHalfWidth && axis !== 2);
          // La caja se rellena de abajo arriba y la cinta llega un poco después.
          const appearAt =
            5.4 + gift.delay + (point[1] / size[1] + 0.5) * 0.4 + (onRibbon ? 0.35 : 0);
          cloud.add(
            place(point),
            tint(onRibbon ? gift.ribbon : gift.color, random.range(0.85, 1.1)),
            appearAt,
            turnedNormal,
            onRibbon,
          );
        }
      }
    }

    for (const side of [-1, 1]) {
      const center = place([side * 0.07, size[1] / 2 + 0.03, 0]);
      addSphere(cloud, center, 0.055, 60, gift.ribbon, 6.6 + gift.delay);
    }
  }
}
