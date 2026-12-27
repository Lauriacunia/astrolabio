import { PART_NAMES } from './data/names';
import data from './data/stars.json';
import type { StarCatalogue } from './data/types';
import { starPoint } from './film-rete';
import {
  flatten,
  type GroupPrimitive,
  type LinePrimitive,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import { buildAlidade, buildRule, buildVane, toolOutline } from './rule-alidade';
import { distance } from './testing';

const catalogue = data as unknown as StarCatalogue;
const rule = buildRule({ name: 'Régua' });
const alidade = buildAlidade({ name: 'Alidade' });

const part = (drawing: GroupPrimitive, name: string): Primitive[] =>
  flatten(
    drawing.children.find((c): c is GroupPrimitive => c.kind === 'group' && c.name === name)!,
  );
const linesOf = (elements: Primitive[]): LinePrimitive[] =>
  elements.filter((e): e is LinePrimitive => e.kind === 'line');

/** Distance from the pin of a declination, with R = 85 / tan((90° + 23.436°) / 2). */
function expectedDistance(declination: number): number {
  const radians = Math.PI / 180;
  const equator = 85 / Math.tan(((90 + 23.436) / 2) * radians);
  return equator * Math.tan(((90 - declination) / 2) * radians);
}

describe('outline of the rule and the alidade', () => {
  const lines = linesOf(toolOutline());

  it('has the fiducial edge exactly on y = 0, through the pin', () => {
    const edge = lines.filter((l) => l.from.y === 0 && l.to.y === 0);

    expect(edge.map((l) => [l.from.x, l.to.x])).toEqual([
      [10, 89.5],
      [-89.5, -10],
    ]);
    // Nothing else reaches the edge from above, and the pin mark is centred on it.
    expect(Math.max(...lines.flatMap((l) => [l.from.y, l.to.y]))).toBe(0);
    const pin = part(rule, 'centre-mark').find((e) => e.kind === 'circle');
    expect(pin).toMatchObject({ centre: { x: 0, y: 0 }, radius: 1.2 });
  });

  it('is a closed cut path, 10 mm wide, with a hub of radius 10 over the pin', () => {
    const body = lines.filter((l) => l.from.y !== 0 || l.to.y !== 0);
    expect(body.map((l) => [l.from.x, l.from.y, l.to.x, l.to.y])).toEqual([
      [89.5, 0, 79.5, -10],
      [79.5, -10, -79.5, -10],
      [-79.5, -10, -89.5, 0],
    ]);
    expect(toolOutline().filter((e) => e.kind === 'arc')).toEqual([
      {
        kind: 'arc',
        centre: { x: 0, y: 0 },
        radius: 10,
        start: 0,
        sweep: Math.PI,
        style: 'edge',
      },
    ]);
    expect(flatten(buildRule({ name: 'Régua' }).children[0]).every((e) => e.style === 'edge')).toBe(
      true,
    );
  });

  it('is the same on both parts, each with its name', () => {
    for (const [drawing, name] of [
      [rule, 'Régua'],
      [alidade, 'Alidade'],
    ] as const) {
      expect(part(drawing, 'outline')).toEqual(toolOutline());
      expect(part(drawing, 'name').map((e) => e.kind === 'text' && e.text)).toEqual([name]);
    }
    expect(PART_NAMES.rule.text).toBe('Régua');
  });
});

describe('declination scale', () => {
  const scale = part(rule, 'declination-scale');
  const ticks = linesOf(scale);
  const numbers = scale.filter((e): e is TextPrimitive => e.kind === 'text');
  const arm = (side: number) => ticks.filter((t) => Math.sign(t.from.x) === side);
  const tickAt = (side: number, x: number) =>
    arm(side).find((t) => Math.abs(Math.abs(t.from.x) - x) <= 0.01);

  const TABLE: [number, number][] = [
    [-20, 79.69],
    [-10, 66.5],
    [0, 55.8],
    [10, 46.82],
    [20, 39.07],
    [30, 32.21],
    [40, 26.02],
    [50, 20.31],
    [60, 14.95],
  ];

  it.each([-1, 1])('has the table of the spec on the arm of side %d', (side) => {
    for (const [declination, x] of TABLE) {
      expect(tickAt(side, x)!.from.y - tickAt(side, x)!.to.y, `${declination}°`).toBe(3.5);
      const label = String(declination).replace('-', '−');
      const number = numbers.find((n) => n.text === label && Math.sign(n.position.x) === side)!;
      expect(Math.abs(Math.abs(number.position.x) - x)).toBeLessThanOrEqual(0.01);
      expect(number).toMatchObject({ size: 2.2, rotation: 0, position: { y: -5.2 } });
    }
    // The edge of the rete and 65°.
    expect(tickAt(side, 85)!.to.y).toBe(-3.5);
    expect(tickAt(side, 12.37)!.to.y).toBe(-2.5);
    expect(numbers.filter((n) => Math.sign(n.position.x) === side)).toHaveLength(9);
  });

  it('has ticks every 1° from −23° to 30° and every 5° from −20° to 65°', () => {
    const expected: [number, number][] = [[-23.436, 3.5]];
    for (let d = -23; d <= 30; d++) {
      expected.push([d, d % 10 === 0 && d >= -20 ? 3.5 : d % 5 === 0 && d >= -20 ? 2.5 : 1.5]);
    }
    for (let d = 35; d <= 65; d += 5) expected.push([d, d % 10 === 0 ? 3.5 : 2.5]);

    for (const side of [-1, 1]) {
      expect(arm(side)).toHaveLength(expected.length);
      for (const [declination, length] of expected) {
        const tick = tickAt(side, expectedDistance(declination))!;
        expect([tick.from.y, tick.to.y, tick.to.x], `${declination}°`).toEqual([
          0,
          -length,
          tick.from.x,
        ]);
      }
    }
    // None under the hub.
    expect(Math.min(...ticks.map((t) => Math.abs(t.from.x)))).toBeGreaterThan(10);
  });

  it('writes negative numbers with a minus sign', () => {
    expect(numbers.map((n) => n.text)).toContain('−20');
    expect(numbers.some((n) => n.text.includes('-'))).toBe(false);
  });

  const onPaper = catalogue.stars.filter((s) => s.rete.includes('paper'));

  it('reads each paper star at the distance of its tip on the rete', () => {
    expect(onPaper).toHaveLength(25);
    for (const star of onPaper) {
      const reading = expectedDistance(star.declination);
      const tip = distance(starPoint(star), { x: 0, y: 0 });
      expect(Math.abs(reading - tip), star.name!).toBeLessThanOrEqual(0.01);
      // And the scale reaches it.
      expect(reading).toBeLessThanOrEqual(85);
      expect(reading).toBeGreaterThanOrEqual(expectedDistance(65));
    }
  });
});

describe('sighting vanes', () => {
  const pinhole = flatten(buildVane('pinhole', 'Orifício'));
  const target = flatten(buildVane('target', 'Alvo'));

  const sorted = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

  it.each([pinhole, target])('is a 9 × 44 strip folded at 8, 22 and 36', (...strip) => {
    const elements = strip as Primitive[];
    const cut = linesOf(elements).filter((l) => l.style === 'edge');
    const ends = cut.flatMap((l) => [l.from, l.to]);
    expect([Math.min(...ends.map((p) => p.x)), Math.max(...ends.map((p) => p.x))]).toEqual([0, 44]);
    expect([Math.min(...ends.map((p) => p.y)), Math.max(...ends.map((p) => p.y))]).toEqual([
      -4.5, 4.5,
    ]);
    const folds = linesOf(elements).filter((l) => l.style === 'fold');
    expect(folds.every((l) => l.from.x === l.to.x)).toBe(true);
    expect(sorted(folds.map((l) => l.from.x))).toEqual([8, 22, 36]);
  });

  it('has a night notch of 3 × 4 cut at the middle fold', () => {
    for (const strip of [pinhole, target]) {
      const notch = linesOf(strip).filter(
        (l) => l.style === 'edge' && Math.abs(l.from.x - 22) <= 2 && Math.abs(l.from.y) <= 1.5,
      );
      expect(notch).toHaveLength(4);
      expect(sorted(notch.map((l) => l.from.x))).toEqual([20, 22, 24]);
      expect(sorted(notch.map((l) => l.from.y))).toEqual([-1.5, 0, 1.5]);
    }
  });

  it('has a 1 mm hole at both sight points of the pinhole vane', () => {
    const holes = pinhole.flatMap((e) => (e.kind === 'circle' ? [e] : []));

    expect(holes.map((h) => [h.centre.x, h.centre.y, h.radius])).toEqual([
      [16, 0, 0.5],
      [28, 0, 0.5],
    ]);
  });

  it('has a cross with circles of 1 and 2 mm at both sight points of the target', () => {
    const circles = target.flatMap((e) => (e.kind === 'circle' ? [e] : []));
    expect(circles.map((c) => [c.centre.x, c.centre.y, c.radius])).toEqual([
      [16, 0, 1],
      [16, 0, 2],
      [28, 0, 1],
      [28, 0, 2],
    ]);
    const crosses = linesOf(target).filter((l) => l.style === 'mark');
    expect(crosses).toHaveLength(4);
    for (const x of [16, 28]) {
      expect(crosses.filter((l) => (l.from.x + l.to.x) / 2 === x)).toHaveLength(2);
    }
  });

  it('puts both sight points 8 mm above the alidade, on the line y = −5', () => {
    for (const strip of [pinhole, target]) {
      const folds = sorted(
        linesOf(strip)
          .filter((l) => l.style === 'fold')
          .map((l) => l.from.x),
      );
      const sights = sorted(strip.flatMap((e) => (e.kind === 'circle' ? [e.centre.x] : [])));
      // Folded, the wall rises from the first fold and comes down to the last one.
      expect(sights[0] - folds[0]).toBe(8);
      expect(folds.at(-1)! - sights.at(-1)!).toBe(8);
    }
    const width = linesOf(pinhole).flatMap((l) => [l.from.y, l.to.y]);
    const tabs = linesOf(part(alidade, 'glue-tabs'));
    for (const side of [-1, 1]) {
      const ends = tabs.filter((l) => Math.sign(l.from.x) === side).flatMap((l) => [l.from, l.to]);
      expect(sorted(ends.map((p) => Math.abs(p.x)))).toEqual([52, 60, 68]);
      const [bottom, top] = sorted(ends.map((p) => p.y));
      // The tab is as wide as the strip, and its centre line is at −5.
      expect(top - bottom).toBe(Math.max(...width) - Math.min(...width));
      expect((bottom + top) / 2).toBe(-5);
    }
  });

  it('writes the name across the first glue tab, and leaves out one that does not fit', () => {
    const texts = (elements: Primitive[]) =>
      elements.flatMap((e) => (e.kind === 'text' ? [e] : []));

    expect(texts(pinhole)).toMatchObject([
      { text: 'Orifício', position: { x: 4, y: 0 }, rotation: Math.PI / 2 },
    ]);
    expect(texts(flatten(buildVane('target', 'Um nome demasiado comprido')))).toEqual([]);
  });
});
