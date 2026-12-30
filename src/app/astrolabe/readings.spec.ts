// The expected values are those of docs/lessons-method.md. The sky is that of astronomy-engine,
// and the reader's steps are followed with spherical trigonometry written out here or in
// testing.ts, apart from the projection functions.

import {
  Body,
  DefineStar,
  Equator,
  Horizon,
  MakeTime,
  Observer,
  type AstroTime,
} from 'astronomy-engine';

import { CALENDAR } from './calendar';
import { clockToUtc, siderealAngle, type CalendarDate } from './clock-time';
import { toDegrees, toRadians } from './constants';
import type { Municipality, StarCatalogue } from './data/types';
import data from './data/municipalities.json';
import starData from './data/stars.json';
import { altitudeAt, eclipticToEquatorial, pointAt, type Equatorial } from './projection';
import {
  alidadeTurnForAltitude,
  alidadeTurnForLongitude,
  altitudeOnBack,
  clockMinutes,
  dayIndex,
  hourAngleAtAltitude,
  hourAngleOnRete,
  hourQuality,
  momentAt,
  onPlate,
  reteTurnFor,
  ruleTurnFor,
  ruleTurnOver,
  solarTimeOnRule,
  summerTimeOn,
  sunOfDay,
  tableMinutes,
  turnsAt,
  wholeMinutes,
  wrapHalf,
  zodiacPlace,
} from './readings';
import { horizontalToHourAngle } from './testing';

const municipalities = data as Municipality[];
const town = (slug: string) => municipalities.find((m) => m.slug === slug)!;
const DEG = Math.PI / 180;

const hm = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
const minutesOf = (value: string): number => {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
};
/** Difference of two clock times in minutes, across midnight. */
const apart = (a: number, b: number): number => ((((a - b) % 1440) + 2160) % 1440) - 720;

/** The hour angle at which a declination has an altitude, by the cosine rule. */
function hourAngle(declination: number, latitude: number, altitude: number, side: 'E' | 'O') {
  const cosine =
    (Math.sin(altitude) - Math.sin(latitude) * Math.sin(declination)) /
    (Math.cos(latitude) * Math.cos(declination));
  if (Math.abs(cosine) > 1) return undefined;
  return Math.acos(cosine) * (side === 'E' ? -1 : 1);
}

/** The steps of lessons 3 and 4 on the front and the table: what the reader ends up with. */
function follow(
  place: Municipality,
  date: CalendarDate,
  target: Equatorial,
  altitude: number,
  side: 'E' | 'O',
  summer = summerTimeOn(date),
  // Where the rule goes: the Sun's place as the calendar gives it on the date.
  sun: Equatorial = sunOfDay(dayIndex(date.month, date.day)),
) {
  const latitude = toRadians(place.latitude);
  const h = hourAngle(target.declination, latitude, altitude, side);
  if (h === undefined) return undefined;
  const rete = reteTurnFor(target, h);
  const sunHourAngle = hourAngleOnRete(sun, rete);
  const solar = solarTimeOnRule(ruleTurnOver(sunHourAngle), sunHourAngle);
  const table = tableMinutes(place, date.month, date.day, summer);
  return { solar, table, clock: clockMinutes(wholeMinutes(solar), table) };
}

describe('directions of the parts', () => {
  it('turns the rete clockwise as time passes, by the sidereal angle', () => {
    const sun = sunOfDay(dayIndex(4, 16));

    for (const h of [-90, -30, 0, 45, 170]) {
      const turn = reteTurnFor(sun, h * DEG);
      // Right ascension plus hour angle is the sidereal angle, and the rete turns by minus it.
      expect(wrapHalf(turn + sun.rightAscension + h * DEG)).toBeCloseTo(0, 12);
      expect(hourAngleOnRete(sun, turn)).toBeCloseTo(h * DEG, 12);
    }
  });

  it('agrees with the sidereal angle of the clock within the Sun of the calendar', () => {
    const place = town('porto');
    const instant = clockToUtc({ year: 2027, month: 4, day: 16 }, 11, place.timeZone);
    const { date, solarHours } = momentAt(instant, place);
    const turns = turnsAt(dayIndex(date.month, date.day), solarHours, toRadians(place.latitude));

    const difference = wrapHalf(turns.rete + siderealAngle(instant, toRadians(place.longitude)));

    expect(Math.abs(toDegrees(difference))).toBeLessThan(0.5);
  });

  it.each([
    [12, 90],
    [18, 0],
    [6, 180],
    [0, 270],
    [15, 45],
  ])('puts the right end of the rule on %i h at %i degrees', (hours, turn) => {
    expect(toDegrees(ruleTurnFor(hours))).toBeCloseTo(turn, 9);
  });

  it('reads the end of the rule that is on the side of the Sun', () => {
    const morning = -40 * DEG;
    const turn = ruleTurnOver(morning);

    expect(solarTimeOnRule(turn, morning)).toBeCloseTo(12 - 40 / 15, 9);
    // The same edge turned half a turn: the other end is now over the Sun.
    expect(solarTimeOnRule(turn + Math.PI, morning)).toBeCloseTo(12 - 40 / 15, 9);
    // Left a little off the Sun, the near end is read.
    expect(solarTimeOnRule(turn - 15 * DEG, morning)).toBeCloseTo(13 - 40 / 15, 9);
  });

  it.each([
    [0, 0],
    [40, 40],
    [90, 90],
    [140, 40],
    [220, 40],
    [320, 40],
  ])('reads at %i degrees of the alidade an altitude of %i', (turn, altitude) => {
    expect(toDegrees(altitudeOnBack(turn * DEG))).toBeCloseTo(altitude, 9);
  });

  it('puts the pinhole end on an altitude, or on a date with dates running anticlockwise', () => {
    expect(toDegrees(alidadeTurnForAltitude(39.5 * DEG))).toBeCloseTo(39.5, 9);
    expect(toDegrees(alidadeTurnForLongitude(0))).toBeCloseTo(90, 9);
    expect(toDegrees(alidadeTurnForLongitude(30 * DEG))).toBeCloseTo(120, 9);
  });

  it('reads at a point of the plate the altitude of the sky there', () => {
    let largest = 0;
    for (const latitude of [32.65, 37.02, 41.15]) {
      for (let altitude = 0; altitude <= 80; altitude += 5) {
        for (let azimuth = -170; azimuth <= 170; azimuth += 10) {
          const sky = horizontalToHourAngle(altitude * DEG, azimuth * DEG, latitude * DEG);
          const read = altitudeAt(pointAt(sky.hourAngle, sky.declination), latitude * DEG);
          largest = Math.max(largest, Math.abs(toDegrees(read) - altitude));
        }
      }
    }
    expect(largest).toBeLessThan(0.01);
  });

  it('tells east from west and says when a place is below the horizon', () => {
    const sun = sunOfDay(dayIndex(6, 21));
    const latitude = 41.15 * DEG;

    expect(onPlate(sun, reteTurnFor(sun, -60 * DEG), latitude).side).toBe('E');
    expect(onPlate(sun, reteTurnFor(sun, 60 * DEG), latitude).side).toBe('O');
    expect(onPlate(sun, reteTurnFor(sun, Math.PI), latitude).altitude).toBeLessThan(0);
  });
});

describe('calendar, zodiac and table', () => {
  it.each([
    [5, 1, 1, 11],
    [8, 11, 4, 19],
    [2, 4, 10, 16],
    [6, 21, 3, 0],
    [9, 22, 6, 0],
  ])('gives on %i/%i sign %i and degree %i', (month, day, sign, degree) => {
    expect(zodiacPlace(CALENDAR[dayIndex(month, day)].longitude)).toEqual({ sign, degree });
  });

  it('rounds a degree of 29.5 or more to the next sign, and the end of Peixes to Carneiro', () => {
    expect(zodiacPlace(29.4 * DEG)).toEqual({ sign: 0, degree: 29 });
    expect(zodiacPlace(29.6 * DEG)).toEqual({ sign: 1, degree: 0 });
    expect(zodiacPlace(359.6 * DEG)).toEqual({ sign: 0, degree: 0 });
  });

  it('gives 29 February the place of 28 February', () => {
    expect(dayIndex(2, 29)).toBe(dayIndex(2, 28));
    expect(dayIndex(1, 1)).toBe(0);
    expect(dayIndex(12, 31)).toBe(364);
  });

  it('knows the two days of 2027 on which the clocks change', () => {
    const on = (month: number, day: number) => summerTimeOn({ year: 2027, month, day });

    expect([on(3, 27), on(3, 28), on(10, 30), on(10, 31)]).toEqual([false, true, true, false]);
  });

  it('takes the value of the table in the time that the clocks are on', () => {
    const porto = town('porto');

    expect(tableMinutes(porto, 3, 27, false)).toBe(40);
    expect(tableMinutes(porto, 3, 28, true)).toBe(100);
    expect(tableMinutes(porto, 8, 11, true)).toBe(100);
    // 30 March 2030 is before the change, and its nearest column, 1 April, is in summer time.
    expect(summerTimeOn({ year: 2030, month: 3, day: 30 })).toBe(false);
    expect(tableMinutes(porto, 3, 30, false)).toBe(tableMinutes(porto, 4, 1, true) - 60);
  });

  it('adds the two values as they are shown, past midnight', () => {
    expect(hm(clockMinutes(minutesOf('22:50'), minutesOf('1:41')))).toBe('0:31');
    expect(hm(clockMinutes(wholeMinutes(23.9999), 0))).toBe('0:00');
  });
});

describe('worked examples of the method, by the Sun', () => {
  it.each([
    ['porto', 2, 4, 'E', 16.5, 10, 16, '8:40', '0:48', '9:28'],
    ['porto', 6, 21, 'O', 38.5, 3, 0, '15:54', '1:36', '17:30'],
    ['faro', 4, 20, 'E', 36.5, 1, 1, '8:28', '1:30', '9:58'],
    ['faro', 10, 15, 'O', 26, 6, 22, '15:12', '1:17', '16:29'],
    ['funchal', 7, 20, 'E', 39, 3, 28, '8:16', '2:14', '10:30'],
    ['funchal', 12, 10, 'O', 20, 8, 19, '14:58', '1:01', '15:59'],
    ['ponta-delgada', 9, 22, 'E', 22.5, 6, 0, '7:56', '1:36', '9:32'],
    ['ponta-delgada', 3, 29, 'O', 34.5, 0, 9, '15:12', '1:48', '17:00'],
    ['porto', 3, 27, 'E', 41.5, 0, 7, '9:48', '0:40', '10:28'],
    ['porto', 3, 28, 'E', 33, 0, 8, '8:50', '1:40', '10:30'],
    ['porto', 8, 11, 'O', 39.5, 4, 19, '15:21', '1:40', '17:01'],
  ] as const)(
    '%s on %i/%i, side %s',
    (slug, month, day, side, altitude, sign, degree, solar, table, clock) => {
      const zodiac = eclipticToEquatorial((sign * 30 + degree) * DEG);

      const date = { year: 2027, month, day };

      // The reader puts the rule on the same point of the ecliptic, at its whole degree.
      const read = follow(town(slug), date, zodiac, altitude * DEG, side, undefined, zodiac)!;

      expect(Math.abs(apart(wholeMinutes(read.solar), minutesOf(solar)))).toBeLessThanOrEqual(1);
      expect(hm(read.table)).toBe(table);
      expect(Math.abs(apart(read.clock, minutesOf(clock)))).toBeLessThanOrEqual(1);
    },
  );

  it('has no answer 17 minutes before noon on 21 December at Porto with 25.5 degrees', () => {
    const zodiac = eclipticToEquatorial(270 * DEG);

    expect(hourAngleAtAltitude(zodiac.declination, 41.1485 * DEG, 25.5 * DEG)).toBeUndefined();
    expect(hourQuality(zodiac, 41.1485 * DEG, 25.3 * DEG)).toBe('poor');
  });
});

describe('worked examples of the method, by a star', () => {
  const stars = (starData as unknown as StarCatalogue).stars;
  const star = (id: number): Equatorial => {
    const found = stars.find((s) => s.id === id)!;
    return {
      rightAscension: found.rightAscension * DEG,
      declination: found.declination * DEG,
    };
  };

  it.each([
    ['porto', 1, 15, 21421, 'E', 58.5, '19:18', '20:02'],
    ['funchal', 3, 12, 24608, 'O', 64.5, '19:42', '21:00'],
    ['faro', 5, 14, 69673, 'E', 60, '21:01', '22:29'],
    ['ponta-delgada', 6, 12, 91262, 'E', 44.5, '21:17', '22:59'],
    ['ponta-delgada', 11, 15, 24608, 'E', 32, '20:34', '21:01'],
    // Past midnight, with the date of the evening.
    ['porto', 7, 15, 69673, 'O', 32.5, '22:50', '0:31'],
    // The night the clocks change.
    ['ponta-delgada', 10, 30, 24608, 'E', 46.5, '23:05', '0:32'],
  ] as const)('%s on %i/%i, star %i', (slug, month, day, id, side, altitude, solar, clock) => {
    const read = follow(town(slug), { year: 2027, month, day }, star(id), altitude * DEG, side)!;

    expect(Math.abs(apart(wholeMinutes(read.solar), minutesOf(solar)))).toBeLessThanOrEqual(2);
    expect(Math.abs(apart(read.clock, minutesOf(clock)))).toBeLessThanOrEqual(2);
  });
});

/** The altitude of a body as the reader would measure it: from the centre, with refraction. */
function measured(body: Body, time: AstroTime, observer: Observer) {
  const equator = Equator(body, time, observer, true, true);
  const sky = Horizon(time, observer, equator.ra, equator.dec, 'normal');
  return { altitude: sky.altitude * DEG, side: sky.azimuth < 180 ? 'E' : 'O' } as const;
}

const PLACES = ['porto', 'melgaco', 'faro', 'funchal', 'ponta-delgada', 'corvo'];

describe('the whole method against astronomy-engine, by the Sun', () => {
  // Every third day of 2027, and the days on which the clocks change.
  const days = [
    ...Array.from({ length: 122 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i * 3))),
    new Date(Date.UTC(2027, 2, 28)),
    new Date(Date.UTC(2027, 9, 31)),
  ];

  it.each(PLACES)('is within 4 minutes in good hours and 5 in fair ones at %s', (slug) => {
    const place = town(slug);
    const observer = new Observer(place.latitude, place.longitude, 0);
    const worst = { good: 0, fair: 0 };
    const tried = { E: 0, O: 0 };

    for (const at of days) {
      const date = { year: 2027, month: at.getUTCMonth() + 1, day: at.getUTCDate() };
      for (let clock = 6 * 60; clock <= 21 * 60; clock += 40) {
        const instant = clockToUtc(date, clock / 60, place.timeZone);
        const sky = measured(Body.Sun, MakeTime(instant), observer);
        if (sky.altitude < 5 * DEG) continue;
        const sun = sunOfDay(dayIndex(date.month, date.day));
        const quality = hourQuality(sun, toRadians(place.latitude), sky.altitude);
        if (quality === 'poor') continue;

        const read = follow(place, date, sun, sky.altitude, sky.side);

        expect(read, `${slug} ${date.month}/${date.day} ${clock}`).toBeDefined();
        const error = Math.abs(apart(read!.clock, clock));
        worst[quality] = Math.max(worst[quality], error);
        tried[sky.side]++;
      }
    }

    expect(tried.E).toBeGreaterThan(100);
    expect(tried.O).toBeGreaterThan(100);
    expect(worst.good).toBeLessThanOrEqual(4);
    expect(worst.fair).toBeLessThanOrEqual(5);
  });
});

describe('the whole method against astronomy-engine, by a star', () => {
  // J2000 positions from the Hipparcos catalogue, given to astronomy-engine, against the
  // positions of data/stars.json that the rete is drawn from.
  const STARS = [
    { id: 91262, hours: 18.615649, degrees: 38.783689 }, // Vega
    { id: 69673, hours: 14.261021, degrees: 19.182409 }, // Arcturus
    { id: 24608, hours: 5.278155, degrees: 45.997991 }, // Capella
    { id: 21421, hours: 4.598677, degrees: 16.509302 }, // Aldebaran
  ];
  const rete = (starData as unknown as StarCatalogue).stars;

  it.each(PLACES)('is within 6 minutes before midnight and 7 after at %s', (slug) => {
    const place = town(slug);
    const latitude = toRadians(place.latitude);
    const observer = new Observer(place.latitude, place.longitude, 0);
    const worst = { before: 0, after: 0 };
    const tried = { E: 0, O: 0, after: 0 };
    // Every ninth evening of 2027, and both nights on which the clocks change.
    const evenings = [
      ...Array.from({ length: 41 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i * 9))),
      new Date(Date.UTC(2027, 2, 27)),
      new Date(Date.UTC(2027, 9, 30)),
    ];

    for (const { id, hours, degrees } of STARS) {
      DefineStar(Body.Star1, hours, degrees, 1000);
      const found = rete.find((s) => s.id === id)!;
      const sky = {
        rightAscension: found.rightAscension * DEG,
        declination: found.declination * DEG,
      };
      for (const at of evenings) {
        const evening = { year: 2027, month: at.getUTCMonth() + 1, day: at.getUTCDate() };
        for (let clock = 20 * 60; clock <= 28 * 60; clock += 60) {
          const after = clock >= 1440;
          const next = new Date(Date.UTC(2027, evening.month - 1, evening.day + 1));
          const on = after
            ? { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() }
            : evening;
          const instant = clockToUtc(on, (clock % 1440) / 60, place.timeZone);
          const seen = measured(Body.Star1, MakeTime(instant), observer);
          if (seen.altitude < 15 * DEG || seen.altitude > 65 * DEG) continue;
          if (hourQuality(sky, latitude, seen.altitude) !== 'good') continue;
          // The night of a change: the table of the evening holds until the change itself.
          const { summer } = momentAt(instant, place);
          if (after && summer !== summerTimeOn(evening)) continue;

          const read = follow(place, evening, sky, seen.altitude, seen.side, summer);

          if (read === undefined) continue;
          const error = Math.abs(apart(read.clock, clock % 1440));
          const when = after ? 'after' : 'before';
          worst[when] = Math.max(worst[when], error);
          tried[seen.side]++;
          if (after) tried.after++;
        }
      }
    }

    expect(tried.E).toBeGreaterThan(30);
    expect(tried.O).toBeGreaterThan(30);
    expect(tried.after).toBeGreaterThan(30);
    expect(worst.before).toBeLessThanOrEqual(6);
    expect(worst.after).toBeLessThanOrEqual(7);
  });
});

describe('the quality of the hour', () => {
  const porto = 41.1485 * DEG;
  const sun = (month: number, day: number) => sunOfDay(dayIndex(month, day));

  it('is good with the Sun to the east or west, and poor near noon or the horizon', () => {
    expect(hourQuality(sun(6, 21), porto, 40 * DEG)).toBe('good');
    expect(hourQuality(sun(6, 21), porto, 72 * DEG)).toBe('poor');
    expect(hourQuality(sun(6, 21), porto, 4 * DEG)).toBe('poor');
    expect(hourQuality(sun(12, 21), porto, 20 * DEG)).toBe('fair');
  });
});

describe('the astrolabe set to a moment', () => {
  const porto = town('porto');
  const latitude = toRadians(porto.latitude);

  it('uses the date and time of the municipality, not of the device', () => {
    // 23:30 UTC on 31 December is still that day in the Azores, an hour behind.
    const moment = momentAt(new Date('2027-12-31T23:30:00Z'), town('ponta-delgada'));

    expect(moment.date).toEqual({ year: 2027, month: 12, day: 31 });
    expect(moment.summer).toBe(false);
    expect(momentAt(new Date('2027-07-01T00:30:00Z'), porto)).toMatchObject({
      date: { year: 2027, month: 7, day: 1 },
      summer: true,
    });
  });

  it('puts the rule on the Sun and the alidade on its altitude', () => {
    const day = dayIndex(4, 16);
    const turns = turnsAt(day, 9.5, latitude);
    const sun = onPlate(sunOfDay(day), turns.rete, latitude);

    expect(solarTimeOnRule(turns.rule, sun.hourAngle)).toBeCloseTo(9.5, 9);
    expect(sun.side).toBe('E');
    expect(altitudeOnBack(turns.alidade)).toBeCloseTo(sun.altitude, 9);
  });

  it('lays the alidade on the date when the Sun is down', () => {
    const day = dayIndex(4, 16);
    const turns = turnsAt(day, 1, latitude);

    expect(onPlate(sunOfDay(day), turns.rete, latitude).altitude).toBeLessThan(0);
    expect(turns.alidade).toBeCloseTo(alidadeTurnForLongitude(CALENDAR[day].longitude), 9);
  });
});
