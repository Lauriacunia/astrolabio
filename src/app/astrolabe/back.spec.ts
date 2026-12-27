import { buildBack } from './back';
import { DEGREE, toDegrees } from './constants';
import { MONTH_NAMES, SIGN_NAMES } from './data/names';
import { SUN_WARNING } from './data/page-text';
import { boxCorners } from './label-placement';
import {
  flatten,
  type GroupPrimitive,
  type LinePrimitive,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import type { Point } from './projection';
import { distance, textBoxes } from './testing';

const labels = {
  signs: SIGN_NAMES,
  months: MONTH_NAMES,
  sunWarning: SUN_WARNING,
};
const back = buildBack({ labels });

const part = (name: string): Primitive[] =>
  flatten(back.children.find((c): c is GroupPrimitive => c.kind === 'group' && c.name === name)!);
const lines = (name: string): LinePrimitive[] =>
  part(name).filter((e): e is LinePrimitive => e.kind === 'line');
const texts = (name: string): TextPrimitive[] =>
  part(name).filter((e): e is TextPrimitive => e.kind === 'text');

const radius = ({ x, y }: Point): number => Math.hypot(x, y);
/** Direction from 0° to 360°, anticlockwise from +x. */
const direction = ({ x, y }: Point): number => (Math.atan2(y, x) / DEGREE + 360) % 360;
const near = (a: number, b: number, tolerance = 0.01): boolean =>
  Math.abs(((((a - b) % 360) + 540) % 360) - 180) <= tolerance;

/** Radial lines that start at `from` and are no longer than `longest`. */
const ticks = (name: string, from: number, longest: number): LinePrimitive[] =>
  lines(name).filter(
    (l) => Math.abs(radius(l.from) - from) < 0.001 && distance(l.from, l.to) <= longest + 0.001,
  );

function expectPoint(actual: Point | undefined, x: number, y: number): void {
  expect(actual).toBeDefined();
  expect(Math.abs(actual!.x - x)).toBeLessThanOrEqual(0.01);
  expect(Math.abs(actual!.y - y)).toBeLessThanOrEqual(0.01);
}

describe('altitude scale', () => {
  const scale = ticks('altitude-scale', 85, 3.4);
  const tick = (degrees: number) => scale.find((l) => near(direction(l.from), degrees));

  it('has 181 ticks, in the upper half only', () => {
    expect(scale).toHaveLength(181);
    expect(Math.min(...scale.flatMap((l) => [l.from.y, l.to.y]))).toBeGreaterThanOrEqual(-0.001);
    for (let degrees = 0; degrees <= 180; degrees++) {
      const length = degrees % 10 === 0 ? 3.4 : degrees % 5 === 0 ? 2.2 : 1.2;
      const line = tick(degrees)!;
      expect(radius(line.to) - radius(line.from)).toBeCloseTo(length, 6);
    }
  });

  it('rises from 0° at both ends to 90° at the top', () => {
    expectPoint(tick(0)?.from, 85, 0);
    expectPoint(tick(180)?.from, -85, 0);
    expectPoint(tick(45)?.from, 60.1, 60.1);
    expectPoint(tick(135)?.from, -60.1, 60.1);
    expectPoint(tick(90)?.from, 0, 85);
    const numbers = texts('altitude-scale');
    expect(numbers).toHaveLength(19);
    for (const number of numbers) {
      const at = direction(number.position);
      // −0° and 360° are the same end of the diameter.
      const altitude = near(at, 0) ? 0 : at <= 90.01 ? at : 180 - at;
      expect(Number(number.text)).toBeCloseTo(altitude, 6);
      expect(radius(number.position)).toBeCloseTo(91.7, 6);
    }
  });
});

describe('zodiac scale', () => {
  const scale = ticks('zodiac-scale', 74, 3);

  it('has 360 ticks, with 0° Aries at the top, running anticlockwise', () => {
    expect(scale).toHaveLength(360);
    const tick = (longitude: number) =>
      scale.find((l) => near(direction(l.from), 90 + longitude))?.from;
    expectPoint(tick(0), 0, 74);
    expectPoint(tick(90), -74, 0);
    expectPoint(tick(180), 0, -74);
    expectPoint(tick(270), 74, 0);
  });

  it('separates the signs and numbers 10 and 20 in each', () => {
    const separators = lines('zodiac-scale').filter((l) => distance(l.from, l.to) > 10);
    expect(separators).toHaveLength(12);
    for (const line of separators) {
      expect(radius(line.from)).toBeCloseTo(74, 6);
      expect(radius(line.to)).toBeCloseTo(85, 6);
      expect((direction(line.from) + 0.001) % 30).toBeCloseTo(0.001, 6);
    }
    const numbers = texts('zodiac-scale');
    expect(numbers).toHaveLength(24);
    for (const number of numbers) {
      expect(near(direction(number.position) % 30, Number(number.text))).toBe(true);
    }
  });

  it('puts each name and symbol inside its own sign', () => {
    const names = part('zodiac-scale').flatMap((e) => (e.kind === 'arc-text' ? [e] : []));
    const symbols = part('zodiac-scale').flatMap((e) => (e.kind === 'path' ? [e] : []));
    expect(names.map((n) => n.text)).toEqual(labels.signs);
    expect(symbols).toHaveLength(12);
    names.forEach((name, index) => {
      const sector = (point: Point) => Math.floor(((direction(point) - 90 + 360) % 360) / 30);
      for (const box of textBoxes(name)) {
        for (const corner of boxCorners(box)) expect(sector(corner), name.text).toBe(index);
      }
      for (const command of symbols[index].commands) {
        if (command.type !== 'close') expect(sector(command.to), name.text).toBe(index);
      }
    });
  });
});

describe('calendar scale', () => {
  const days = lines('calendar-scale').filter(
    (l) => Math.abs(radius(l.from) - 74) < 0.001 && distance(l.from, l.to) <= 3.001,
  );
  // The first tick is 1 January.
  const unwrapped = days.map((l) => (direction(l.from) - direction(days[0].from) + 360) % 360);

  it('has 365 ticks in anticlockwise order, with uneven steps', () => {
    expect(days).toHaveLength(365);
    const steps = days.map((_, i) => (unwrapped[(i + 1) % 365] - unwrapped[i] + 360) % 360);
    // 28 February is the 59th day.
    steps.forEach((step, i) => {
      if (i === 58) {
        expect(Math.abs(step - 1.255)).toBeLessThanOrEqual(0.01);
      } else {
        expect(step).toBeGreaterThanOrEqual(0.95 - 0.01);
        expect(step).toBeLessThanOrEqual(1.03 + 0.01);
      }
    });
    expect(steps.reduce((sum, step) => sum + step, 0)).toBeCloseTo(360, 6);
  });

  it('draws the ticks inwards, longer on days 5 and 10', () => {
    let index = 0;
    for (const length of [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]) {
      for (let day = 1; day <= length; day++) {
        const line = days[index++];
        const expected = day % 10 === 0 ? 3 : day % 5 === 0 ? 1.8 : 1;
        expect(radius(line.from) - radius(line.to)).toBeCloseTo(expected, 6);
      }
    }
    expect(texts('calendar-scale').map((t) => t.text)).toEqual(
      Array.from({ length: 12 }, () => ['10', '20']).flat(),
    );
  });

  it('puts a date at the direction of its zodiac degree', () => {
    const zodiac = ticks('zodiac-scale', 74, 3);
    // 1 January is at 280.99°: 0.99° after the tick of 280°.
    const at280 = direction(zodiac.find((l) => near(direction(l.from), 90 + 280))!.from);
    expect(near(direction(days[0].from), at280 + 0.99)).toBe(true);
  });

  it('starts each month halfway between two ticks and names it in the middle', () => {
    const boundaries = lines('calendar-scale').filter((l) => distance(l.from, l.to) > 10);
    expect(boundaries).toHaveLength(12);
    let index = 0;
    const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    lengths.forEach((length, month) => {
      const line = boundaries[month];
      expect(radius(line.from)).toBeCloseTo(74, 6);
      expect(radius(line.to)).toBeCloseTo(62, 6);
      const last = direction(days[(index + 364) % 365].from);
      const first = direction(days[index].from);
      const step = (first - last + 360) % 360;
      expect(near(direction(line.from), last + step / 2)).toBe(true);
      index += length;
    });
    const names = part('calendar-scale').flatMap((e) => (e.kind === 'arc-text' ? [e] : []));
    expect(names.map((n) => n.text)).toEqual(labels.months);
    names.forEach((name, month) => {
      const start = direction(boundaries[month].from);
      const span = (direction(boundaries[(month + 1) % 12].from) - start + 360) % 360;
      expect(near(toDegrees(name.angle), start + span / 2)).toBe(true);
      expect(name.radius).toBe(65.4);
    });
  });
});

describe('shadow square', () => {
  const square = lines('shadow-square');
  const has = (x1: number, y1: number, x2: number, y2: number) =>
    square.some(
      (l) => distance(l.from, { x: x1, y: y1 }) < 0.01 && distance(l.to, { x: x2, y: y2 }) < 0.01,
    );

  it('has three sides at 40 and at 35', () => {
    for (const h of [40, 35]) {
      expect(has(-h, 0, -h, -h)).toBe(true);
      expect(has(-h, -h, h, -h)).toBe(true);
      expect(has(h, -h, h, 0)).toBe(true);
    }
  });

  it('has a tick at each part, from each axis to the corner', () => {
    for (let k = 1; k < 12; k++) {
      const along = (k * 40) / 12;
      for (const side of [-1, 1]) {
        const length = k % 3 === 0 ? 5 : 2;
        expect(has(side * 40, -along, side * (40 - length), -along)).toBe(true);
        expect(has(side * along, -40, side * along, -40 + length)).toBe(true);
      }
    }
    expect(has(40, -40, 35, -35)).toBe(true);
    expect(has(-40, -40, -35, -35)).toBe(true);
  });

  it('is left between parts 6 and 7 by the alidade at 30° and at 60°', () => {
    const points = square.flatMap((l) => [l.from, l.to]);
    const side = Math.max(...points.map((p) => p.x));
    const bottom = -Math.min(...points.map((p) => p.y));
    // Where the parts are drawn: ticks across the right side and up from the bottom, then the
    // corner, which is the last part of both.
    const onSide = square
      .filter((l) => l.from.x === side && l.from.y === l.to.y)
      .map((l) => -l.from.y)
      .sort((a, b) => a - b);
    const onBottom = square
      .filter(
        (l) => l.from.y === -bottom && l.from.x === l.to.x && l.from.x >= 0 && l.from.x < side,
      )
      .map((l) => l.from.x)
      .sort((a, b) => a - b);
    const partsAt = (ticks: number[], corner: number, reading: number): number => {
      const marks = [...ticks, corner];
      const before = marks.filter((mark) => mark <= reading).length - 1;
      return before + (reading - marks[before]) / (marks[before + 1] - marks[before]);
    };
    expect([onSide.length, onBottom.length]).toEqual([12, 12]);

    // The lower end of an alidade at altitude a points a below the horizontal. At 30° it crosses
    // the drawn side this far below the axis, and at 60° the drawn bottom this far from it.
    expect(partsAt(onSide, bottom, side * Math.tan(30 * DEGREE))).toBeCloseTo(6.93, 2);
    expect(partsAt(onBottom, side, bottom / Math.tan(60 * DEGREE))).toBeCloseTo(6.93, 2);
    // 45° is the corner.
    expect(side * Math.tan(45 * DEGREE)).toBeCloseTo(bottom, 9);
  });

  it('numbers 3, 6 and 9 on each half side, and 12 at each corner', () => {
    const values = texts('shadow-square').map((t) => Number(t.text));
    for (const value of [3, 6, 9]) expect(values.filter((v) => v === value)).toHaveLength(4);
    expect(values.filter((v) => v === 12)).toHaveLength(2);
    // Inside the calendar ring.
    expect(Math.max(...square.flatMap((l) => [radius(l.from), radius(l.to)]))).toBeCloseTo(
      56.57,
      2,
    );
  });
});

describe('Sun warning', () => {
  it('is wrapped inside its area', () => {
    const warning = flatten(buildBack({ labels: { ...labels, sunWarning: SUN_WARNING } })).filter(
      (e): e is TextPrimitive => e.kind === 'text' && e.position.x === 0 && radius(e.position) < 62,
    );

    expect(warning.length).toBeGreaterThan(1);
    expect(warning.map((t) => t.text).join(' ')).toBe(SUN_WARNING);
    for (const corner of warning.flatMap(textBoxes).flatMap(boxCorners)) {
      expect(radius(corner)).toBeLessThan(62);
      // Upper half, clear of the hub of radius 10.
      expect(corner.y).toBeGreaterThan(10);
    }
  });

  it('writes only the given words and numbers', () => {
    const words = flatten(back).flatMap((e) =>
      e.kind === 'text' || e.kind === 'arc-text' ? [e.text] : [],
    );

    const written = words.filter((w) => !/^\d+$/.test(w));
    const names = [...labels.signs, ...labels.months];
    expect(written.filter((w) => names.includes(w)).sort()).toEqual([...names].sort());
    expect(written.filter((w) => !names.includes(w)).join(' ')).toBe(labels.sunWarning);
  });
});

it('marks the centre as the front does', () => {
  expect(part('centre-mark')).toHaveLength(3);
});
