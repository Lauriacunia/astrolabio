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
});
