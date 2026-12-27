// Film rete: the full star map, seen from the front. It is drawn with right ascension 0 at the
// top and increasing anticlockwise; turning the group clockwise by the local sidereal time shows
// the sky.

import { clipSegment, inside } from './clip';
import { CAPRICORN_RADIUS, DEGREE } from './constants';
import type { ConstellationLines, Star } from './data/types';
import {
  boxTouchesDisc,
  cutSegment,
  placeLabel,
  type Box,
  type Obstacles,
} from './label-placement';
import type { GroupPrimitive, PathCommand, Primitive } from './primitives';
import {
  ORIGIN,
  declinationCircle,
  eclipticCircle,
  eclipticToEquatorial,
  retePoint,
  type Circle,
  type Point,
} from './projection';
import { ZODIAC_SIGNS, placeSign } from './zodiac-signs';

export interface FilmReteInput {
  stars: readonly Star[];
  constellationLines: readonly ConstellationLines[];
  /** Text for a star, or `null` for none. By default, the name in the catalogue. */
  starLabel?: (star: Star) => string | null;
}

/** Stars at least this bright, and every star of the paper rete, get a label if there is room. */
export const LABEL_MAGNITUDE = 2.1;

/** Width of the graduated band inside the ecliptic. */
export const BAND_WIDTH = 6.4;
const SIGN_HALF_SIZE = 2.2;
const LABEL_SIZE = 2.6;
const SHORTEST_LINE = 0.6;
/** Alphecca, in a tight group: the name of Arcturus would take its only clear place. */
const NAMED_FIRST = 76267;
const EDGE: Circle = { centre: ORIGIN, radius: CAPRICORN_RADIUS };

export function starRadius(magnitude: number): number {
  return Math.max(0.3, Math.min(1.5, 1.2 - 0.23 * magnitude));
}

export function starPoint(star: Star): Point {
  return retePoint({
    rightAscension: star.rightAscension * DEGREE,
    declination: star.declination * DEGREE,
  });
}

/** Point of the ecliptic at a longitude, moved `inwards` towards the centre of its circle. */
export function eclipticPoint(longitude: number, inwards = 0): Point {
  const point = retePoint(eclipticToEquatorial(longitude));
  const { centre, radius } = eclipticCircle();
  const scale = (radius - inwards) / radius;
  return {
    x: centre.x + (point.x - centre.x) * scale,
    y: centre.y + (point.y - centre.y) * scale,
  };
}

/** A tick every degree, longer every 5°, and a division across the band every 30°. */
export function eclipticTicks(): Primitive[] {
  return Array.from({ length: 360 }, (_, degrees): Primitive => {
    const length =
      degrees % 30 === 0 ? BAND_WIDTH : degrees % 10 === 0 ? 1.8 : degrees % 5 === 0 ? 1.3 : 0.7;
    return {
      kind: 'line',
      from: eclipticPoint(degrees * DEGREE),
      to: eclipticPoint(degrees * DEGREE, length),
      style: degrees % 30 === 0 ? 'rete-ecliptic-band' : 'rete-ecliptic-tick',
    };
  });
}

/**
 * The twelve signs on the band, each in the middle of its 30° or in the nearest place where
 * `obstacles` counts the fewest things in the way of its box or of its drawing.
 */
export function zodiacSigns(
  obstacles: (box: Box, drawing: PathCommand[]) => number,
  step = 1,
  /** How far inside the ecliptic the middle of a sign is, and half the side of its box. */
  { depth, halfSize } = { depth: BAND_WIDTH * 0.62, halfSize: SIGN_HALF_SIZE },
): {
  elements: Primitive[];
  boxes: Box[];
} {
  const circle = eclipticCircle();
  const boxes: Box[] = [];
  // The middle first, then either side of it in turn, from 4° to 26° into the sign.
  const offsets = Array.from({ length: Math.round(22 / step) + 1 }, (_, i) =>
    i % 2 ? 15 - ((i + 1) / 2) * step : 15 + (i / 2) * step,
  );
  const elements = ZODIAC_SIGNS.map((sign, index): Primitive => {
    const placeAt = (offset: number) => {
      const centre = eclipticPoint((index * 30 + offset) * DEGREE, depth);
      const box: Box = {
        centre,
        halfWidth: halfSize,
        halfHeight: halfSize,
        // Tops point away from the centre of the ecliptic.
        rotation: Math.atan2(centre.y - circle.centre.y, centre.x - circle.centre.x) - Math.PI / 2,
      };
      const commands = placeSign(sign, centre, halfSize, box.rotation);
      return { box, commands, inTheWay: obstacles(box, commands) };
    };
    let best = placeAt(offsets[0]);
    // Nothing can beat a place with nothing in the way.
    for (let i = 1; i < offsets.length && best.inTheWay > 0; i++) {
      const candidate = placeAt(offsets[i]);
      if (candidate.inTheWay < best.inTheWay) best = candidate;
    }
    boxes.push(best.box);
    return { kind: 'path', commands: best.commands, style: 'rete-zodiac' };
  });
  return { elements, boxes };
}

function lineElements(segments: readonly [Point, Point][]): Primitive[] {
  return segments
    .filter(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y) >= SHORTEST_LINE)
    .map(([from, to]) => ({ kind: 'line', from, to, style: 'rete-constellation' }));
}

/** Figure lines, stopping short of the stars they join and clipped at the edge. */
function constellations(
  lines: readonly ConstellationLines[],
  stars: ReadonlyMap<number, Star>,
  signBoxes: readonly Box[],
): [Point, Point][] {
  const segments: [Point, Point][] = [];
  for (const [fromId, toId] of lines.flatMap((c) => c.segments)) {
    const from = stars.get(fromId);
    const to = stars.get(toId);
    if (!from || !to) {
      throw new Error(`Constellation line refers to an unknown star: ${fromId}-${toId}`);
    }
    const a = starPoint(from);
    const b = starPoint(to);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const startGap = starRadius(from.magnitude) + 0.4;
    const endGap = starRadius(to.magnitude) + 0.4;
    if (length <= startGap + endGap) continue;
    const along = (distance: number): Point => ({
      x: a.x + ((b.x - a.x) * distance) / length,
      y: a.y + ((b.y - a.y) * distance) / length,
    });
    const segment: [Point, Point] = [along(startGap), along(length - endGap)];
    // Lines also stop at the zodiac signs, so that the signs stay readable.
    let parts = clipSegment(...segment, [inside(EDGE)]);
    for (const box of signBoxes) {
      parts = parts.flatMap((part) => cutSegment(box, part));
    }
    segments.push(...parts);
  }
  return segments;
}

export function buildFilmRete({
  stars,
  constellationLines,
  starLabel = (star) => star.name,
}: FilmReteInput): GroupPrimitive {
  const visible = stars.filter(
    (star) => Math.hypot(starPoint(star).x, starPoint(star).y) < CAPRICORN_RADIUS,
  );
  const dots = visible.map((star) => {
    const centre = starPoint(star);
    // A star close to the edge keeps its place and gets a dot that fits.
    const room = CAPRICORN_RADIUS - Math.hypot(centre.x, centre.y);
    return { centre, radius: Math.min(starRadius(star.magnitude), room) };
  });

  const signs = zodiacSigns(
    (box) => dots.filter((d) => boxTouchesDisc(box, { ...d, radius: d.radius + 0.3 })).length,
  );
  const signBoxes = signs.boxes;
  const circle = eclipticCircle();
  const eclipticElements: Primitive[] = [
    { kind: 'circle', ...circle, style: 'rete-ecliptic' },
    {
      kind: 'circle',
      centre: circle.centre,
      radius: circle.radius - BAND_WIDTH,
      style: 'rete-ecliptic-band',
    },
    ...eclipticTicks(),
    ...signs.elements,
  ];
  let figures = constellations(
    constellationLines,
    new Map(stars.map((star) => [star.id, star])),
    signBoxes,
  );

  const equator = declinationCircle(0);
  const obstacles: Obstacles = {
    circles: [
      equator,
      circle,
      { centre: circle.centre, radius: circle.radius - 1.3 },
      { centre: circle.centre, radius: circle.radius - BAND_WIDTH },
    ],
    discs: [...dots, { centre: ORIGIN, radius: 1.4 }],
    stars: dots,
    boxes: [...signBoxes],
    segments: figures,
  };

  const labels: Primitive[] = [];
  // The key stars of the paper rete choose their place first, then the others by brightness.
  const onPaper = (star: Star): number => Number(star.rete.includes('paper'));
  const first = (star: Star): number => Number(star.id === NAMED_FIRST);
  const named = visible
    .filter((star) => star.magnitude <= LABEL_MAGNITUDE || onPaper(star))
    .sort((a, b) => first(b) - first(a) || onPaper(b) - onPaper(a) || a.magnitude - b.magnitude);
  for (const star of named) {
    const text = starLabel(star);
    if (!text) continue;
    const box = placeLabel(
      text,
      LABEL_SIZE,
      starPoint(star),
      starRadius(star.magnitude),
      obstacles,
      CAPRICORN_RADIUS - 0.5,
      // A star of the paper rete is named even where no place is clearly its own.
      onPaper(star) === 1,
    );
    if (!box) continue;
    // Padded, so that two labels do not end up touching.
    obstacles.boxes.push({
      ...box,
      halfWidth: box.halfWidth + 0.35,
      halfHeight: box.halfHeight + 0.2,
    });
    // A line that could not be avoided is interrupted under the label.
    const margin = { ...box, halfWidth: box.halfWidth + 0.2, halfHeight: box.halfHeight + 0.1 };
    figures = figures.flatMap((segment) => cutSegment(margin, segment));
    obstacles.segments = figures;
    labels.push({
      kind: 'text',
      text,
      position: box.centre,
      size: LABEL_SIZE,
      anchor: 'middle',
      rotation: box.rotation,
      style: 'rete-label',
    });
  }

  return {
    kind: 'group',
    name: 'film-rete',
    rotation: 0,
    children: [
      { kind: 'circle', ...EDGE, style: 'rete-edge' },
      { kind: 'circle', ...equator, style: 'rete-equator' },
      { kind: 'circle', centre: ORIGIN, radius: 1.2, style: 'rete-equator' },
      ...lineElements(figures),
      ...eclipticElements,
      ...dots.map((dot): Primitive => ({
        kind: 'circle',
        ...dot,
        style: 'rete-star',
        filled: true,
      })),
      ...labels,
    ],
  };
}
