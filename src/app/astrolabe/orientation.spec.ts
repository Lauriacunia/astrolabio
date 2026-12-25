import { Body, DefineStar, Equator, Horizon, HourAngle, Observer } from 'astronomy-engine';

import { clockToUtc, siderealAngle } from './clock-time';
import { intersectCircles } from './clip';
import { toDegrees, toRadians } from './constants';
import type { StarCatalogue } from './data/types';
import data from './data/stars.json';
import { starPoint } from './film-rete';
import { buildFront } from './front';
import { flatten, type TextPrimitive } from './primitives';
import { altitudeAt, altitudeCircle, declinationCircle, pointAt } from './projection';
import { BRIGHT_STARS_J2000, distance, rotate } from './testing';

const catalogue = data as unknown as StarCatalogue;
const PORTO = { latitude: 41.14961, longitude: -8.61099 };
const latitude = toRadians(PORTO.latitude);
const longitude = toRadians(PORTO.longitude);

describe('orientation of the plate', () => {
  const texts = flatten(
    buildFront({
      latitude,
      labels: {
        place: 'place',
        latitude: 'lat',
        north: 'north',
        south: 'south',
        east: 'east',
        west: 'west',
      },
    }),
  ).filter((e): e is TextPrimitive => e.kind === 'text');
  const at = (value: string) => texts.find((t) => t.text === value)!.position;

  it('has east on the left, west on the right, south at the top and north below', () => {
    expect(at('east').x).toBeLessThan(-60);
    expect(at('west').x).toBeGreaterThan(60);
    expect(at('south').y).toBeGreaterThan(60);
    expect(at('north').y).toBeLessThan(0);
  });

  it('has noon at the top and hours running clockwise', () => {
    expect(at('12').x).toBeCloseTo(0, 9);
    expect(at('12').y).toBeGreaterThan(85);
    expect(at('6').x).toBeLessThan(-85);
    expect(at('18').x).toBeGreaterThan(85);
    expect(at('0').y).toBeLessThan(-85);
  });

  it('lets a star rise on the left and set on the right as it turns clockwise', () => {
    const declination = toRadians(10);
    const crossings = intersectCircles(declinationCircle(declination), altitudeCircle(0, latitude));
    for (const { x, y } of crossings) {
      const hourAngle = Math.atan2(x, y);
      const later = altitudeAt(pointAt(hourAngle + 0.01, declination), latitude);
      // Above the horizon a moment later on the left, below it on the right.
      expect(Math.sign(later)).toBe(x < 0 ? 1 : -1);
    }
    expect(crossings).toHaveLength(2);
  });

  it('turns the rete clockwise by one sidereal hour angle per sidereal hour', () => {
    const start = new Date('2027-01-15T21:00:00Z');
    const later = new Date(start.getTime() + 3_600_000);
    const turned = siderealAngle(later, longitude) - siderealAngle(start, longitude);

    expect(toDegrees(turned)).toBeCloseTo(15.04, 1);
  });
});

describe('bright stars on 15 January 2027 at 21:00 in Porto', () => {
  const instant = clockToUtc({ year: 2027, month: 1, day: 15 }, 21, 'Europe/Lisbon');
  const observer = new Observer(PORTO.latitude, PORTO.longitude, 0);
  const turn = siderealAngle(instant, longitude);

  it.each(BRIGHT_STARS_J2000)('puts $name where astronomy-engine says', (reference) => {
    DefineStar(Body.Star1, reference.hours, reference.degrees, 1000);
    const equator = Equator(Body.Star1, instant, observer, true, true);
    const horizon = Horizon(instant, observer, equator.ra, equator.dec);
    const hourAngle = toRadians(HourAngle(Body.Star1, instant, observer) * 15);
    const expected = pointAt(hourAngle, toRadians(equator.dec));

    const star = catalogue.stars.find((s) => s.name === reference.name)!;
    const drawn = rotate(starPoint(star), -turn);
    const altitude = toDegrees(altitudeAt(drawn, latitude));

    expect(Math.abs(altitude - horizon.altitude)).toBeLessThan(0.1);
    expect(distance(drawn, expected)).toBeLessThan(0.15);
    // East of the meridian (azimuth below 180° from north) means left of it.
    expect(Math.sign(drawn.x)).toBe(horizon.azimuth < 180 ? -1 : 1);
  });
});
