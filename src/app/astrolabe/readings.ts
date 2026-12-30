// What a position of the moving parts means, and the position that shows a moment
// (docs/lessons-method.md, sections 3 and 8).
//
// Every turn is a drawing rotation: radians, anticlockwise, seen from the printed side of the part.

import { CALENDAR, type CalendarDay } from './calendar';
import { apparentSolarHours, utcOffsetHours, type CalendarDate } from './clock-time';
import { toRadians } from './constants';
import {
  altitudeAt,
  eclipticToEquatorial,
  pointAt,
  type Equatorial,
  type Point,
} from './projection';
import { TABLE_DAYS, tableCell, type TablePlace } from './time-table';

const TURN = 2 * Math.PI;
const HOUR_ANGLE_PER_HOUR = Math.PI / 12;

/** An angle from 0 to 2π. */
export const wrapTurn = (angle: number): number => ((angle % TURN) + TURN) % TURN;

/** An angle from −π to π. */
export const wrapHalf = (angle: number): number => wrapTurn(angle + Math.PI) - Math.PI;

const wrapHours = (hours: number): number => ((hours % 24) + 24) % 24;

// The front

/** The turn of the rete that puts a place of the sky at an hour angle. East is negative. */
export const reteTurnFor = ({ rightAscension }: Equatorial, hourAngle: number): number =>
  wrapTurn(-(rightAscension + hourAngle));

/** The hour angle of a place of the sky on a turned rete, from −π to π. */
export const hourAngleOnRete = ({ rightAscension }: Equatorial, reteTurn: number): number =>
  wrapHalf(-reteTurn - rightAscension);

export interface PlatePoint {
  point: Point;
  hourAngle: number;
  /** East is the left half of the plate. */
  side: 'E' | 'O';
  /** Radians, negative below the horizon. */
  altitude: number;
}

/** Where a place of the sky lies on the plate, and the altitude read there. */
export function onPlate(sky: Equatorial, reteTurn: number, latitude: number): PlatePoint {
  const hourAngle = hourAngleOnRete(sky, reteTurn);
  const point = pointAt(hourAngle, sky.declination);
  return {
    point,
    hourAngle,
    side: point.x < 0 ? 'E' : 'O',
    altitude: altitudeAt(point, latitude),
  };
}

/** The turn of the rule that puts its right end on a solar time. */
export const ruleTurnFor = (solarHours: number): number =>
  wrapTurn(Math.PI / 2 - (solarHours - 12) * HOUR_ANGLE_PER_HOUR);

/** The turn of the rule whose right end lies over a place at an hour angle. */
export const ruleTurnOver = (hourAngle: number): number => wrapTurn(Math.PI / 2 - hourAngle);

/**
 * The solar time, from 0 to 24, marked by the end of the rule that is on the side of the Sun's
 * place, which is the end a reader takes.
 */
export function solarTimeOnRule(ruleTurn: number, sunHourAngle: number): number {
  const sun = ruleTurnOver(sunHourAngle);
  const end = Math.cos(ruleTurn - sun) >= 0 ? ruleTurn : ruleTurn + Math.PI;
  return wrapHours(12 + (Math.PI / 2 - end) / HOUR_ANGLE_PER_HOUR);
}

// The back

/** The altitude at the upper end of the alidade, which is the only one that can be read. */
export const altitudeOnBack = (alidadeTurn: number): number =>
  Math.asin(Math.min(1, Math.abs(Math.sin(alidadeTurn))));

/** The turn that puts the pinhole end of the alidade on an altitude, on the right side. */
export const alidadeTurnForAltitude = (altitude: number): number => wrapTurn(altitude);

/** The turn that puts the pinhole end of the alidade on a date of the calendar scale. */
export const alidadeTurnForLongitude = (longitude: number): number =>
  wrapTurn(Math.PI / 2 + longitude);

// The calendar and the zodiac

/** The place of a date on the calendar scale. 29 February has none, and takes the day before. */
export function dayIndex(month: number, day: number): number {
  const wanted = month === 2 && day === 29 ? 28 : day;
  return CALENDAR.findIndex((date) => date.month === month && date.day === wanted);
}

export const calendarDay = (index: number): CalendarDay => CALENDAR[index];

/** The Sun's place on a date, as the calendar scale gives it. */
export const sunOfDay = (index: number): Equatorial =>
  eclipticToEquatorial(CALENDAR[index].longitude);

export interface ZodiacPlace {
  /** 0 is Aries. */
  sign: number;
  /** Whole degrees of the sign, from 0 to 29. */
  degree: number;
}

export function zodiacPlace(longitude: number): ZodiacPlace {
  const whole = Math.round((wrapTurn(longitude) * 180) / Math.PI) % 360;
  return { sign: Math.floor(whole / 30), degree: whole % 30 };
}

// Clock time

/** The last Sunday of a month of 31 days, as a day of that month. */
const lastSunday = (year: number, month: number): number =>
  31 - new Date(Date.UTC(year, month - 1, 31)).getUTCDay();

/** Whether the clocks are on summer time at noon of a date, by the rule of the European Union. */
export function summerTimeOn({ year, month, day }: CalendarDate): boolean {
  if (month < 3 || month > 10) return false;
  if (month === 3) return day >= lastSunday(year, 3);
  if (month === 10) return day < lastSunday(year, 10);
  return true;
}

/** The column of the table nearest to a date; the earlier one of two that are equally near. */
function nearestColumn(month: number, day: number): { month: number; day: number } {
  const days = new Date(Date.UTC(2027, month, 0)).getUTCDate();
  const columns = [
    ...TABLE_DAYS.map((column) => ({ month, day: column, away: Math.abs(column - day) })),
    { month: (month % 12) + 1, day: 1, away: days - day + 1 },
  ];
  return columns.reduce((best, column) => (column.away < best.away ? column : best));
}

/**
 * The minutes to add, from the printed table: the column nearest to the date, in the winter or
 * summer time that the clocks are on.
 */
export function tableMinutes(place: TablePlace, month: number, day: number, summer: boolean) {
  const column = nearestColumn(month, day);
  const cell = tableCell(place, column.month, column.day);
  // Two values where the clocks change within the column.
  if (cell.length > 1) return summer ? Math.max(...cell) : Math.min(...cell);
  // A column on the other side of a change is an hour away from the clocks.
  const columnSummer = column.month >= 4 && column.month <= 10;
  return cell[0] + 60 * (Number(summer) - Number(columnSummer));
}

/** Whole minutes of a day, from 0 to 1439. */
export const wholeMinutes = (hours: number): number => Math.round(wrapHours(hours) * 60) % 1440;

/** The clock time in minutes: the shown solar time plus the shown value of the table. */
export const clockMinutes = (solarMinutes: number, table: number): number =>
  (solarMinutes + table + 1440) % 1440;

// The present moment

export interface Moment {
  /** The date of the municipality, which may not be that of the device. */
  date: CalendarDate;
  /** Apparent solar time, from 0 to 24. */
  solarHours: number;
  summer: boolean;
}

/** An instant as it is at a place: longitude in degrees, east positive. */
export function momentAt(instant: Date, { longitude, timeZone }: TablePlace): Moment {
  const offset = utcOffsetHours(instant, timeZone);
  const local = new Date(instant.getTime() + offset * 3_600_000);
  const date = {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
  };
  const winter = utcOffsetHours(new Date(Date.UTC(date.year, 0, 1, 12)), timeZone);
  return {
    date,
    solarHours: apparentSolarHours(instant, toRadians(longitude)),
    summer: offset !== winter,
  };
}

/** The turns of all the parts. */
export interface Turns {
  rete: number;
  rule: number;
  alidade: number;
}

/**
 * The astrolabe set to a solar time on a date: the Sun's place at its hour angle, the rule over
 * it, and the alidade on its altitude. With the Sun below the horizon there is no altitude to
 * measure, and the alidade lies on the date.
 */
export function turnsAt(day: number, solarHours: number, latitude: number): Turns {
  const sun = sunOfDay(day);
  const hourAngle = wrapHalf((solarHours - 12) * HOUR_ANGLE_PER_HOUR);
  const rete = reteTurnFor(sun, hourAngle);
  const { altitude } = onPlate(sun, rete, latitude);
  return {
    rete,
    rule: ruleTurnOver(hourAngle),
    alidade:
      altitude > 0
        ? alidadeTurnForAltitude(altitude)
        : alidadeTurnForLongitude(CALENDAR[day].longitude),
  };
}

// Whether the hour can be read (docs/lessons-method.md, section 3, "Rule for the app")

export type HourQuality = 'good' | 'fair' | 'poor';

const LOWEST = toRadians(5);
const ONE_DEGREE = toRadians(1);

/** The hour angle, from 0 to π, at which a declination reaches an altitude, if it does. */
export function hourAngleAtAltitude(
  declination: number,
  latitude: number,
  altitude: number,
): number | undefined {
  const cosine =
    (Math.sin(altitude) - Math.sin(latitude) * Math.sin(declination)) /
    (Math.cos(latitude) * Math.cos(declination));
  return Math.abs(cosine) > 1 ? undefined : Math.acos(cosine);
}

/** By how many minutes of time an error of 1° of altitude moves the result. */
export function hourQuality(
  { declination }: Equatorial,
  latitude: number,
  altitude: number,
): HourQuality {
  if (altitude < LOWEST) return 'poor';
  const at = (a: number) => hourAngleAtAltitude(declination, latitude, a);
  const [below, here, above] = [altitude - ONE_DEGREE, altitude, altitude + ONE_DEGREE].map(at);
  if (here === undefined || above === undefined) return 'poor';
  // One degree of hour angle is 4 minutes of time.
  const minutes =
    4 * (180 / Math.PI) * Math.max(here - above, below === undefined ? 0 : below - here);
  if (minutes <= 10) return 'good';
  return minutes <= 15 ? 'fair' : 'poor';
}
