import { GOLD, TREE } from '../../config.js';
import { foliageY, sphereDirection, treeRadius } from '../shapes.js';

/** Separación aproximada entre puntos, en unidades del mundo. */
const SPACING = 0.011;
/** Largo del hilo y separación de la punta de la rama. */
const STRING = 0.055;
const OUTWARD = 0.07;

/**
 * Cuelga un muñeco de la punta de una rama, como un adorno más: pende del
 * borde de un piso y queda recostado sobre las ramas del piso inferior,
 * mirando hacia fuera y un poco hacia arriba.
 *
 * Un muñeco es una lista de elipsoides. Cada pieza indica su centro, sus
 * radios y una función que da el color de cada punto según la dirección
 * [x, y, z] hacia la que mira: así se pintan ojos, hocico, manchas, etc.
 *
 * Coordenadas locales: X a la derecha del que mira, Y hacia arriba, Z hacia
 * el que mira; el origen es el punto más alto, de donde cuelga.
 *
 * @param {import('../point-cloud.js').PointCloudBuilder} cloud
 * @param {{ height: number, parts: object[] }} figure
 * @param {object} placement
 * @param {number} placement.angle posición alrededor del árbol, en grados
 * @param {number} placement.tier piso de cuyo borde cuelga (1 = el segundo)
 * @param {number} placement.appearAt segundo en que aparece
 * @param {number} [placement.lean] cuánto se recuesta hacia fuera, en grados
 * @param {number} [placement.scale] tamaño relativo
 */
export function addHangingFigure(cloud, figure, { angle, tier, appearAt, lean = 34, scale = 1 }) {
  const turn = (angle * Math.PI) / 180;
  const radial = [Math.cos(turn), 0, Math.sin(turn)];
  const tangent = [Math.sin(turn), 0, -Math.cos(turn)];
  const leanCos = Math.cos((lean * Math.PI) / 180);
  const leanSin = Math.sin((lean * Math.PI) / 180);

  const height = tier / TREE.tiers;
  const hookRadius = treeRadius(height) + OUTWARD;
  const hook = [radial[0] * hookRadius, foliageY(height) - STRING, radial[2] * hookRadius];

  /** Recuesta y orienta una dirección local para pasarla al mundo. */
  const turnToWorld = ([x, y, z]) => {
    const up = y * leanCos + z * leanSin;
    const out = z * leanCos - y * leanSin;
    return [x * tangent[0] + out * radial[0], up, x * tangent[2] + out * radial[2]];
  };
  const place = (local) => {
    const [x, y, z] = turnToWorld(local);
    return [hook[0] + x * scale, hook[1] + y * scale, hook[2] + z * scale];
  };
  // Aparece de arriba abajo, como si se descolgara de la rama.
  const timeAt = (localY) => appearAt + (-localY / figure.height) * 0.6;

  for (const part of figure.parts) {
    const [radiusX, radiusY, radiusZ] = part.radii;
    const area = 4 * Math.PI * ((radiusX * radiusY + radiusX * radiusZ + radiusY * radiusZ) / 3);
    const count = Math.ceil((area * scale * scale) / (SPACING * SPACING));
    for (let i = 0; i < count; i++) {
      const direction = sphereDirection(i, count);
      const local = [
        part.center[0] + direction[0] * radiusX,
        part.center[1] + direction[1] * radiusY,
        part.center[2] + direction[2] * radiusZ,
      ];
      const normal = [direction[0] / radiusX, direction[1] / radiusY, direction[2] / radiusZ];
      const length = Math.hypot(...normal);
      cloud.add(
        place(local),
        part.color(direction),
        timeAt(local[1]),
        turnToWorld(normal.map((value) => value / length)),
      );
    }
  }

  // Hilo dorado desde la rama hasta el muñeco.
  const threadPoints = 10;
  for (let i = 0; i <= threadPoints; i++) {
    cloud.add([hook[0], hook[1] + (i / threadPoints) * STRING, hook[2]], GOLD, appearAt);
  }
}
