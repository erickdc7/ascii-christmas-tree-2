import { CAPYBARA } from './capybara.js';
import { ELF } from './elf.js';
import { addHangingFigure } from './hanging-figure.js';
import { createKitten } from './kitten.js';

/** Muñecos disponibles, por el nombre que se usa en la configuración. */
const FIGURES = {
  capybara: CAPYBARA,
  elf: ELF,
  'kitten-orange': createKitten({ fur: [240, 150, 62], stripes: [204, 108, 40], bib: true }),
  'kitten-gray': createKitten({ fur: [150, 152, 164], stripes: [106, 108, 122] }),
  'kitten-white': createKitten({ fur: [246, 244, 240], eyes: [70, 150, 220] }),
  'kitten-tuxedo': createKitten({ fur: [44, 42, 50], bib: true, eyes: [120, 190, 80] }),
};

/**
 * Cuelga del árbol todos los muñecos de la lista.
 * @param {import('../point-cloud.js').PointCloudBuilder} cloud
 * @param {{ figure: string, angle: number, tier: number }[]} ornaments
 * @param {number} firstAppearAt segundo en que aparece el primero
 */
export function addOrnaments(cloud, ornaments, firstAppearAt) {
  ornaments.forEach((ornament, index) => {
    const figure = FIGURES[ornament.figure];
    if (!figure) throw new Error(`Muñeco desconocido: ${ornament.figure}`);
    addHangingFigure(cloud, figure, { ...ornament, appearAt: firstAppearAt + index * 0.3 });
  });
}
