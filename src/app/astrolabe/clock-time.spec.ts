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
