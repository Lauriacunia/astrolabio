// The values that change with the municipality on the cover, the instructions and the time table
// (docs/assembly-instructions.md, sections 1 and 6).
//
//   correction = 60 × UTC offset − 4 × longitude − E        (minutes)
//
// The offset comes from the rule for summer time, not from the time zone data of the browser.

import { OBLIQUITY, toDegrees, toRadians } from './constants';
import type { TimeZoneName } from './data/types';
import { sunPosition } from './sun';

/** UTC offset in winter, in hours. Summer time is one hour more. */
const WINTER_OFFSET: Readonly<Record<TimeZoneName, number>> = {
  'Europe/Lisbon': 0,
  'Atlantic/Madeira': 0,
  'Atlantic/Azores': -1,
};

/** Two complete leap-year cycles, as on the calendar scale. */
const YEARS = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034];

/** The days of each month that have a column. */
export const TABLE_DAYS = [1, 6, 11, 16, 21, 26] as const;

export interface TablePlace {
  /** Degrees, east positive. */
  longitude: number;
  timeZone: TimeZoneName;
}

/** Mean over the years of the equation of time at 12:00 UT, in minutes, apparent minus mean. */
function meanEquationOfTime(month: number, day: number): number {
  const sum = YEARS.reduce(
    (total, year) =>
      total + sunPosition(new Date(Date.UTC(year, month - 1, day, 12))).equationOfTime,
    0,
  );
  return sum / YEARS.length;
}

/** Minutes to add to apparent solar time to get winter clock time on a date, not rounded. */
export function winterCorrection(
  { longitude, timeZone }: TablePlace,
  month: number,
  day: number,
): number {
  return 60 * WINTER_OFFSET[timeZone] - 4 * longitude - meanEquationOfTime(month, day);
}

/**
 * The whole minutes printed in a cell, rounded once, at the end. Two values, in calendar order,
 * where the clocks change between that date and the end of the month.
 */
export function tableCell(place: TablePlace, month: number, day: number): number[] {
  const winter = winterCorrection(place, month, day);
  const summer = winter + 60;
  const changes = (month === 3 || month === 10) && day >= 26;
  if (changes) return (month === 3 ? [winter, summer] : [summer, winter]).map(Math.round);
  return [Math.round(month >= 4 && month <= 10 ? summer : winter)];
}

/** `h:mm`, from a whole number of minutes that is not negative. */
export const formatTime = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

export const formatCell = (values: readonly number[]): string => values.map(formatTime).join(' → ');

/**
 * Hour angle of sunrise on the longest day, without refraction, at a latitude in radians. Negative:
 * the Sun rises east of the meridian.
 */
export const longestDaySunrise = (latitude: number): number =>
  -Math.acos(-Math.tan(latitude) * Math.tan(OBLIQUITY));

/**
 * For the longest day, at a latitude in degrees: the altitude of the Sun at noon in whole degrees,
 * and sunrise and sunset in solar time, without refraction.
 */
export function longestDay(latitude: number) {
  const halfDay = -toDegrees(longestDaySunrise(toRadians(latitude))) / 15;
  return {
    altitude: Math.round(90 - latitude + toDegrees(OBLIQUITY)),
    sunrise: formatTime(Math.round((12 - halfDay) * 60)),
    sunset: formatTime(Math.round((12 + halfDay) * 60)),
  };
}
