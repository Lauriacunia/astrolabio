// The two retes are the same for all of Portugal, so they are calculated beforehand and stored in
// data/retes.json (docs/plan.md, "Generation time"). scripts/generate-retes.mjs writes that file
// with the functions below, and retes.spec.ts fails when it is out of date. No text that depends
// on the municipality may go in: titles are added when the page is built.

import { STAR_NAMES } from './data/names';
import type { Star, StarCatalogue } from './data/types';
import { buildFilmRete } from './film-rete';
import { buildPaperRete } from './paper-rete';
import type { GroupPrimitive } from './primitives';

export interface Retes {
  film: GroupPrimitive;
  paper: GroupPrimitive;
}

export function buildRetes({ stars, constellationLines }: StarCatalogue): Retes {
  const starLabel = (star: Star): string => STAR_NAMES[star.id]?.text ?? star.name ?? '';
  return {
    film: buildFilmRete({ stars, constellationLines, starLabel }),
    paper: buildPaperRete({ stars, starLabel }),
  };
}

/**
 * Decimals kept, by property, so that nothing moves by more than 0.0001 mm. Everything else,
 * such as the coordinates of a point, keeps 4. A point of a circle adds the errors of its centre
 * and its radius, and an angle in radians is multiplied by a radius of up to 95 mm.
 */
const DECIMALS: Readonly<Record<string, number>> = {
  centre: 5,
  radius: 5,
  start: 7,
  sweep: 7,
  angle: 7,
  rotation: 7,
};

function rounded(value: unknown, decimals: number): unknown {
  if (typeof value === 'number') return Math.round(value * 10 ** decimals) / 10 ** decimals;
  if (Array.isArray(value)) return value.map((item) => rounded(item, decimals));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, rounded(item, DECIMALS[key] ?? decimals)]),
  );
}

/** The contents of data/retes.json: compact JSON of the rounded drawings. */
export function serializeRetes(retes: Retes): string {
  return JSON.stringify(rounded(retes, 4));
}
