import { apparentSolarHours, apparentSolarToClock, clockToUtc, utcOffsetHours } from './clock-time';
import { toRadians } from './constants';
import { sunPosition } from './sun';

describe('clock time', () => {
  it.each([
    ['Europe/Lisbon', 0, 1],
    ['Atlantic/Madeira', 0, 1],
    ['Atlantic/Azores', -1, 0],
  ])('knows winter and summer time of %s', (zone, winter, summer) => {
    expect(utcOffsetHours(new Date('2027-01-15T12:00:00Z'), zone)).toBe(winter);
    expect(utcOffsetHours(new Date('2027-07-15T12:00:00Z'), zone)).toBe(summer);
  });

  it('changes to summer time on the last Sunday of March at 01:00 UTC', () => {
    expect(utcOffsetHours(new Date('2027-03-28T00:59:59Z'), 'Europe/Lisbon')).toBe(0);
    expect(utcOffsetHours(new Date('2027-03-28T01:00:00Z'), 'Europe/Lisbon')).toBe(1);
  });

  it.each([
    [{ year: 2027, month: 1, day: 15 }, 21, 'Europe/Lisbon', '2027-01-15T21:00:00.000Z'],
    [{ year: 2027, month: 7, day: 15 }, 21, 'Europe/Lisbon', '2027-07-15T20:00:00.000Z'],
    [{ year: 2027, month: 1, day: 15 }, 23.5, 'Atlantic/Azores', '2027-01-16T00:30:00.000Z'],
  ])('reads %o at %d h in %s as an instant', (date, hours, zone, expected) => {
    expect(clockToUtc(date, hours, zone).toISOString()).toBe(expected);
  });

  describe.each([
    // Both changes of 2027 happen at 01:00 UTC. The Azores are one hour behind the others.
    ['Europe/Lisbon', 1.5],
    ['Atlantic/Madeira', 1.5],
    ['Atlantic/Azores', 0.5],
  ])('at the changes of summer time in %s', (zone, hours) => {
    const spring = { year: 2027, month: 3, day: 28 };
    const autumn = { year: 2027, month: 10, day: 31 };
    const iso = (date: typeof spring, at: number) => clockToUtc(date, at, zone).toISOString();

    it('moves a skipped time forward by the gap', () => {
      // The clocks skip from `hours − 0.5` to `hours + 0.5`: half past means an hour later.
      expect(iso(spring, hours)).toBe('2027-03-28T01:30:00.000Z');
      expect(iso(spring, hours)).toBe(iso(spring, hours + 1));
    });

    it('takes the first occurrence of a repeated time', () => {
      expect(iso(autumn, hours)).toBe('2027-10-31T00:30:00.000Z');
    });

    it('leaves the times around the changes alone', () => {
      expect(iso(spring, hours - 1)).toBe('2027-03-28T00:30:00.000Z');
      expect(iso(autumn, hours - 1)).toBe('2027-10-30T23:30:00.000Z');
      expect(iso(autumn, hours + 1)).toBe('2027-10-31T02:30:00.000Z');
    });
  });

  it('applies clock = apparent − equation of time − 4 min × longitude + offset', () => {
    const place = { longitude: toRadians(-8.61), timeZone: 'Europe/Lisbon' };
    const { instant, clockHours } = apparentSolarToClock(
      { year: 2027, month: 7, day: 15 },
      12,
      place,
    );
    const expected = 12 - sunPosition(instant).equationOfTime / 60 + (4 * 8.61) / 60 + 1;

    expect(clockHours).toBeCloseTo(expected, 5);
    expect(apparentSolarHours(instant, place.longitude)).toBeCloseTo(12, 4);
  });

  // Each half hour of the days around both changes and the year end, read back with Intl.
  it.each(['Europe/Lisbon', 'Atlantic/Madeira', 'Atlantic/Azores'])(
    'gives back the clock time it was asked for in %s',
    (zone) => {
      const format = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      const written = (instant: Date) => format.format(instant).replace(', ', ' ');
      const skipped: string[] = [];
      for (const year of [2027, 2028, 2032, 2037]) {
        const days: [number, number][] = [
          [1, 1],
          [2, 28],
          [3, 1],
          [12, 31],
        ];
        for (let day = 25; day <= 31; day++) days.push([3, day], [10, day]);
        for (const [month, day] of days) {
          for (let half = 0; half < 48; half++) {
            const asked = new Date(Date.UTC(year, month - 1, day, 0, half * 30))
              .toISOString()
              .slice(0, 16)
              .replace('T', ' ');
            const read = written(clockToUtc({ year, month, day }, half / 2, zone));
            if (read !== asked) skipped.push(asked);
          }
        }
      }

      // Only the two half hours that the clocks jump over in each of the four springs.
      expect(skipped).toHaveLength(8);
      expect(skipped.every((time) => time.slice(5, 7) === '03')).toBe(true);
    },
  );

  it('keeps the solar time through the round trip, around midnight and the year end', () => {
    const azores = { longitude: toRadians(-31.11), timeZone: 'Atlantic/Azores' };
    for (const date of [
      { year: 2027, month: 1, day: 1 },
      { year: 2027, month: 12, day: 31 },
      { year: 2028, month: 2, day: 29 },
      { year: 2027, month: 10, day: 31 },
    ]) {
      for (const hours of [0, 0.01, 12, 23.99]) {
        const { instant, clockHours } = apparentSolarToClock(date, hours, azores);
        const back = apparentSolarHours(instant, azores.longitude);

        expect(Math.abs(((back - hours + 36) % 24) - 12)).toBeLessThan(1e-4);
        expect(clockHours).toBeGreaterThanOrEqual(0);
        expect(clockHours).toBeLessThan(24);
      }
    }
  });
});
