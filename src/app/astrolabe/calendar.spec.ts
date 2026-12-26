import { SunPosition } from 'astronomy-engine';

import { CALENDAR } from './calendar';
import { toDegrees } from './constants';

/** Signed difference of two angles in degrees, from −180 to 180. */
const difference = (a: number, b: number): number => ((((a - b) % 360) + 540) % 360) - 180;

const longitudeOf = (month: number, day: number): number =>
  toDegrees(CALENDAR.find((d) => d.month === month && d.day === day)!.longitude);

// docs/parts-spec.md, section 1: the Sun on the 1st and the 15th of each month.
const TABLE = [
  [280.99, 295.25],
  [312.54, 326.72],
  [341.07, 355.07],
  [11.93, 25.7],
  [41.29, 54.84],
  [71.18, 84.57],
  [99.84, 113.19],
  [129.42, 142.84],
  [159.23, 172.83],
  [188.49, 202.31],
  [219.24, 233.29],
  [249.46, 263.68],
];

describe('calendar', () => {
  it('has the 365 days of a common year, without 29 February', () => {
    expect(CALENDAR).toHaveLength(365);
    expect(CALENDAR.filter((d) => d.month === 2)).toHaveLength(28);
    expect(CALENDAR[0]).toMatchObject({ month: 1, day: 1 });
    expect(CALENDAR[364]).toMatchObject({ month: 12, day: 31 });
  });

  it('matches the table of the specification', () => {
    TABLE.forEach(([first, fifteenth], index) => {
      expect(Math.abs(difference(longitudeOf(index + 1, 1), first))).toBeLessThanOrEqual(0.02);
      expect(Math.abs(difference(longitudeOf(index + 1, 15), fifteenth))).toBeLessThanOrEqual(0.02);
    });
  });

  it('stays close to astronomy-engine on every date from 2027 to 2034', () => {
    const noon = { error: 0, when: '' };
    const anyHour = { error: 0, when: '' };
    for (let year = 2027; year <= 2034; year++) {
      for (const { month, day, longitude } of CALENDAR) {
        const drawn = toDegrees(longitude);
        for (const hour of [0, 12, 24]) {
          const instant = new Date(Date.UTC(year, month - 1, day, hour));
          const error = Math.abs(difference(drawn, SunPosition(instant).elon));
          const worst = hour === 12 ? noon : anyHour;
          if (error > worst.error) {
            worst.error = error;
            worst.when = instant.toISOString();
          }
        }
      }
    }
    console.info(
      `Calendar, largest errors: ${noon.error.toFixed(4)}° at 12:00 UT (${noon.when}), ` +
        `${anyHour.error.toFixed(4)}° at the ends of the day (${anyHour.when})`,
    );
    expect(noon.error).toBeLessThan(0.45);
    expect(anyHour.error).toBeLessThan(1);
  });
});
