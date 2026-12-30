// The numbers of lessons 1 and 3 for a municipality, and the judging of what the reader answers
// (docs/lessons-method.md, sections 1, 3, 6 and 7). Everything comes from readings.ts.

import { DEGREE, OBLIQUITY, toDegrees, toRadians } from '../astrolabe/constants';
import type { Municipality } from '../astrolabe/data/types';
import {
  calendarDay,
  clockMinutes,
  dayIndex,
  hourAngleAtAltitude,
  momentAt,
  reteTurnFor,
  ruleTurnFor,
  ruleTurnOver,
  solarTimeOnRule,
  summerTimeOn,
  sunOfDay,
  tableMinutes,
  wholeMinutes,
  zodiacPlace,
  type ZodiacPlace,
} from '../astrolabe/readings';

/** The date and solar time of the example of lesson 3, those of page 9 of the PDF. */
export const EXAMPLE_DATE = { year: 2027, month: 8, day: 11 };
const EXAMPLE_SOLAR_HOURS = 15 + 20 / 60;

export interface SunExample {
  day: number;
  /** Degrees, to the half degree: what the reader can read on the back. */
  altitude: number;
  zodiac: ZodiacPlace;
  /** The turn of the rete that puts the Sun on the curve of `altitude`, in the afternoon. */
  rete: number;
  rule: number;
  solarMinutes: number;
  table: number;
  clockMinutes: number;
}

/** Lesson 3 followed step by step, with the readings rounded as the reader would round them. */
export function sunExample(municipality: Municipality): SunExample {
  const latitude = toRadians(municipality.latitude);
  const day = dayIndex(EXAMPLE_DATE.month, EXAMPLE_DATE.day);
  const sun = sunOfDay(day);
  const hourAngle = (EXAMPLE_SOLAR_HOURS - 12) * 15 * DEGREE;
  const height =
    Math.sin(latitude) * Math.sin(sun.declination) +
    Math.cos(latitude) * Math.cos(sun.declination) * Math.cos(hourAngle);
  const altitude = Math.round(toDegrees(Math.asin(height)) * 2) / 2;

  // Where the reader brings the Sun's place: on the curve, on the west side.
  const onCurve = hourAngleAtAltitude(sun.declination, latitude, altitude * DEGREE)!;
  const rule = ruleTurnOver(onCurve);
  const solarMinutes = wholeMinutes(solarTimeOnRule(rule, onCurve));
  const table = tableMinutes(
    municipality,
    EXAMPLE_DATE.month,
    EXAMPLE_DATE.day,
    summerTimeOn(EXAMPLE_DATE),
  );
  return {
    day,
    altitude,
    zodiac: zodiacPlace(calendarDay(day).longitude),
    rete: reteTurnFor(sun, onCurve),
    rule,
    solarMinutes,
    table,
    clockMinutes: clockMinutes(solarMinutes, table),
  };
}

export interface PlateAnswers {
  latitude: number;
  /** Altitude of the Sun at solar noon on the longest and on the shortest day, in degrees. */
  longestNoon: number;
  shortestNoon: number;
  /** The Sun's place on 1 May. */
  firstOfMay: ZodiacPlace;
  firstOfMayDay: number;
}

/** The answers of lesson 1, to the whole degree. */
export function plateAnswers({ latitude }: Pick<Municipality, 'latitude'>): PlateAnswers {
  const obliquity = toDegrees(OBLIQUITY);
  const day = dayIndex(5, 1);
  return {
    latitude: Math.round(latitude),
    longestNoon: Math.round(90 - latitude + obliquity),
    shortestNoon: Math.round(90 - latitude - obliquity),
    firstOfMay: zodiacPlace(calendarDay(day).longitude),
    firstOfMayDay: day,
  };
}

/** The hours in which the reader is told not to measure, by the clock, in minutes. */
export function noMeasureHours(municipality: Municipality, instant: Date) {
  const { date } = momentAt(instant, municipality);
  // The season of the day, not of the instant: before the clocks change at night, the hours are
  // already those of the new season.
  const noon = 12 * 60 + tableMinutes(municipality, date.month, date.day, summerTimeOn(date));
  // Two hours and a half from November to January, two hours in the other months.
  const margin = date.month >= 11 || date.month === 1 ? 150 : 120;
  return { noon, from: noon - margin, to: noon + margin };
}

// Judging an answer

/** A number as people type it, such as `39,5°`. */
export function parseNumber(written: string): number | undefined {
  const value = written.trim().replace('°', '').replace(',', '.').trim();
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : undefined;
}

/** A time such as `15:21`, `15h21` or `15.21`, in minutes. */
export function parseTime(written: string): number | undefined {
  const found = /^\s*(\d{1,2})\s*[:h.]\s*(\d{2})\s*$/i.exec(written);
  if (!found) return undefined;
  const [hours, minutes] = [Number(found[1]), Number(found[2])];
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
}

/** How far apart two times of day are, in minutes. */
export function minutesApart(a: number, b: number): number {
  const difference = Math.abs(a - b) % 1440;
  return Math.min(difference, 1440 - difference);
}

export interface Mistake {
  /** What the reader reads after making it, in minutes. */
  reading: number;
  help: string;
}

const NAMED_WITHIN = 8;
const NAMED_BEYOND = 15;

/**
 * The help for a wrong time: a mistake is named only when the answer is within 8 minutes of what
 * it gives, and that is more than 15 minutes from the right one. When two fit, none is named.
 */
export function namedMistake(
  answer: number,
  right: number,
  mistakes: readonly Mistake[],
): string | 'several' | undefined {
  const fitting = mistakes.filter(
    ({ reading }) =>
      minutesApart(answer, reading) <= NAMED_WITHIN && minutesApart(reading, right) > NAMED_BEYOND,
  );
  const helps = new Set(fitting.map(({ help }) => help));
  if (helps.size > 1) return 'several';
  return fitting[0]?.help;
}

const WRONG_SIDE =
  'Quase! Puseste o Sol do lado E, mas neste exemplo já é de tarde. Experimenta o lado O.';
const WRONG_END = 'Leste a outra ponta da régua. Usa a que está em cima do lugar do Sol.';
const WRONG_CURVE = 'Vê outra vez a curva: as curvas vão de 5 em 5 graus.';
const NO_TABLE = 'Essa é a hora solar. Falta somar o valor da tabela.';
const SUMMER_AGAIN = 'A tabela já inclui a hora de verão. Não somes mais uma hora.';

/** The usual mistakes on the way to the solar time of the example. */
export function solarMistakes(municipality: Municipality, example: SunExample): Mistake[] {
  const latitude = toRadians(municipality.latitude);
  const { declination } = sunOfDay(example.day);
  const curves = [-5, 5, 10].flatMap((off) => {
    const hourAngle = hourAngleAtAltitude(declination, latitude, (example.altitude + off) * DEGREE);
    if (hourAngle === undefined) return [];
    return [
      {
        reading: wholeMinutes(solarTimeOnRule(ruleTurnOver(hourAngle), hourAngle)),
        help: WRONG_CURVE,
      },
    ];
  });
  return [
    { reading: 1440 - example.solarMinutes, help: WRONG_SIDE },
    { reading: (example.solarMinutes + 720) % 1440, help: WRONG_END },
    ...curves,
  ];
}

/** The usual mistakes on the way from the solar time to the clock. */
export function clockMistakes(example: SunExample): Mistake[] {
  return [
    { reading: example.solarMinutes, help: NO_TABLE },
    { reading: (example.clockMinutes + 60) % 1440, help: SUMMER_AGAIN },
    { reading: (example.clockMinutes + 720) % 1440, help: WRONG_END },
    { reading: (1440 - example.solarMinutes + example.table) % 1440, help: WRONG_SIDE },
  ];
}

/** The turn of the rule that lies on 12, before the reader moves it. */
export const RULE_AT_NOON = ruleTurnFor(12);
