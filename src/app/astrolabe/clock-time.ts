// Apparent solar time and clock time (docs/plan.md, "Clock time"):
//
//   clock time = apparent solar time − equation of time − 4 min × longitude + UTC offset
//
// Summer time comes from the IANA time zone through Intl.

import { sunPosition } from './sun';

export interface CalendarDate {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
}

export interface Place {
  /** Radians, positive towards the east. */
  longitude: number;
  timeZone: string;
}

const HOUR = 3_600_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, format);
  }
  return format;
}

/** Offset of a time zone from UTC at an instant, in hours. */
export function utcOffsetHours(instant: Date, timeZone: string): number {
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
  for (const { type, value } of formatter(timeZone).formatToParts(instant)) {
    parts[type] = Number(value);
  }
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts;
  const wallClock = Date.UTC(year, month - 1, day, hour, minute, second);
  const wholeSeconds = Math.floor(instant.getTime() / 1000) * 1000;
  return (wallClock - wholeSeconds) / HOUR;
}

const midnightUtc = ({ year, month, day }: CalendarDate): number => Date.UTC(year, month - 1, day);

const wrapHours = (hours: number): number => ((hours % 24) + 24) % 24;

/** Longitude as hours of time: 1 h per 15°. */
const longitudeHours = (longitude: number): number => (longitude * 12) / Math.PI;

/**
 * The instant at which the clocks of `timeZone` show `clockHours` on `date`.
 *
 * At the changes of summer time, the same rule applies in every zone:
 * - a time that the clocks skip moves forward by the length of the gap (01:30 becomes 02:30);
 * - a time that happens twice means the first occurrence.
 */
export function clockToUtc(date: CalendarDate, clockHours: number, timeZone: string): Date {
  const wallClock = midnightUtc(date) + clockHours * HOUR;
  // The offsets in force a day before and a day after, so on both sides of any change.
  const offsetAt = (instant: number): number => utcOffsetHours(new Date(instant), timeZone);
  const before = offsetAt(wallClock - 24 * HOUR);
  const after = offsetAt(wallClock + 24 * HOUR);
  const earlier = wallClock - before * HOUR;
  const later = wallClock - after * HOUR;
  // `earlier` also covers both special cases: the first of two, and a skipped time.
  const onlyLaterExists = offsetAt(earlier) !== before && offsetAt(later) === after;
  return new Date(onlyLaterExists ? later : earlier);
}

/** Apparent solar time (what a sundial shows) at a longitude, in hours from 0 to 24. */
export function apparentSolarHours(instant: Date, longitude: number): number {
  const utcHours = (instant.getTime() / HOUR) % 24;
  return wrapHours(utcHours + sunPosition(instant).equationOfTime / 60 + longitudeHours(longitude));
}

/** Clock time for an apparent solar time on a local calendar date. */
export function apparentSolarToClock(
  date: CalendarDate,
  apparentHours: number,
  place: Place,
): { instant: Date; clockHours: number } {
  const meanUtc = midnightUtc(date) + (apparentHours - longitudeHours(place.longitude)) * HOUR;
  const corrected = (at: number): number =>
    meanUtc - (sunPosition(new Date(at)).equationOfTime / 60) * HOUR;
  // Taken twice, so that the equation of time belongs to the instant that is returned.
  const instant = new Date(corrected(corrected(meanUtc)));
  const clockHours = wrapHours(instant.getTime() / HOUR + utcOffsetHours(instant, place.timeZone));
  return { instant, clockHours };
}

/**
 * Local sidereal time as an angle, found the way the astrolabe finds it: right ascension of the
 * Sun plus its hour angle. Turning the rete clockwise by this angle shows the sky at `instant`.
 */
export function siderealAngle(instant: Date, longitude: number): number {
  const hourAngle = ((apparentSolarHours(instant, longitude) - 12) * Math.PI) / 12;
  const angle = sunPosition(instant).rightAscension + hourAngle;
  return ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}
