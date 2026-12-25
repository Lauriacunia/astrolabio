import { EQUATOR_RADIUS, OBLIQUITY, toDegrees, toRadians } from './constants';
import { intersectCircles } from './clip';
import {
  altitudeAt,
  altitudeCircle,
  azimuthCircle,
  declinationCircle,
  declinationRadius,
  eclipticCircle,
  eclipticToEquatorial,
  pointAt,
  retePoint,
  zenith,
} from './projection';
import { distance, horizontalToHourAngle } from './testing';

/** Hours that the Sun at `declination` spends above the drawn horizon. */
function dayLength(declination: number, latitude: number): number {
  const [a] = intersectCircles(declinationCircle(declination), altitudeCircle(0, latitude));
  return (2 * toDegrees(Math.abs(Math.atan2(a.x, a.y)))) / 15;
}

describe('reference values of the plan', () => {
  it('has the equator and Cancer radii', () => {
    expect(Math.abs(EQUATOR_RADIUS - 55.796)).toBeLessThan(0.01);
    expect(Math.abs(declinationRadius(OBLIQUITY) - 36.626)).toBeLessThan(0.01);
    expect(declinationRadius(-OBLIQUITY)).toBeCloseTo(85, 9);
  });

  it.each([
    ['Funchal', 32.65, 30.52, 87.08, 103.42, 14.15, 9.85],
    ['Faro', 37.02, 27.81, 73.99, 92.67, 14.544, 9.456],
    ['Lisboa', 38.72, 26.78, 69.6, 89.2, 14.712, 9.288],
    ['Porto', 41.15, 25.34, 63.85, 84.79, 14.968, 9.032],
  ])('matches %s', (_, degrees, zenithFromCentre, centre, radius, longest, shortest) => {
    const latitude = toRadians(degrees);
    const horizon = altitudeCircle(0, latitude);

    expect(Math.abs(zenith(latitude).y - zenithFromCentre)).toBeLessThan(0.01);
    expect(Math.abs(horizon.centre.y - centre)).toBeLessThan(0.01);
    expect(Math.abs(horizon.radius - radius)).toBeLessThan(0.01);
    // Hours are given to three decimals.
    expect(dayLength(OBLIQUITY, latitude)).toBeCloseTo(longest, 3);
    expect(dayLength(-OBLIQUITY, latitude)).toBeCloseTo(shortest, 3);
  });
});

describe('projected circles against spherical trigonometry', () => {
  const latitudes = Array.from({ length: 12 }, (_, i) => toRadians(32 + i));
  const altitudes = [-18, -10, -3, 0, 1, 5, 17, 30, 44, 52, 66, 75, 85].map(toRadians);
  // Never 0° or 180°, which are the meridian.
  const azimuths = Array.from({ length: 72 }, (_, i) => toRadians(2.5 + i * 5));

  it('puts every point on its altitude circle and on its azimuth circle', () => {
    let worstAltitude = 0;
    let worstAzimuth = 0;
    let worstReading = 0;
    for (const latitude of latitudes) {
      for (const altitude of altitudes) {
        const almucantar = altitudeCircle(altitude, latitude);
        for (const azimuth of azimuths) {
          const { declination, hourAngle } = horizontalToHourAngle(altitude, azimuth, latitude);
          // Stereographic projection written from the unit sphere.
          const radius = (EQUATOR_RADIUS * Math.cos(declination)) / (1 + Math.sin(declination));
          const expected = {
            x: radius * Math.sin(hourAngle),
            y: radius * Math.cos(hourAngle),
          };
          const point = pointAt(hourAngle, declination);
          const circle = azimuthCircle(azimuth, latitude);
          if (!('radius' in circle)) throw new Error('Expected a circle');

          // Points far south project far away, so errors are measured relative to the radius.
          const scale = Math.max(1, radius);
          expect(distance(point, expected) / scale).toBeLessThan(1e-9);
          worstAltitude = Math.max(
            worstAltitude,
            Math.abs(distance(point, almucantar.centre) - almucantar.radius) / scale,
          );
          worstAzimuth = Math.max(
            worstAzimuth,
            Math.abs(distance(point, circle.centre) - circle.radius) / scale,
          );
          worstReading = Math.max(worstReading, Math.abs(altitudeAt(point, latitude) - altitude));
        }
      }
    }

    expect(worstAltitude).toBeLessThan(1e-9);
    expect(worstAzimuth).toBeLessThan(1e-9);
    expect(worstReading).toBeLessThan(1e-9);
  });

  it('centres an azimuth circle west of the meridian for azimuths below 90°, east above', () => {
    const latitude = toRadians(41.15);
    const centreX = (degrees: number) => {
      const circle = azimuthCircle(toRadians(degrees), latitude);
      return 'radius' in circle ? circle.centre.x : circle.x;
    };

    expect(centreX(45)).toBeGreaterThan(0);
    expect(centreX(135)).toBeLessThan(0);
    expect(centreX(90)).toBeCloseTo(0, 9);
  });

  it.each([0, 180])('draws azimuth %i° as the meridian line', (degrees) => {
    expect(azimuthCircle(toRadians(degrees), toRadians(40))).toEqual({ x: 0 });
  });

  it('refuses an altitude circle that would not surround the zenith', () => {
    expect(() => altitudeCircle(toRadians(-50), toRadians(40))).toThrow(RangeError);
  });

  it('puts the whole ecliptic on the ecliptic circle', () => {
    const { centre, radius } = eclipticCircle();
    for (let degrees = 0; degrees < 360; degrees++) {
      const longitude = toRadians(degrees);
      const equatorial = eclipticToEquatorial(longitude);
      // Direction cosines of the ecliptic point, rotated by the obliquity.
      const x = Math.cos(longitude);
      const y = Math.sin(longitude) * Math.cos(OBLIQUITY);
      const z = Math.sin(longitude) * Math.sin(OBLIQUITY);

      expect(Math.cos(equatorial.declination - Math.asin(z))).toBeCloseTo(1, 12);
      expect(Math.cos(equatorial.rightAscension - Math.atan2(y, x))).toBeCloseTo(1, 12);
      expect(Math.abs(distance(retePoint(equatorial), centre) - radius)).toBeLessThan(1e-9);
    }
  });
});
