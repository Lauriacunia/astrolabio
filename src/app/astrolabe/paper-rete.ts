// Paper cut-out rete (docs/parts-spec.md, section 4): one piece of card made of a frame and one
// pointer for each star, seen from the front, with right ascension 0 at the top. Same projection
// and star positions as the film rete.

import { pointOnCircle } from './clip';
import { CAPRICORN_RADIUS, DEGREE } from './constants';
import type { Star } from './data/types';
import { BAND_WIDTH, eclipticPoint, eclipticTicks, starPoint, zodiacSigns } from './film-rete';
import {
  boxCrossesSegment,
  boxTouchesDisc,
  CHARACTER_WIDTH,
  cutSegment,
  type Box,
} from './label-placement';
import { centreMark } from './outline';
import type {
  ArcTextPrimitive,
  GroupPrimitive,
  PathCommand,
  Primitive,
  TextPrimitive,
} from './primitives';
import { ORIGIN, eclipticCircle, type Circle, type Point } from './projection';
import {
  annulus,
  disc,
  distanceToEdge,
  polygon,
  unionOutline,
  type Edge,
  type Region,
} from './union';

export interface PaperReteInput {
  /** The catalogue: only the stars of the paper rete are used. */
  stars: readonly Star[];
  /** Text for a star, or `null` for none. By default, the name in the catalogue. */
  starLabel?: (star: Star) => string | null;
}

const RING_INNER = 81;
const HUB_RADIUS = 8;
const STRIP_WIDTH = 4;
/** Strips end here, hidden in the middle of the outer ring. */
const STRIP_END = (RING_INNER + CAPRICORN_RADIUS) / 2;
const LONG_STRIPS = [21, 68, 187, 282, 344];
const SHORT_STRIPS = [140, 222];
/** The filler closes the gap between the rings where it is narrower than this. */
const NARROWEST_GAP = 3;

const ECLIPTIC = eclipticCircle();
const INNER_EDGE = ECLIPTIC.radius - BAND_WIDTH;
/** Hidden in the middle of the ecliptic ring: where strips and the filler start. */
const MIDDLE: Circle = { centre: ECLIPTIC.centre, radius: ECLIPTIC.radius - BAND_WIDTH / 2 };

type Ring = 'outer' | 'hub' | 'eclipticInner' | 'eclipticOuter';

/** What a pointer grows from: a strip, by its direction in degrees, or an edge of a ring. */
type Parent = number | Ring;

type Place =
  /** A pointer on a strip writes its name along it, this far from the pin. */
  | { kind: 'pointer'; parent: number; nameDistance: number }
  | { kind: 'pointer'; parent: Ring }
  /** A V cut into the inner edge of the ecliptic ring, with its apex on the star. */
  | { kind: 'notch' }
  /** A printed dot: the star is on the card of the ecliptic ring. */
  | { kind: 'dot' };

const onStrip = (parent: number, nameDistance: number): Place => ({
  kind: 'pointer',
  parent,
  nameDistance,
});
const onRing = (parent: Ring): Place => ({ kind: 'pointer', parent });

/** How each star is built, by Hipparcos number. */
const PLACES: Readonly<Record<number, Place>> = {
  677: onStrip(68, 30.8), // Alpheratz
  3179: onStrip(68, 13), // Schedar
  3419: onRing('outer'), // Diphda
  5447: onRing('eclipticInner'), // Mirach
  15863: onRing('hub'), // Mirfak
  21421: onRing('eclipticOuter'), // Aldebaran
  24436: onRing('outer'), // Rigel
  24608: onStrip(187, 21.5), // Capella
  27989: onStrip(187, 48.6), // Betelgeuse
  32349: onRing('outer'), // Sirius
  37279: onStrip(222, 48.8), // Procyon
  37826: { kind: 'notch' }, // Pollux
  46390: onStrip(222, 64), // Alphard
  49669: { kind: 'dot' }, // Regulus
  54061: onStrip(282, 12.7), // Dubhe
  57632: onRing('eclipticInner'), // Denebola
  65474: onStrip(282, 67.1), // Spica
  67301: onStrip(282, 20), // Alkaid
  69673: onStrip(282, 36.8), // Arcturus
  76267: onStrip(344, 31.5), // Alphecca
  86032: onStrip(344, 45), // Rasalhague
  91262: onStrip(21, 26.2), // Vega
  97649: onStrip(21, 47.3), // Altair
  102098: onStrip(68, 21.3), // Deneb
  113963: onStrip(68, 42.1), // Markab
};

const NARROW_BASE = 4;
const WIDE_BASE = 6;
const WIDE_FROM_LENGTH = 10;
/** How far a pointer goes into its parent beyond the foot of its axis. */
const OVERLAP = 1;
/** The printed axis stops this far from the tip. */
const AXIS_GAP = 3;
/** An axis shorter than this looks like a stray mark, and is left out. */
const SHORTEST_AXIS = 1;

const NOTCH_WIDTH = 4;
/**
 * Radius of the dot for the star on the ecliptic ring. Big enough to show beside the edge line:
 * it reaches 0.32 past the edge, which is cut off with the waste.
 */
const DOT_RADIUS = 0.7;
/** Signs on this narrow card: smaller than on the film, and well inside both cut edges. */
const SIGN_PLACE = { depth: 3.7, halfSize: 1.8 };

const NAME_SIZE = 2.2;
/** Radius of the names on the outer ring and in the hub. */
const RING_NAME = 83;
const HUB_NAME = 5.4;
const BAND_NAME_SIZE = 2;
/** Names on the ecliptic ring are centred this far inside its outer edge. */
const BAND_NAME_DEPTH = 4.4;
const POLLUX_NAME_GAP = 1;
/**
 * Signs keep this far from a name where they can. It also covers how far a curved name leaves the
 * straight box it is measured by.
 */
const SIGN_PADDING = 0.3;
/** Much finer than on the film: between Regulus and Denebola there is hardly room for Virgo. */
const SIGN_STEP = 0.1;
const REGULUS_NAME_GAP = 1;
/** Longitude of the line that Regulus' name follows: the start of Virgo. */
const VIRGO = 150 * DEGREE;

const WASTE_GRID = 8;
const WASTE_CLEARANCE = 2.5;
const CROSS_HALF_SIZE = 1;

const along = (from: Point, direction: Point, distance: number): Point => ({
  x: from.x + direction.x * distance,
  y: from.y + direction.y * distance,
});

const unit = (from: Point, to: Point): Point => {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
};

const heading = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) });
const angleFrom = (centre: Point, p: Point): number => Math.atan2(p.y - centre.y, p.x - centre.x);
/** Across a direction. */
const normal = ({ x, y }: Point): Point => ({ x: -y, y: x });

/** Distance from the pin to a circle around the pin, along a direction. */
function rayToCircle(angle: number, { centre, radius }: Circle): number {
  const onRay = centre.x * Math.cos(angle) + centre.y * Math.sin(angle);
  const across = centre.y * Math.cos(angle) - centre.x * Math.sin(angle);
  return onRay + Math.sqrt(radius ** 2 - across ** 2);
}

function strip(degrees: number, start: number): Region {
  const d = heading(degrees * DEGREE);
  const side = normal(d);
  const half = STRIP_WIDTH / 2;
  return polygon([
    along(along(ORIGIN, d, start), side, -half),
    along(along(ORIGIN, d, STRIP_END), side, -half),
    along(along(ORIGIN, d, STRIP_END), side, half),
    along(along(ORIGIN, d, start), side, half),
  ]);
}

/**
 * The card between the ecliptic circle and the outer ring, around direction 0. It reaches into
 * both rings, so that no two boundaries coincide.
 */
function filler(): Region {
  // Where the gap along a ray from the pin is just wide enough.
  const gapAt = RING_INNER - NARROWEST_GAP;
  const offset = ECLIPTIC.centre.x;
  const half = Math.acos((gapAt ** 2 + offset ** 2 - ECLIPTIC.radius ** 2) / (2 * gapAt * offset));
  const outer: Circle = { centre: ORIGIN, radius: STRIP_END };
  const at = (angle: number, radius: number): Point => along(ORIGIN, heading(angle), radius);
  const inner = [-half, half].map((angle) => at(angle, rayToCircle(angle, MIDDLE)));
  const [first, last] = inner.map((p) => angleFrom(MIDDLE.centre, p));
  const sides = [-half, half].map((angle, i): Edge => ({
    kind: 'segment',
    from: inner[i],
    to: at(angle, STRIP_END),
  }));
  return {
    depth: (p) => {
      const radius = Math.hypot(p.x, p.y);
      return Math.min(
        Math.hypot(p.x - offset, p.y) - MIDDLE.radius,
        STRIP_END - radius,
        radius * Math.sin(half - Math.abs(Math.atan2(p.y, p.x))),
      );
    },
    edges: [
      { kind: 'arc', circle: MIDDLE, start: first, sweep: last - first },
      { kind: 'arc', circle: outer, start: -half, sweep: 2 * half },
      ...sides,
    ],
  };
}

/** The foot of the shortest line from a star to the edge of its parent. */
function foot(star: Point, parent: Parent): Point {
  const onCircle = ({ centre, radius }: Circle): Point => along(centre, unit(centre, star), radius);
  switch (parent) {
    case 'outer':
      return onCircle({ centre: ORIGIN, radius: RING_INNER });
    case 'hub':
      return onCircle({ centre: ORIGIN, radius: HUB_RADIUS });
    case 'eclipticInner':
      return onCircle({ centre: ECLIPTIC.centre, radius: INNER_EDGE });
    case 'eclipticOuter':
      return onCircle(ECLIPTIC);
    default: {
      const d = heading(parent * DEGREE);
      const onAxis = along(ORIGIN, d, star.x * d.x + star.y * d.y);
      return along(onAxis, unit(onAxis, star), STRIP_WIDTH / 2);
    }
  }
}

/**
 * An isosceles triangle with its apex on the star, carried into the parent by a rectangle. On the
 * small hub a rectangle would leave a step at each side of the base, so there the sides of the
 * triangle carry straight on.
 */
function pointerShape(tip: Point, parent: Parent): { region: Region; axis: Primitive[] } {
  const base = foot(tip, parent);
  const length = Math.hypot(base.x - tip.x, base.y - tip.y);
  const into = unit(tip, base);
  const half = (length >= WIDE_FROM_LENGTH ? WIDE_BASE : NARROW_BASE) / 2;
  const [left, right] = [half, -half].map((side) => along(base, normal(into), side));
  const carriedOn = (corner: Point): Point =>
    along(tip, { x: corner.x - tip.x, y: corner.y - tip.y }, (length + OVERLAP) / length);
  const region = polygon(
    parent === 'hub'
      ? [tip, carriedOn(left), carriedOn(right)]
      : [tip, left, along(left, into, OVERLAP), along(right, into, OVERLAP), right],
  );
  const axis: Primitive[] =
    length - AXIS_GAP >= SHORTEST_AXIS
      ? [{ kind: 'line', from: base, to: along(tip, into, AXIS_GAP), style: 'mark' }]
      : [];
  return { region, axis };
}

/** The V cut into the inner edge of the ecliptic ring, carried a little past that edge. */
function notch(apex: Point): { region: Region; sides: [Point, Point][] } {
  const direction = angleFrom(ECLIPTIC.centre, apex);
  const half = Math.asin(NOTCH_WIDTH / 2 / INNER_EDGE);
  const mouth = [-half, half].map((side) =>
    pointOnCircle({ centre: ECLIPTIC.centre, radius: INNER_EDGE }, direction + side),
  );
  const [first, second] = mouth.map((p) => along(apex, unit(apex, p), 1.5 * NOTCH_WIDTH));
  return {
    region: polygon([apex, first, second]),
    sides: mouth.map((p) => [apex, p]),
  };
}

/** A direction of a baseline that does not read upside down. */
function readable(angle: number): number {
  const turned = Math.atan2(Math.sin(angle), Math.cos(angle));
  return Math.abs(turned) > Math.PI / 2 ? turned - Math.sign(turned) * Math.PI : turned;
}

/** A name that follows a circle, upright in the upper half of it. */
function nameOnCircle(
  text: string,
  centre: Point,
  radius: number,
  angle: number,
  size: number,
): ArcTextPrimitive {
  const orientation = Math.sin(angle) >= 0 ? 'outward' : 'inward';
  return {
    kind: 'arc-text',
    centre,
    radius,
    angle,
    orientation,
    text,
    size,
    style: 'rete-label',
  };
}

/** The angle a name on the ecliptic ring is centred on, seen from the centre of the ring. */
function bandAngle(star: Star, text: string): number {
  const radius = ECLIPTIC.radius - BAND_NAME_DEPTH;
  const halfLength = (text.length * BAND_NAME_SIZE * CHARACTER_WIDTH) / 2;
  const own = angleFrom(ECLIPTIC.centre, starPoint(star));
  switch (PLACES[star.id].kind) {
    case 'notch':
      // Towards lower longitudes, which is clockwise: the Cancer side of Pollux.
      return own - (NOTCH_WIDTH / 2 + POLLUX_NAME_GAP + halfLength) / radius;
    case 'dot':
      return (
        angleFrom(ECLIPTIC.centre, eclipticPoint(VIRGO)) + (REGULUS_NAME_GAP + halfLength) / radius
      );
    default:
      return own;
  }
}

function starName(star: Star, text: string): TextPrimitive | ArcTextPrimitive {
  const place = PLACES[star.id];
  const direction = angleFrom(ORIGIN, starPoint(star));
  if (place.kind === 'pointer') {
    if ('nameDistance' in place) {
      const angle = place.parent * DEGREE;
      return {
        kind: 'text',
        text,
        position: along(ORIGIN, heading(angle), place.nameDistance),
        size: NAME_SIZE,
        anchor: 'middle',
        rotation: readable(angle),
        style: 'rete-label',
      };
    }
    if (place.parent === 'outer' || place.parent === 'hub') {
      const radius = place.parent === 'outer' ? RING_NAME : HUB_NAME;
      return nameOnCircle(text, ORIGIN, radius, direction, NAME_SIZE);
    }
  }
  return nameOnCircle(
    text,
    ECLIPTIC.centre,
    ECLIPTIC.radius - BAND_NAME_DEPTH,
    bandAngle(star, text),
    BAND_NAME_SIZE,
  );
}

/** The room a name on the ecliptic ring takes, padded, as a straight box. */
function bandNameBox(name: ArcTextPrimitive): Box {
  return {
    centre: pointOnCircle(name, name.angle),
    halfWidth: (name.text.length * name.size * CHARACTER_WIDTH) / 2 + SIGN_PADDING,
    halfHeight: name.size / 2 + SIGN_PADDING,
    rotation: name.angle - Math.PI / 2,
  };
}

/** Points along the strokes of a drawing, close enough to find what they run into. */
function strokePoints(commands: readonly PathCommand[]): Point[] {
  const points: Point[] = [];
  let pen: Point = ORIGIN;
  for (const command of commands) {
    if (command.type === 'close') continue;
    const from = pen;
    pen = command.to;
    if (command.type === 'move') continue;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const u = 1 - t;
      const mix = (a: number, b: number, c: number, d: number): number =>
        u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
      points.push(
        command.type === 'curve'
          ? {
              x: mix(from.x, command.control1.x, command.control2.x, command.to.x),
              y: mix(from.y, command.control1.y, command.control2.y, command.to.y),
            }
          : along(from, { x: command.to.x - from.x, y: command.to.y - from.y }, t),
      );
    }
  }
  return points;
}

/** A line of the graduation, interrupted where a name is written over it. */
function cutUnder(line: Primitive, names: readonly Box[]): Primitive[] {
  if (line.kind !== 'line') return [line];
  return names
    .reduce<[Point, Point][]>(
      (parts, box) => parts.flatMap((part) => cutSegment(box, part)),
      [[line.from, line.to]],
    )
    .map(([from, to]) => ({ ...line, from, to }));
}

/** A small × on each point of a grid that is well inside an area to cut out. */
function wasteMarks(
  parts: readonly Region[],
  cuts: readonly Region[],
  outline: readonly Edge[],
): Primitive[] {
  const steps = Math.floor(CAPRICORN_RADIUS / WASTE_GRID);
  const grid = Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * WASTE_GRID);
  const isCard = (p: Point): boolean =>
    parts.some((part) => part.depth(p) >= 0) && !cuts.some((cut) => cut.depth(p) > 0);

  return grid
    .flatMap((x) => grid.map((y) => ({ x, y })))
    .filter(
      (p) =>
        Math.hypot(p.x, p.y) < CAPRICORN_RADIUS &&
        !isCard(p) &&
        outline.every((edge) => distanceToEdge(p, edge) >= WASTE_CLEARANCE),
    )
    .flatMap(({ x, y }) =>
      [1, -1].map((slope): Primitive => ({
        kind: 'line',
        from: { x: x - CROSS_HALF_SIZE, y: y - slope * CROSS_HALF_SIZE },
        to: { x: x + CROSS_HALF_SIZE, y: y + slope * CROSS_HALF_SIZE },
        style: 'mark',
      })),
    );
}

function cutLine(edge: Edge): Primitive {
  if (edge.kind === 'segment') {
    return { kind: 'line', from: edge.from, to: edge.to, style: 'edge' };
  }
  const { centre, radius } = edge.circle;
  return edge.sweep >= 2 * Math.PI
    ? { kind: 'circle', centre, radius, style: 'edge' }
    : { kind: 'arc', centre, radius, start: edge.start, sweep: edge.sweep, style: 'edge' };
}

export function buildPaperRete({
  stars,
  starLabel = (star) => star.name,
}: PaperReteInput): GroupPrimitive {
  const paper = stars.filter((star) => star.rete.includes('paper'));
  const parts: Region[] = [
    annulus(ORIGIN, RING_INNER, CAPRICORN_RADIUS),
    annulus(ECLIPTIC.centre, INNER_EDGE, ECLIPTIC.radius),
    disc({ centre: ORIGIN, radius: HUB_RADIUS }),
    ...LONG_STRIPS.map((degrees) => strip(degrees, 0)),
    ...SHORT_STRIPS.map((degrees) => strip(degrees, rayToCircle(degrees * DEGREE, MIDDLE))),
    filler(),
  ];
  const cuts: Region[] = [];
  const axes: Primitive[] = [];
  const dots: Circle[] = [];
  const notchSides: [Point, Point][] = [];

  for (const star of paper) {
    const place = PLACES[star.id];
    if (!place) {
      throw new Error(`The paper rete has no place for the star ${star.id}`);
    }
    const tip = starPoint(star);
    if (place.kind === 'pointer') {
      const shape = pointerShape(tip, place.parent);
      parts.push(shape.region);
      axes.push(...shape.axis);
    } else if (place.kind === 'notch') {
      const shape = notch(tip);
      cuts.push(shape.region);
      notchSides.push(...shape.sides);
    } else {
      dots.push({ centre: tip, radius: DOT_RADIUS });
    }
  }

  const names = paper.flatMap((star) => {
    const text = starLabel(star);
    return text ? [starName(star, text)] : [];
  });
  // The signs keep clear of the names on their band, the dot and the notch.
  const bandNames = names.flatMap((name) =>
    name.kind === 'arc-text' && name.centre === ECLIPTIC.centre ? [bandNameBox(name)] : [],
  );
  const signs = zodiacSigns(
    (box, drawing) => {
      // How much of the drawing runs into names; the dot and the notch weigh more than any of it.
      const onNames = strokePoints(drawing).filter((p) =>
        bandNames.some((name) => boxCrossesSegment(name, [p, p])),
      ).length;
      const onCard =
        dots.filter((d) => boxTouchesDisc(box, { ...d, radius: d.radius + 0.3 })).length +
        notchSides.filter((side) => boxCrossesSegment(box, side)).length;
      return onCard * 1e6 + onNames;
    },
    SIGN_STEP,
    SIGN_PLACE,
  );

  const outline = unionOutline(parts, cuts);

  return {
    kind: 'group',
    name: 'paper-rete',
    rotation: 0,
    children: [
      ...outline.map(cutLine),
      ...centreMark(),
      ...axes,
      ...eclipticTicks().flatMap((tick) => cutUnder(tick, bandNames)),
      ...signs.elements,
      ...dots.map((dot): Primitive => ({
        kind: 'circle',
        ...dot,
        style: 'rete-star',
        filled: true,
      })),
      ...names,
      ...wasteMarks(parts, cuts, outline),
    ],
  };
}
