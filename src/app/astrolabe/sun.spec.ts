import { Body, Equator, HourAngle, Observer, SunPosition } from 'astronomy-engine';

import { toDegrees } from './constants';
import { sunPosition } from './sun';

describe('Sun against astronomy-engine', () => {
  const greenwichEquator = new Observer(0, 0, 0);
  const worst = { longitude: 0, declination: 0, equationOfTime: 0 };
  let largestEquation = 0;

  beforeAll(() => {
    // Every 12 hours through 2027.
    for (let step = 0; step < 730; step++) {
      const instant = new Date(Date.UTC(2027, 0, 1) + step * 43_200_000);
      const ours = sunPosition(instant);

      const longitude = toDegrees(ours.apparentLongitude) - SunPosition(instant).elon;
      const declination =
        toDegrees(ours.declination) - Equator(Body.Sun, instant, greenwichEquator, true, true).dec;
      // Apparent solar time at Greenwich is the hour angle + 12 h; mean time is UTC.
      const utcHours = (step % 2) * 12;
      const difference = HourAngle(Body.Sun, instant, greenwichEquator) + 12 - utcHours;
      const equation = (((difference + 12) % 24) - 12) * 60;

      worst.longitude = Math.max(worst.longitude, Math.abs(((longitude + 540) % 360) - 180));
      worst.declination = Math.max(worst.declination, Math.abs(declination));
      worst.equationOfTime = Math.max(
        worst.equationOfTime,
        Math.abs(ours.equationOfTime - equation),
      );
      largestEquation = Math.max(largestEquation, Math.abs(ours.equationOfTime));
    }
    console.info(
      `Sun, largest errors in 2027: longitude ${worst.longitude.toFixed(4)}°, ` +
        `declination ${worst.declination.toFixed(4)}°, ` +
        `equation of time ${(worst.equationOfTime * 60).toFixed(1)} s`,
    );
  });

  it('gets the apparent longitude within 0.01°', () => {
    expect(worst.longitude).toBeLessThan(0.01);
  });

  it('gets the declination within 0.01°', () => {
    expect(worst.declination).toBeLessThan(0.01);
  });

  it('gets the equation of time within 6 seconds', () => {
    expect(worst.equationOfTime).toBeLessThan(0.1);
  });

  it('has an equation of time that reaches about 16 minutes', () => {
    expect(largestEquation).toBeGreaterThan(16);
    expect(largestEquation).toBeLessThan(17);
  });
});

// sun.ts: "about 0.01° between 1950 and 2050".
describe('Sun at the edges of its supported range', () => {
  it.each([1950, 2050])('is still within 0.01° through %d', (year) => {
    let worst = 0;
    for (let day = 0; day < 365; day += 5) {
      const instant = new Date(Date.UTC(year, 0, 1 + day, 12));
      const error = toDegrees(sunPosition(instant).apparentLongitude) - SunPosition(instant).elon;
      worst = Math.max(worst, Math.abs(((error + 540) % 360) - 180));
    }

    expect(worst).toBeLessThan(0.01);
  });
});
