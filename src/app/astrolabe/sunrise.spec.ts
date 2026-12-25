// Acceptance criterion: for every municipality, at both solstices and both equinoxes, sunrise and
// sunset read from the drawing match astronomy-engine within 2 minutes. The comparison is for the
// Sun's centre at geometric altitude 0, without refraction.

import { Body, Observer, SearchAltitude, Seasons } from 'astronomy-engine';

import { apparentSolarToClock } from './clock-time';
import { intersectCircles } from './clip';
import { toRadians } from './constants';
import type { Municipality } from './data/types';
import data from './data/municipalities.json';
import { altitudeCircle, declinationCircle } from './projection';
import { sunPosition } from './sun';

const municipalities = data as Municipality[];
const seasons = Seasons(2027);
const DAYS = [
  seasons.mar_equinox,
  seasons.jun_solstice,
  seasons.sep_equinox,
  seasons.dec_solstice,
].map(({ date }) => ({
  year: date.getUTCFullYear(),
  month: date.getUTCMonth() + 1,
  day: date.getUTCDate(),
}));

/** Clock hours of an instant, formatted here so as not to rely on the code under test. */
const formats = new Map(
  ['Europe/Lisbon', 'Atlantic/Madeira', 'Atlantic/Azores'].map((timeZone) => [
    timeZone,
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hourCycle: 'h23',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  ]),
);

function wallClockHours(instant: Date, timeZone: string): number {
  const [hours, minutes, seconds] = formats.get(timeZone)!.format(instant).split(':').map(Number);
  return hours + minutes / 60 + seconds / 3600;
}

describe('sunrise and sunset read from the drawing', () => {
  let count = 0;
  let worst = { minutes: 0, where: '' };

  beforeAll(() => {
    for (const date of DAYS) {
      const midnight = Date.UTC(date.year, date.month - 1, date.day);
      // The declination a user reads for the day: the one at noon.
      const sunCircle = declinationCircle(sunPosition(new Date(midnight + 43_200_000)).declination);
      for (const town of municipalities) {
        const horizon = altitudeCircle(0, toRadians(town.latitude));
        const crossings = intersectCircles(sunCircle, horizon);
        const observer = new Observer(town.latitude, town.longitude, 0);
        const place = { longitude: toRadians(town.longitude), timeZone: town.timeZone };

        for (const [event, direction] of [
          ['sunrise', 1],
          ['sunset', -1],
        ] as const) {
          // The Sun rises on the left (east) and sets on the right.
          const point = crossings.find((p) => (direction === 1 ? p.x < 0 : p.x > 0))!;
          const apparentHours = 12 + (Math.atan2(point.x, point.y) * 12) / Math.PI;
          const read = apparentSolarToClock(date, apparentHours, place).clockHours;
          const found = SearchAltitude(Body.Sun, observer, direction, new Date(midnight), 1, 0)!;
          const minutes = Math.abs(read - wallClockHours(found.date, town.timeZone)) * 60;
          count++;
          if (minutes > worst.minutes) {
            worst = { minutes, where: `${event} in ${town.name}, ${date.month}/${date.day}` };
          }
        }
      }
    }
    console.info(
      `Sunrise and sunset, largest difference: ${(worst.minutes * 60).toFixed(1)} s (${worst.where})`,
    );
  });

  it('covers 308 municipalities, four days, both events', () => {
    expect(count).toBe(308 * 4 * 2);
  });

  it('matches astronomy-engine within 2 minutes', () => {
    expect(worst.minutes).toBeLessThan(2);
  });
});
