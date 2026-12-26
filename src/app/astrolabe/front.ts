// Front of the mother and plate for one latitude.

import { inside, intersectCircles, outside, pointOnCircle } from './clip';
import {
  CAPRICORN_RADIUS,
  DEGREE,
  EQUATOR_RADIUS,
  MOTHER_RADIUS,
  OBLIQUITY,
  TWILIGHT_ALTITUDE,
} from './constants';
import { CHARACTER_WIDTH } from './label-placement';
import type { ArcTextPrimitive, GroupPrimitive, Primitive, TextPrimitive } from './primitives';
import {
  ORIGIN,
  altitudeCircle,
  azimuthCircle,
  declinationCircle,
  declinationRadius,
  zenith,
  type Circle,
  type Point,
} from './projection';
import { clippedCircle, clippedLine } from './shapes';

export interface FrontLabels {
  /** Municipality name. */
  place: string;
  /** Latitude, already formatted for the language. */
  latitude: string;
  north: string;
  south: string;
  east: string;
  west: string;
  /** Names written beside their curves, below the horizon, where they fit. */
  twilight?: string;
  equator?: string;
  tropicOfCancer?: string;
  tropicOfCapricorn?: string;
}

export interface FrontInput {
  /** Radians, north positive. Meant for the latitudes of Portugal, about 32° to 43°. */
  latitude: number;
  labels: FrontLabels;
}

const PLATE: Circle = { centre: ORIGIN, radius: CAPRICORN_RADIUS };

/** Altitude numbers sit in a column this far right of the meridian, clear of the pole. */
const ALTITUDE_COLUMN = 3.2;

/** Azimuth lines stop at this altitude; closer to the zenith they merge into a blot. */
const AZIMUTH_END = 80 * DEGREE;

/** Radius of the disc kept free around an altitude number. */
const ALTITUDE_CLEAR = 1.55;

/** East and west sit this far outwards from, and below, their points on the horizon. */
const CARDINAL_OFFSET = 3.2;
const CARDINAL_TICK = 2;

/** `offset` is the distance below the horizon. */
const AZIMUTH_TEXT = { size: 2.1, clear: 1.55, offset: 2.2 };
const CURVE_NAME_SIZE = 2;

const PLACE_TEXT = { radius: 74, size: 4.6 };
const LATITUDE_TEXT = { radius: 66.5, size: 3.4 };

const polar = (radius: number, clockwiseFromTop: number): Point => ({
  x: radius * Math.sin(clockwiseFromTop),
  y: radius * Math.cos(clockwiseFromTop),
});

function text(value: string, position: Point, size: number, rotation = 0): TextPrimitive {
  return { kind: 'text', text: value, position, size, rotation, anchor: 'middle', style: 'label' };
}

/** Outer ring: 24 hours, noon at the top, running clockwise. */
function hourScale(): Primitive[] {
  const elements: Primitive[] = [
    { kind: 'circle', centre: ORIGIN, radius: MOTHER_RADIUS, style: 'edge' },
    { kind: 'circle', centre: ORIGIN, radius: 88.4, style: 'dial' },
  ];
  // One tick every 5 minutes of time.
  for (let index = 0; index < 288; index++) {
    const angle = index * 1.25 * DEGREE;
    const length = index % 12 === 0 ? 3.4 : index % 6 === 0 ? 2.6 : index % 3 === 0 ? 1.9 : 1.1;
    elements.push({
      kind: 'line',
      from: polar(CAPRICORN_RADIUS, angle),
      to: polar(CAPRICORN_RADIUS + length, angle),
      style: index % 12 === 0 ? 'dial' : 'dial-tick',
    });
  }
  for (let hour = 0; hour < 24; hour++) {
    const angle = (hour - 12) * 15 * DEGREE;
    // Numerals in the lower half are turned so that none reads upside down.
    const upsideDown = Math.cos(angle) < -1e-9;
    elements.push(
      text(String(hour), polar(91.7, angle), 3.4, upsideDown ? Math.PI - angle : -angle),
    );
  }
  return elements;
}

/** Whether a disc is on the plate and clear of other labels, of some curves and of the axes. */
function isFree(disc: Circle, taken: readonly Circle[], curves: readonly Circle[]): boolean {
  const { centre, radius } = disc;
  const distanceTo = (p: Point): number => Math.hypot(centre.x - p.x, centre.y - p.y);
  return (
    Math.hypot(centre.x, centre.y) + radius <= CAPRICORN_RADIUS &&
    Math.abs(centre.x) >= radius &&
    Math.abs(centre.y) >= radius &&
    taken.every((other) => distanceTo(other.centre) >= radius + other.radius) &&
    curves.every((curve) => Math.abs(distanceTo(curve.centre) - curve.radius) >= radius)
  );
}

/** Discs kept free of plate lines, so that labels never sit on top of one. */
function labelGaps(latitude: number, labels: FrontLabels) {
  const discs: Circle[] = [];
  const texts: Primitive[] = [];
  const ticks: Primitive[] = [];
  const place = (
    value: string,
    position: Point,
    size: number,
    clear: number,
    rotation = 0,
  ): void => {
    discs.push({ centre: position, radius: clear });
    texts.push(text(value, position, size, rotation));
  };

  // Altitude numbers beside the meridian, north of the zenith (`side` -1) or south of it (+1).
  const altitudeNumber = (degrees: number, side: 1 | -1) => {
    const { centre, radius } = altitudeCircle(degrees * DEGREE, latitude);
    const tilt = Math.asin(ALTITUDE_COLUMN / radius);
    return {
      position: { x: ALTITUDE_COLUMN, y: centre.y + side * radius * Math.cos(tilt) },
      rotation: -side * tilt,
    };
  };
  const altitudes = [10, 20, 30, 40, 50, 60, 70, 80];
  for (const degrees of altitudes) {
    const { position, rotation } = altitudeNumber(degrees, -1);
    place(String(degrees), position, 2.1, ALTITUDE_CLEAR, rotation);
  }

  const horizon = altitudeCircle(0, latitude);
  place(labels.south, { x: 0, y: 80 }, 4, 2.9);
  place(labels.north, { x: 0, y: horizon.centre.y - horizon.radius - 3.3 }, 4, 2.9);

  // East and west are where the horizon meets the equator, at every latitude. The letter goes
  // just below the horizon, and a tick marks the exact point.
  for (const [value, side] of [
    [labels.east, -1],
    [labels.west, 1],
  ] as const) {
    const point = { x: side * EQUATOR_RADIUS, y: 0 };
    const out = {
      x: (point.x - horizon.centre.x) / horizon.radius,
      y: (point.y - horizon.centre.y) / horizon.radius,
    };
    ticks.push({
      kind: 'line',
      from: point,
      to: { x: point.x + out.x * CARDINAL_TICK, y: point.y + out.y * CARDINAL_TICK },
      style: 'cardinal-tick',
    });
    place(value, { x: side * (EQUATOR_RADIUS + CARDINAL_OFFSET), y: -CARDINAL_OFFSET }, 4, 2.6);
  }

  // The same altitude numbers towards the south, where the Sun is read, as far as there is room.
  const zenithDisc: Circle = { centre: zenith(latitude), radius: 0.8 };
  for (const degrees of altitudes) {
    const { position, rotation } = altitudeNumber(degrees, 1);
    if (isFree({ centre: position, radius: ALTITUDE_CLEAR }, [...discs, zenithDisc], [])) {
      place(String(degrees), position, 2.1, ALTITUDE_CLEAR, rotation);
    }
  }

  azimuthNumbers(latitude, discs, place);

  return { gaps: discs.map(outside), texts: [...ticks, ...texts], taken: discs };
}

/** The circles that no label below the horizon may cross. */
function declinationAndTwilight(latitude: number): Circle[] {
  const circles = [-OBLIQUITY, 0, OBLIQUITY].map((declination) => declinationCircle(declination));
  return hasTwilight(latitude)
    ? [...circles, altitudeCircle(TWILIGHT_ALTITUDE, latitude)]
    : circles;
}

/** Below this latitude the twilight line is not a circle around the zenith; none in Portugal. */
const hasTwilight = (latitude: number): boolean =>
  Math.sin(latitude) + Math.sin(TWILIGHT_ALTITUDE) > 0;

/**
 * Compass azimuths (north 0°, east 90°) every 30° just below the horizon, without the four
 * cardinal points. The geometry measures azimuth from south, positive towards the west.
 */
function azimuthNumbers(
  latitude: number,
  taken: readonly Circle[],
  place: (value: string, position: Point, size: number, clear: number, rotation: number) => void,
): void {
  const horizon = altitudeCircle(0, latitude);
  for (const compass of [30, 60, 120, 150, 210, 240, 300, 330]) {
    const fromSouth = (compass - 180) * DEGREE;
    const circle = azimuthCircle(fromSouth, latitude);
    if (!('radius' in circle)) continue;
    // The azimuth circle meets the horizon twice: take the point on the right side.
    const point = intersectCircles(circle, horizon).find(
      (p) => Math.sign(p.x) === Math.sign(Math.sin(fromSouth)),
    );
    if (!point) continue;
    const out = Math.atan2(point.y - horizon.centre.y, point.x - horizon.centre.x);
    const position = {
      x: point.x + AZIMUTH_TEXT.offset * Math.cos(out),
      y: point.y + AZIMUTH_TEXT.offset * Math.sin(out),
    };
    // Tropics and the equator are interrupted under a number, as under altitude numbers.
    if (isFree({ centre: position, radius: AZIMUTH_TEXT.clear }, taken, [])) {
      // Letter tops towards the sky.
      place(String(compass), position, AZIMUTH_TEXT.size, AZIMUTH_TEXT.clear, out + Math.PI / 2);
    }
  }
}

/** Discs that cover a text of `value` written along a circle, centred on `angle`. */
function arcDiscs(
  { centre, radius }: Circle,
  angle: number,
  value: string,
  size: number,
): Circle[] {
  const span = (value.length * size * CHARACTER_WIDTH) / radius;
  const count = Math.ceil((span * radius) / (size / 2)) + 1;
  return Array.from({ length: count }, (_, i) => {
    const at = angle - span / 2 + (span * i) / (count - 1);
    return { centre: pointOnCircle({ centre, radius }, at), radius: size * 0.55 };
  });
}

/**
 * Names of the twilight line, the equator and the tropics, each beside its curve below the
 * horizon, where there are no sky lines to cross. A name that does not fit is left out.
 */
function curveNames(latitude: number, labels: FrontLabels, labelled: readonly Circle[]) {
  const horizon = altitudeCircle(0, latitude);
  const curves = declinationAndTwilight(latitude);
  const taken = [
    ...labelled,
    ...arcDiscs(
      { centre: ORIGIN, radius: PLACE_TEXT.radius },
      -Math.PI / 2,
      labels.place,
      PLACE_TEXT.size,
    ),
    ...arcDiscs(
      { centre: ORIGIN, radius: LATITUDE_TEXT.radius },
      -Math.PI / 2,
      labels.latitude,
      LATITUDE_TEXT.size,
    ),
  ];
  const belowHorizon = ({ centre, radius }: Circle): boolean =>
    Math.hypot(centre.x - horizon.centre.x, centre.y - horizon.centre.y) >= horizon.radius + radius;

  // The tropic of Cancer has the least room, so it chooses first.
  const names: [string | undefined, Circle | null][] = [
    [labels.tropicOfCancer, declinationCircle(OBLIQUITY)],
    [labels.twilight, hasTwilight(latitude) ? altitudeCircle(TWILIGHT_ALTITUDE, latitude) : null],
    [labels.equator, declinationCircle(0)],
    [labels.tropicOfCapricorn, declinationCircle(-OBLIQUITY)],
  ];

  const size = CURVE_NAME_SIZE;
  return names.flatMap(([value, curve]): ArcTextPrimitive[] => {
    if (!value || !curve) return [];
    // Outside the curve first, then inside.
    for (const side of [1, -1]) {
      const radius = curve.radius + side * (size / 2 + 0.6);
      const halfSpan = (value.length * size * CHARACTER_WIDTH) / 2 / radius;
      // From beside the meridian outwards, right and left in turn.
      for (let step = 0; step < 60; step++) {
        for (const turn of [1, -1]) {
          const angle = -Math.PI / 2 + turn * (halfSpan + 1.5 / radius + step * DEGREE);
          const discs = arcDiscs({ centre: curve.centre, radius }, angle, value, size);
          if (discs.every((d) => belowHorizon(d) && isFree(d, taken, curves))) {
            taken.push(...discs);
            return [
              {
                kind: 'arc-text',
                centre: curve.centre,
                radius,
                angle,
                orientation: 'inward',
                text: value,
                size,
                style: 'label',
              },
            ];
          }
        }
      }
    }
    return [];
  });
}

/** Municipality and latitude, curved along the bottom of the plate, below the horizon. */
function placeNames(labels: FrontLabels): Primitive[] {
  return [
    { ...PLACE_TEXT, value: labels.place },
    { ...LATITUDE_TEXT, value: labels.latitude },
  ].map(({ radius, size, value }) => ({
    kind: 'arc-text',
    centre: ORIGIN,
    radius,
    size,
    text: value,
    angle: -Math.PI / 2,
    orientation: 'inward',
    style: 'label',
  }));
}

export function buildFront({ latitude, labels }: FrontInput): GroupPrimitive {
  const { gaps, texts, taken } = labelGaps(latitude, labels);
  const plate = [inside(PLATE), ...gaps];
  const horizon = altitudeCircle(0, latitude);
  const elements: Primitive[] = [...hourScale()];

  for (const [declination, style] of [
    [-OBLIQUITY, 'edge'],
    [0, 'tropic'],
    [OBLIQUITY, 'tropic'],
  ] as const) {
    // The Capricorn circle is the edge of the plate itself, so only label gaps cut it.
    elements.push(...clippedCircle(declinationCircle(declination), style, gaps));
  }

  for (let degrees = 5; degrees < 90; degrees += 5) {
    elements.push(
      ...clippedCircle(
        altitudeCircle(degrees * DEGREE, latitude),
        degrees % 10 === 0 ? 'altitude-major' : 'altitude',
        plate,
      ),
    );
  }
  elements.push(...clippedCircle(horizon, 'horizon', plate));

  if (hasTwilight(latitude)) {
    elements.push(...clippedCircle(altitudeCircle(TWILIGHT_ALTITUDE, latitude), 'twilight', plate));
  }

  // Azimuths every 15°, above the horizon only. The meridian (0°) is drawn as an axis.
  for (let degrees = 15; degrees < 180; degrees += 15) {
    const circle = azimuthCircle(degrees * DEGREE, latitude);
    if ('radius' in circle) {
      const limits = [...plate, inside(horizon), outside(altitudeCircle(AZIMUTH_END, latitude))];
      elements.push(...clippedCircle(circle, 'azimuth', limits));
    }
  }

  // The meridian also stays clear of the curved names.
  const nameGap = [PLACE_TEXT, LATITUDE_TEXT].map(({ radius, size }) =>
    outside({ centre: { x: 0, y: -radius }, radius: size * 0.75 }),
  );
  const centreGap = outside({ centre: ORIGIN, radius: 1.2 });
  const axisLimits = [...plate, ...nameGap, centreGap];
  const r = declinationRadius(-OBLIQUITY);
  elements.push(
    ...clippedLine({ x: 0, y: -r }, { x: 0, y: r }, 'axis', axisLimits),
    ...clippedLine({ x: -r, y: 0 }, { x: r, y: 0 }, 'axis', axisLimits),
  );

  // Centre mark for the split pin, and the zenith.
  elements.push(
    { kind: 'circle', centre: ORIGIN, radius: 1.2, style: 'mark' },
    { kind: 'line', from: { x: -0.7, y: 0 }, to: { x: 0.7, y: 0 }, style: 'mark' },
    { kind: 'line', from: { x: 0, y: -0.7 }, to: { x: 0, y: 0.7 }, style: 'mark' },
    { kind: 'circle', centre: zenith(latitude), radius: 0.6, style: 'mark', filled: true },
    ...texts,
    ...placeNames(labels),
    ...curveNames(latitude, labels, taken),
  );

  return { kind: 'group', name: 'front', rotation: 0, children: elements };
}
