// Helpers for the specs of this folder. Spherical astronomy written out directly, so that the
// drawing is compared with something that does not use the projection functions.

import type { Point } from './projection';

/** Equatorial coordinates of a point of the sky, from altitude and azimuth (south through west). */
export function horizontalToHourAngle(altitude: number, azimuth: number, latitude: number) {
  return {
    declination: Math.asin(
      Math.sin(latitude) * Math.sin(altitude) -
        Math.cos(latitude) * Math.cos(altitude) * Math.cos(azimuth),
    ),
    hourAngle: Math.atan2(
      Math.sin(azimuth) * Math.cos(altitude),
      Math.cos(azimuth) * Math.cos(altitude) * Math.sin(latitude) +
        Math.sin(altitude) * Math.cos(latitude),
    ),
  };
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

export function rotate({ x, y }: Point, angle: number): Point {
  return {
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
  };
}

/** J2000.0 positions of bright stars, typed here independently of data/stars.json. */
export const BRIGHT_STARS_J2000 = [
  { name: 'Sirius', hours: 6 + 45 / 60 + 8.92 / 3600, degrees: -(16 + 42 / 60 + 58 / 3600) },
  { name: 'Capella', hours: 5 + 16 / 60 + 41.36 / 3600, degrees: 45 + 59 / 60 + 52.8 / 3600 },
  { name: 'Rigel', hours: 5 + 14 / 60 + 32.27 / 3600, degrees: -(8 + 12 / 60 + 5.9 / 3600) },
  { name: 'Procyon', hours: 7 + 39 / 60 + 18.12 / 3600, degrees: 5 + 13 / 60 + 30 / 3600 },
  { name: 'Betelgeuse', hours: 5 + 55 / 60 + 10.31 / 3600, degrees: 7 + 24 / 60 + 25.4 / 3600 },
  { name: 'Vega', hours: 18 + 36 / 60 + 56.34 / 3600, degrees: 38 + 47 / 60 + 1.3 / 3600 },
];
