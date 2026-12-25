// Stereographic projection from the south celestial pole onto the plane of the equator
// (docs/plan.md, "Geometry"). The north celestial pole is the origin.
//
// Coordinates are millimetres with +x to the right (west on the plate) and +y up (south on the
// plate). Angles are radians.

import { EQUATOR_RADIUS as R, OBLIQUITY } from './constants';

export interface Point {
  x: number;
  y: number;
}

export interface Circle {
  centre: Point;
  radius: number;
}

export interface VerticalLine {
  x: number;
}

export interface Equatorial {
  rightAscension: number;
  declination: number;
}

export const ORIGIN: Point = { x: 0, y: 0 };

/** Radius of the circle of declination `declination`, centred on the pole. */
export function declinationRadius(declination: number): number {
  return R * Math.tan((Math.PI / 2 - declination) / 2);
}

export function declinationCircle(declination: number): Circle {
  return { centre: ORIGIN, radius: declinationRadius(declination) };
}

/** Point at an hour angle, which runs clockwise from the top. */
export function pointAt(hourAngle: number, declination: number): Point {
  const radius = declinationRadius(declination);
  return { x: radius * Math.sin(hourAngle), y: radius * Math.cos(hourAngle) };
}

/** Point on the rete, where right ascension increases anticlockwise from the top. */
export function retePoint({ rightAscension, declination }: Equatorial): Point {
  return pointAt(-rightAscension, declination);
}

/**
 * Circle of constant altitude for an observer at `latitude`.
 * Only defined while `sin(latitude) + sin(altitude) > 0`.
 */
export function altitudeCircle(altitude: number, latitude: number): Circle {
  const denominator = Math.sin(latitude) + Math.sin(altitude);
  if (denominator <= 0) {
    throw new RangeError('This altitude circle does not project to a circle around the zenith');
  }
  return {
    centre: { x: 0, y: (R * Math.cos(latitude)) / denominator },
    radius: (R * Math.cos(altitude)) / denominator,
  };
}

/**
 * Circle of constant azimuth, measured from south and positive towards the west. It covers both
 * `azimuth` and `azimuth + 180°`. The meridian is the line `x = 0`.
 */
export function azimuthCircle(azimuth: number, latitude: number): Circle | VerticalLine {
  if (Math.abs(Math.sin(azimuth)) < 1e-12) {
    return { x: 0 };
  }
  return {
    centre: {
      x: R / (Math.cos(latitude) * Math.tan(azimuth)),
      y: -R * Math.tan(latitude),
    },
    radius: R / (Math.cos(latitude) * Math.abs(Math.sin(azimuth))),
  };
}

/** The ecliptic in the rete frame: offset from the pole towards right ascension 18h. */
export function eclipticCircle(): Circle {
  return { centre: { x: R * Math.tan(OBLIQUITY), y: 0 }, radius: R / Math.cos(OBLIQUITY) };
}

export function eclipticToEquatorial(longitude: number, obliquity = OBLIQUITY): Equatorial {
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(longitude), Math.cos(longitude));
  return {
    rightAscension: (rightAscension + 2 * Math.PI) % (2 * Math.PI),
    declination: Math.asin(Math.sin(obliquity) * Math.sin(longitude)),
  };
}

export const zenith = (latitude: number): Point => pointAt(0, latitude);

/**
 * Altitude read at a point of the plate: the altitude circle that passes through it.
 * Solving `distance(point, centre(a)) = radius(a)` for `sin a` gives a closed form.
 */
export function altitudeAt({ x, y }: Point, latitude: number): number {
  const sum = (2 * R * (y * Math.cos(latitude) + R * Math.sin(latitude))) / (x * x + y * y + R * R);
  return Math.asin(Math.max(-1, Math.min(1, sum - Math.sin(latitude))));
}
