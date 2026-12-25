// Low-precision position of the Sun, about 0.01° between 1950 and 2050.
//
// Source: Jean Meeus, "Astronomical Algorithms", 2nd ed. (1998), chapter 25 (solar coordinates,
// lower accuracy) and formula 28.1 (equation of time). Universal Time is used where Meeus asks for
// Dynamical Time: the difference of about 70 s moves the Sun by less than 0.001°.

import { DEGREE } from './constants';

export interface SunPosition {
  /** Geometric ecliptic longitude, mean equinox of date. */
  trueLongitude: number;
  /** True longitude corrected for aberration and nutation. */
  apparentLongitude: number;
  rightAscension: number;
  declination: number;
  /** Apparent minus mean solar time, in minutes. */
  equationOfTime: number;
}

const FULL_TURN = 2 * Math.PI;
const wrap = (angle: number): number => ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN;

export function sunPosition(instant: Date): SunPosition {
  // Julian centuries from J2000.0.
  const t = (instant.getTime() / 86_400_000 + 2_440_587.5 - 2_451_545) / 36_525;

  const meanLongitude = 280.46646 + 36_000.76983 * t + 0.0003032 * t * t;
  const anomaly = (357.52911 + 35_999.05029 * t - 0.0001537 * t * t) * DEGREE;
  const centre =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(anomaly) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * anomaly) +
    0.000289 * Math.sin(3 * anomaly);
  const node = (125.04 - 1934.136 * t) * DEGREE;
  const nutation = -0.00478 * Math.sin(node);

  const trueLongitude = wrap((meanLongitude + centre) * DEGREE);
  const apparentLongitude = wrap(trueLongitude + (-0.00569 + nutation) * DEGREE);
  const obliquity =
    (23.4392911 - 0.0130042 * t - 1.64e-7 * t * t + 0.00256 * Math.cos(node)) * DEGREE;

  const rightAscension = wrap(
    Math.atan2(Math.cos(obliquity) * Math.sin(apparentLongitude), Math.cos(apparentLongitude)),
  );
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLongitude));

  const difference =
    (meanLongitude - 0.0057183 + nutation * Math.cos(obliquity)) * DEGREE - rightAscension;
  // Wrapped to (−π, π], then from angle to minutes of time (4 minutes per degree).
  const equationOfTime = (Math.atan2(Math.sin(difference), Math.cos(difference)) / DEGREE) * 4;

  return { trueLongitude, apparentLongitude, rightAscension, declination, equationOfTime };
}
