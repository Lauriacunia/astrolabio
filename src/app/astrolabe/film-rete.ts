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
import type { GroupPrimitive, Primitive } from './primitives';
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

const BAND_WIDTH = 6.4;
const SIGN_HALF_SIZE = 2.2;
const LABEL_SIZE = 2.6;
const SHORTEST_LINE = 0.6;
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
function eclipticPoint(longitude: number, inwards = 0): Point {
  const point = retePoint(eclipticToEquatorial(longitude));
  const { centre, radius } = eclipticCircle();
  const scale = (radius - inwards) / radius;
  return {
    x: centre.x + (point.x - centre.x) * scale,
    y: centre.y + (point.y - centre.y) * scale,
  };
}

function ecliptic(starDiscs: Circle[], signBoxes: Box[]): Primitive[] {
  const circle = eclipticCircle();
  const elements: Primitive[] = [
    { kind: 'circle', ...circle, style: 'rete-ecliptic' },
    {
      kind: 'circle',
      centre: circle.centre,
      radius: circle.radius - BAND_WIDTH,
      style: 'rete-ecliptic-band',
    },
  ];

  // Ticks every degree, longer every 5°; divisions across the band every 30°.
  for (let degrees = 0; degrees < 360; degrees++) {
    const length =
      degrees % 30 === 0 ? BAND_WIDTH : degrees % 10 === 0 ? 1.8 : degrees % 5 === 0 ? 1.3 : 0.7;
    elements.push({
      kind: 'line',
      from: eclipticPoint(degrees * DEGREE),
      to: eclipticPoint(degrees * DEGREE, length),
      style: degrees % 30 === 0 ? 'rete-ecliptic-band' : 'rete-ecliptic-tick',
    });
  }

  ZODIAC_SIGNS.forEach((sign, index) => {
    // The middle of the sign, or the nearest place with the fewest stars in the way.
    const candidates = Array.from({ length: 23 }, (_, i) =>
      // 15, 14, 16, 13, 17 and so on, from 4° to 26° into the sign.
      i % 2 ? 15 - (i + 1) / 2 : 15 + i / 2,
    ).map((offset): Box => {
      const centre = eclipticPoint((index * 30 + offset) * DEGREE, BAND_WIDTH * 0.62);
      return {
        centre,
        halfWidth: SIGN_HALF_SIZE,
        halfHeight: SIGN_HALF_SIZE,
        // Tops point away from the centre of the ecliptic.
        rotation: Math.atan2(centre.y - circle.centre.y, centre.x - circle.centre.x) - Math.PI / 2,
      };
    });
    const starsIn = (c: Box): number =>
      starDiscs.filter((d) => boxTouchesDisc(c, { ...d, radius: d.radius + 0.3 })).length;
    const box = candidates.reduce((best, c) => (starsIn(c) < starsIn(best) ? c : best));
    signBoxes.push(box);
    elements.push({
      kind: 'path',
      commands: placeSign(sign, box.centre, SIGN_HALF_SIZE, box.rotation),
      style: 'rete-zodiac',
    });
  });
  return elements;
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

  const signBoxes: Box[] = [];
  const eclipticElements = ecliptic(dots, signBoxes);
  let figures = constellations(
    constellationLines,
    new Map(stars.map((star) => [star.id, star])),
    signBoxes,
  );

  const equator = declinationCircle(0);
  const circle = eclipticCircle();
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
  const named = visible
    .filter((star) => star.magnitude <= LABEL_MAGNITUDE || onPaper(star))
    .sort((a, b) => onPaper(b) - onPaper(a) || a.magnitude - b.magnitude);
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
