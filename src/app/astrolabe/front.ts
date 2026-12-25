// Front of the mother and plate for one latitude.

import { inside, outside, type Constraint } from './clip';
import { CAPRICORN_RADIUS, DEGREE, MOTHER_RADIUS, OBLIQUITY, TWILIGHT_ALTITUDE } from './constants';
import type { GroupPrimitive, Primitive, TextPrimitive } from './primitives';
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

/** Discs kept free of plate lines, so that labels never sit on top of one. */
function labelGaps(latitude: number, labels: FrontLabels) {
  const gaps: Constraint[] = [];
  const texts: Primitive[] = [];
  const place = (
    value: string,
    position: Point,
    size: number,
    clear: number,
    rotation = 0,
  ): void => {
    gaps.push(outside({ centre: position, radius: clear }));
    texts.push(text(value, position, size, rotation));
  };

  // Altitude numbers along the north side of their circles.
  for (let degrees = 10; degrees <= 80; degrees += 10) {
    const { centre, radius } = altitudeCircle(degrees * DEGREE, latitude);
    const tilt = Math.asin(ALTITUDE_COLUMN / radius);
    const position = { x: ALTITUDE_COLUMN, y: centre.y - radius * Math.cos(tilt) };
    place(String(degrees), position, 2.1, 1.55, tilt);
  }

  const horizon = altitudeCircle(0, latitude);
  place(labels.south, { x: 0, y: 80 }, 4, 2.9);
  place(labels.north, { x: 0, y: horizon.centre.y - horizon.radius - 3.3 }, 4, 2.9);

  // East and west: just below the horizon, near where it leaves the plate.
  const reach = 79;
  const y = (reach ** 2 - horizon.radius ** 2 + horizon.centre.y ** 2) / (2 * horizon.centre.y);
  const x = Math.sqrt(reach ** 2 - y ** 2);
  for (const [value, side] of [
    [labels.east, -1],
    [labels.west, 1],
  ] as const) {
    const scale = (horizon.radius + 3.6) / horizon.radius;
    place(
      value,
      { x: side * x * scale, y: horizon.centre.y + (y - horizon.centre.y) * scale },
      4,
      2.9,
    );
  }
  return { gaps, texts };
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
  const { gaps, texts } = labelGaps(latitude, labels);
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

  // Below this latitude the twilight line is not a circle around the zenith; none in Portugal.
  if (Math.sin(latitude) + Math.sin(TWILIGHT_ALTITUDE) > 0) {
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
  );

  return { kind: 'group', name: 'front', rotation: 0, children: elements };
}
