import municipalities from '../astrolabe/data/municipalities.json';
import { DEGREE } from '../astrolabe/constants';
import { SIGN_NAMES } from '../astrolabe/data/names';
import type { Municipality } from '../astrolabe/data/types';
import { CARD_RETE_SUN_LIMIT } from '../astrolabe/data/page-text';
import { LESSONS, buildLesson, type Step } from './lessons';
import { plateAnswers, sunExample } from './lesson-answers';
import { hourAngleAtAltitude, reteTurnFor, sunOfDay } from '../astrolabe/readings';
import { formatTime } from '../astrolabe/time-table';

const ALL = municipalities as Municipality[];
const named = (slug: string): Municipality => ALL.find((each) => each.slug === slug)!;
const PLACES = ['porto', 'faro', 'funchal', 'ponta-delgada', 'santa-cruz-das-flores'];

const check = (step: Step, answer: Record<string, string>, turns = step.scene.turns) =>
  step.practice.check(answer, turns);

describe('lessons', () => {
  it('has six on the path, of which the first and third open', () => {
    expect(LESSONS.map(({ ready }) => ready)).toEqual([true, false, true, false, false, false]);
  });

  describe.each(PLACES)('in %s', (slug) => {
    const municipality = named(slug);

    it('accepts the answers of lesson 1', () => {
      const { steps } = buildLesson(1, municipality);
      const answers = plateAnswers(municipality);
      const given: Record<string, string>[] = [
        { side: 'E, à esquerda' },
        { altitude: '90' },
        { altitude: String(answers.latitude) },
        { longest: String(answers.longestNoon), shortest: String(answers.shortestNoon) },
        { top: '12:00', tick: '5' },
        { sign: SIGN_NAMES[answers.firstOfMay.sign], degree: String(answers.firstOfMay.degree) },
      ];

      expect(steps).toHaveLength(6);
      expect(steps.map((step, i) => check(step, given[i]).right)).toEqual(Array(6).fill(true));
      expect(steps.map((step) => check(step, {}).right)).toEqual(Array(6).fill(false));
    });

    it('accepts the answers of lesson 3, with what the reader is told to set', () => {
      const { steps } = buildLesson(3, municipality);
      const example = sunExample(municipality);

      expect(steps).toHaveLength(5);
      expect(check(steps[0], { altitude: String(example.altitude).replace('.', ',') }).right).toBe(
        true,
      );
      expect(
        check(steps[1], {
          sign: SIGN_NAMES[example.zodiac.sign],
          degree: String(example.zodiac.degree),
        }).right,
      ).toBe(true);
      expect(check(steps[2], {}, { ...steps[2].scene.turns, rete: example.rete }).right).toBe(true);
      expect(check(steps[3], { time: formatTime(example.solarMinutes) }).right).toBe(true);
      expect(check(steps[4], { time: formatTime(example.clockMinutes) }).right).toBe(true);
    });
  });

  it('shows with its format hints no answer of any municipality', () => {
    for (const municipality of ALL) {
      const lessons = [buildLesson(1, municipality), buildLesson(3, municipality)];
      for (const step of lessons.flatMap(({ steps }) => steps)) {
        // Only the fields that are written in have a hint.
        for (const field of step.practice.fields.filter(({ options }) => !options)) {
          const unreadable = Object.fromEntries(
            step.practice.fields.map((each) => [each.id, each.options?.[0] ?? '?']),
          );
          const hint = /assim: (.+)\.$/.exec(check(step, unreadable).message)?.[1];
          if (!hint) continue;

          const followed = Object.fromEntries(step.practice.fields.map(({ id }) => [id, '']));
          followed[field.id] = hint;
          const feedback = check(step, followed);
          // Neither right by itself, nor taken as one of the two numbers of the answer.
          expect(feedback.right, municipality.slug).toBe(false);
          expect(feedback.invalid ?? [field.id], `${municipality.slug} ${hint}`).toContain(
            field.id,
          );
        }
      }
    }
  });

  describe('lesson 1', () => {
    const { steps } = buildLesson(1, named('porto'));
    const { latitude, longestNoon, shortestNoon } = plateAnswers(named('porto'));

    it('gives two degrees where the plate cannot be read closer', () => {
      expect(check(steps[2], { altitude: String(latitude + 2) }).right).toBe(true);
      expect(check(steps[2], { altitude: String(latitude - 3) }).right).toBe(false);
      const noon = (by: number) => ({
        longest: String(longestNoon + by),
        shortest: String(shortestNoon - by),
      });
      expect(check(steps[3], noon(2)).right).toBe(true);
      expect(check(steps[3], noon(3)).right).toBe(false);
    });

    it('takes only 90 for the zenith', () => {
      expect(check(steps[1], { altitude: '90' }).right).toBe(true);
      expect(check(steps[1], { altitude: '89' }).right).toBe(false);
      expect(check(steps[1], { altitude: '89,5' }).right).toBe(false);
    });
  });

  describe('lesson 3', () => {
    const { steps, before, improve } = buildLesson(3, named('porto'));
    const example = sunExample(named('porto'));

    it('measures once first, and twice as an improvement', () => {
      expect(before.join(' ')).not.toContain('Mede outra vez');
      expect(JSON.stringify(steps)).not.toContain('Mede outra vez');
      expect(improve?.text).toContain('Mede outra vez, ao contrário.');
    });

    it('keeps the card rete notice where the PDF has it', () => {
      expect(CARD_RETE_SUN_LIMIT).toContain('17 de novembro a 25 de janeiro');
    });

    it('never asks for a look at the Sun', () => {
      const all = JSON.stringify(steps) + before.join(' ') + improve!.text;

      expect(all).not.toMatch(/olha (para o Sol|pelas miras|pela alidade)/i);
    });

    it('says which side is wrong', () => {
      const sun = sunOfDay(example.day);
      const latitude = named('porto').latitude * DEGREE;
      const hourAngle = hourAngleAtAltitude(sun.declination, latitude, example.altitude * DEGREE)!;
      const morning = { ...steps[2].scene.turns, rete: reteTurnFor(sun, -hourAngle) };

      const wrongSide = check(steps[2], {}, morning);

      expect(wrongSide.right).toBe(false);
      expect(wrongSide.message).toContain('lado');
    });

    it('is not satisfied by the rete as the step leaves it', () => {
      expect(check(steps[2], {}).right).toBe(false);
    });

    it('gives a tolerance of one degree and of five minutes', () => {
      expect(check(steps[0], { altitude: String(example.altitude + 1) }).right).toBe(true);
      expect(check(steps[0], { altitude: String(example.altitude + 1.5) }).right).toBe(false);
      expect(check(steps[3], { time: formatTime(example.solarMinutes + 5) }).right).toBe(true);
      expect(check(steps[3], { time: formatTime(example.solarMinutes + 6) }).right).toBe(false);
    });

    it('asks again for what it cannot read', () => {
      expect(check(steps[3], { time: 'à tarde' }).message).toBe('Escreve a resposta assim: 8:05.');
    });

    it('puts the parts where the shown answers say', () => {
      for (const step of steps.slice(0, 4)) expect(step.practice.solution).toBeDefined();
      expect(steps[0].practice.solution!.alidade).toBeCloseTo(example.altitude * DEGREE, 10);
    });
  });
});
