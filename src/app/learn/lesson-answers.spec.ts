import { Body, Observer, SearchHourAngle } from 'astronomy-engine';

import municipalities from '../astrolabe/data/municipalities.json';
import type { Municipality } from '../astrolabe/data/types';
import {
  minutesApart,
  namedMistake,
  noMeasureHours,
  parseNumber,
  parseTime,
  plateAnswers,
  solarMistakes,
  clockMistakes,
  sunExample,
} from './lesson-answers';

const ALL = municipalities as Municipality[];
const named = (slug: string): Municipality => ALL.find((each) => each.slug === slug)!;

/** The clock of the municipality when the Sun is 3 h 20 min past the meridian on 11 August. */
function sky(municipality: Municipality) {
  const observer = new Observer(municipality.latitude, municipality.longitude, 0);
  const found = SearchHourAngle(Body.Sun, observer, 3 + 20 / 60, new Date('2027-08-11T06:00:00Z'));
  const [hours, minutes] = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: municipality.timeZone,
  })
    .format(found.time.date)
    .split(':')
    .map(Number);
  return { altitude: found.hor.altitude, clock: hours * 60 + minutes };
}

describe('answers of the lessons', () => {
  it('gives the example of the method for Porto', () => {
    const example = sunExample(named('porto'));

    expect(example.altitude).toBe(39.5);
    expect(example.zodiac).toEqual({ sign: 4, degree: 19 });
    expect(example.solarMinutes).toBe(15 * 60 + 21);
    expect(example.table).toBe(100);
    expect(example.clockMinutes).toBe(17 * 60 + 1);
  });

  it.each(['porto', 'faro', 'funchal', 'ponta-delgada', 'santa-cruz-das-flores', 'braganca'])(
    'agrees with the sky of %s',
    (slug) => {
      const municipality = named(slug);
      const example = sunExample(municipality);
      const real = sky(municipality);

      expect(Math.abs(example.altitude - real.altitude)).toBeLessThanOrEqual(0.5);
      // The tolerance of the method with the Sun.
      expect(minutesApart(example.clockMinutes, real.clock)).toBeLessThanOrEqual(5);
    },
  );

  it('has an answer for every municipality', () => {
    for (const municipality of ALL) {
      const example = sunExample(municipality);

      expect(
        minutesApart(example.solarMinutes, 15 * 60 + 20),
        municipality.slug,
      ).toBeLessThanOrEqual(5);
    }
  });

  it.each([
    ['porto', 72, 25],
    ['faro', 76, 30],
    ['funchal', 81, 34],
    ['ponta-delgada', 76, 29],
  ])('knows the Sun at noon in %s', (slug, longest, shortest) => {
    const answers = plateAnswers(named(slug));

    expect([answers.longestNoon, answers.shortestNoon]).toEqual([longest, shortest]);
  });

  it('knows the Sun on 1 May', () => {
    expect(plateAnswers(named('porto')).firstOfMay).toEqual({ sign: 1, degree: 11 });
  });

  it('keeps two hours from noon, and two and a half from November to January', () => {
    const porto = named('porto');
    const summer = noMeasureHours(porto, new Date('2027-08-11T12:00:00Z'));
    const winter = noMeasureHours(porto, new Date('2027-12-20T12:00:00Z'));

    expect(summer).toEqual({ noon: 13 * 60 + 40, from: 11 * 60 + 40, to: 15 * 60 + 40 });
    expect(winter.to - winter.noon).toBe(150);
    expect(winter.noon - winter.from).toBe(150);
  });

  // The clocks change in the night of 27 to 28 March and of 30 to 31 October 2027.
  it.each([
    ['porto', '2027-03-27T12:00:00Z', '2027-03-28T00:30:00Z', 60],
    ['porto', '2027-10-30T12:00:00Z', '2027-10-30T23:30:00Z', -60],
    // The Azores move at their midnight, so 28 March starts at 01:00 there.
    ['ponta-delgada', '2027-03-27T12:00:00Z', '2027-03-28T01:30:00Z', 60],
    ['ponta-delgada', '2027-10-30T12:00:00Z', '2027-10-31T00:30:00Z', -60],
  ])('has in %s the noon of the day, from its first hour after %s', (slug, before, early, jump) => {
    const noon = (instant: string | Date) => noMeasureHours(named(slug), new Date(instant)).noon;
    // Midday of the day of the change, when the clocks have certainly moved.
    const midday = new Date(new Date(before).getTime() + 24 * 3_600_000);

    expect(noon(early)).toBe(noon(midday));
    expect(noon(midday) - noon(before)).toBe(jump);
  });

  it('puts the noon of Porto at 13:40 on 28 March at half past midnight', () => {
    expect(noMeasureHours(named('porto'), new Date('2027-03-28T00:30:00Z')).noon).toBe(820);
  });

  it('has the noon of the Azores and Madeira in their own time', () => {
    const at = new Date('2027-08-11T12:00:00Z');

    for (const slug of ['ponta-delgada', 'funchal']) {
      const { noon } = noMeasureHours(named(slug), at);

      expect(noon).toBeGreaterThan(13 * 60);
      expect(noon).toBeLessThan(14 * 60 + 20);
    }
  });

  it.each([
    ['39,5', 39.5],
    [' 39.5° ', 39.5],
    ['90', 90],
    ['', undefined],
    ['-3', undefined],
    ['alto', undefined],
  ])('reads the number in "%s"', (written, value) => {
    expect(parseNumber(written)).toBe(value);
  });

  it.each([
    ['15:21', 921],
    ['15h21', 921],
    [' 9.05 ', 545],
    ['25:00', undefined],
    ['15:70', undefined],
    ['1521', undefined],
  ])('reads the time in "%s"', (written, minutes) => {
    expect(parseTime(written)).toBe(minutes);
  });

  describe('usual mistakes, on the example of Porto', () => {
    const porto = named('porto');
    const example = sunExample(porto);
    const solar = (written: string) =>
      namedMistake(parseTime(written)!, example.solarMinutes, solarMistakes(porto, example));
    const clock = (written: string) =>
      namedMistake(parseTime(written)!, example.clockMinutes, clockMistakes(example));

    it.each([
      ['8:39', /lado E/],
      ['3:21', /outra ponta da régua/],
      ['14:53', /curva/],
      ['14:24', /curva/],
    ])('names the one that gives the solar time %s', (written, help) => {
      expect(solar(written)).toMatch(help);
    });

    it.each([
      ['15:21', /Falta somar/],
      ['18:01', /hora de verão/],
      ['5:01', /outra ponta/],
      ['10:19', /lado E/],
    ])('names the one that gives the clock %s', (written, help) => {
      expect(clock(written)).toMatch(help);
    });

    it('names none far from them all', () => {
      expect(solar('12:00')).toBeUndefined();
    });

    it('names none when two fit', () => {
      expect(
        namedMistake(600, 900, [
          { reading: 598, help: 'a' },
          { reading: 603, help: 'b' },
        ]),
      ).toBe('several');
    });

    it('names none too close to the right answer', () => {
      expect(namedMistake(605, 600, [{ reading: 610, help: 'a' }])).toBeUndefined();
    });
  });
});
