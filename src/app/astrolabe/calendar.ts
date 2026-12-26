// Mean longitude of the Sun on each date of the year, for the calendar scale of the back
// (docs/parts-spec.md, section 1, "Calendar scale").

import { sunPosition } from './sun';

export interface CalendarDay {
  /** 1 to 12. */
  month: number;
  day: number;
  /** Apparent ecliptic longitude of the Sun, radians from 0 to 2π. */
  longitude: number;
}

/** Two complete leap-year cycles. */
const YEARS = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034];

/** Circular mean of the longitude at 12:00 UT on a date, over `YEARS`. */
function meanDay(dayOfYear: number): CalendarDay {
  // The first year has no 29 February, which has no place on the scale.
  const date = new Date(Date.UTC(YEARS[0], 0, dayOfYear));
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  let sine = 0;
  let cosine = 0;
  for (const year of YEARS) {
    const { apparentLongitude } = sunPosition(new Date(Date.UTC(year, month, day, 12)));
    sine += Math.sin(apparentLongitude);
    cosine += Math.cos(apparentLongitude);
  }
  const longitude = (Math.atan2(sine, cosine) + 2 * Math.PI) % (2 * Math.PI);
  return { month: month + 1, day, longitude };
}

/** The 365 days from 1 January, computed once. */
export const CALENDAR: readonly CalendarDay[] = Array.from({ length: 365 }, (_, i) =>
  meanDay(i + 1),
);
