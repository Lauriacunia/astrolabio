import { buildBack } from './back';
import { toRadians } from './constants';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES, STAR_NAMES } from './data/names';
import { SUN_WARNING, VANE_NAMES, pageTexts } from './data/page-text';
import data from './data/stars.json';
import type { StarCatalogue } from './data/types';
import { textWidth } from './font-metrics';
import { buildFilmRete } from './film-rete';
import { buildFront } from './front';
import { boxCorners, boxesOverlap } from './label-placement';
import { buildDiscPage, buildPartsPage, translate, type Page } from './page';
import {
  STROKES,
  flatten,
  weightOf,
  type GroupPrimitive,
  type LinePrimitive,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import type { Point } from './projection';
import { buildPaperRete } from './paper-rete';
import { rotate, textBoxes } from './testing';

const catalogue = data as unknown as StarCatalogue;

/** The five pages, built once: placing the star names is slow. */
let built: [string, Page][] | undefined;
const pages = (): [string, Page][] => (built ??= buildPages());

function buildPages(): [string, Page][] {
  const front = buildFront({
    latitude: toRadians(41.15),
    labels: { place: 'Porto', latitude: '41', north: 'N', south: 'S', east: 'E', west: 'O' },
  });
  const back = buildBack({
    labels: {
      signs: SIGN_NAMES,
      months: MONTH_NAMES,
      sunWarning: SUN_WARNING,
    },
  });
  const rete = buildFilmRete({
    ...catalogue,
    starLabel: (s) => STAR_NAMES[s.id]?.text ?? s.name,
  });
  const paperRete = buildPaperRete({
    ...catalogue,
    starLabel: (s) => STAR_NAMES[s.id]?.text ?? s.name,
  });
  const text = pageTexts('Porto');
  const labels = {
    rule: PART_NAMES.rule.text,
    alidade: PART_NAMES.alidade.text,
    pinholeVane: VANE_NAMES.pinhole,
    targetVane: VANE_NAMES.target,
  };
  return [
    ['front', buildDiscPage({ drawing: front, text: text.front })],
    ['back', buildDiscPage({ drawing: back, text: text.back })],
    ['rete', buildDiscPage({ drawing: rete, text: text.rete })],
    ['parts', buildPartsPage({ labels, text: text.parts })],
    ['paper rete', buildDiscPage({ drawing: paperRete, text: text.paperRete })],
  ];
}

/** Points that bound a shape; none of the pages has a turned group. */
function extent(element: Exclude<Primitive, GroupPrimitive>): Point[] {
  const around = ({ x, y }: Point, r: number): Point[] => [
    { x: x - r, y: y - r },
    { x: x + r, y: y + r },
  ];
  switch (element.kind) {
    case 'line':
      return [element.from, element.to];
    case 'circle':
      return around(element.centre, element.radius);
    case 'arc':
      return Array.from({ length: 361 }, (_, i) => {
        const angle = element.start + (element.sweep * i) / 360;
        return {
          x: element.centre.x + element.radius * Math.cos(angle),
          y: element.centre.y + element.radius * Math.sin(angle),
        };
      });
    case 'path':
      // A Bézier curve stays inside its control points.
      return element.commands.flatMap((c) =>
        c.type === 'close' ? [] : c.type === 'curve' ? [c.control1, c.control2, c.to] : [c.to],
      );
    case 'text':
      // Straight texts, all anchored at their middle, at the real widths of the font.
      return textBoxes(element).flatMap((box) =>
        boxCorners({
          ...box,
          halfWidth: textWidth(element.text, element.size, weightOf(element.style) === 600) / 2,
        }),
      );
    default:
      return textBoxes(element).flatMap(boxCorners);
  }
}

const elementsOf = (page: Page): Exclude<Primitive, GroupPrimitive>[] =>
  page.elements.flatMap(flatten);
const groupOf = (page: Page, name: string): Primitive[] =>
  flatten(page.elements.find((e): e is GroupPrimitive => e.kind === 'group' && e.name === name)!);

describe('A4 pages', () => {
  it.each(pages())('prints nothing within 5 mm of the edge of the %s page', (_, page) => {
    expect([page.width, page.height]).toEqual([210, 297]);
    for (const element of elementsOf(page)) {
      const stroke = element.kind === 'text' ? 0 : STROKES[element.style].width / 2;
      for (const { x, y } of extent(element)) {
        expect(Math.abs(x) + stroke).toBeLessThanOrEqual(100);
        expect(Math.abs(y) + stroke).toBeLessThanOrEqual(143.5);
      }
    }
  });
});

describe('text on the pages', () => {
  it.each(pages())('never lies over other text on the %s page', (_, page) => {
    const texts = elementsOf(page).flatMap((e) =>
      e.kind === 'text' || e.kind === 'arc-text' ? [{ text: e.text, boxes: textBoxes(e) }] : [],
    );
    const overlapping = texts.flatMap(({ text, boxes }, i) =>
      texts
        .slice(i + 1)
        .filter((other) => boxes.some((a) => other.boxes.some((b) => boxesOverlap(a, b))))
        .map((other) => `${text} and ${other.text}`),
    );

    expect(texts.length).toBeGreaterThan(10);
    expect(overlapping).toEqual([]);
  });
});

describe('author line', () => {
  it.each(pages())('is at the foot of the %s page, linking to the address', (_, page) => {
    const [line] = groupOf(page, 'author') as TextPrimitive[];

    expect(line.text).toBe(
      'Site construído com fins educativos e sem fins lucrativos por Laura Acuña · https://github.com/Lauriacunia',
    );
    expect(line.link).toBe('https://github.com/Lauriacunia');
    // Below the notes, and more than 5 mm from the edge: 148.5 − 143.5.
    for (const { y } of textBoxes(line).flatMap(boxCorners)) {
      expect(y).toBeGreaterThanOrEqual(-143.5);
      expect(y).toBeLessThan(148.5 - 288);
    }
  });
});

describe('page layout', () => {
  const byName = Object.fromEntries(pages());
  const front = byName['front'];
  const back = byName['back'];
  const rete = byName['rete'];
  const paperRete = byName['paper rete'];

  it('has a ruler of exactly 100 mm, from 55 to 155 and 250 to 260 from the top', () => {
    for (const page of [front, back, rete, paperRete]) {
      const ruler = groupOf(page, 'ruler');
      const ticks = ruler.filter(
        (e): e is LinePrimitive => e.kind === 'line' && e.from.x === e.to.x,
      );
      expect(ticks).toHaveLength(101);
      expect(ticks[100].from.x - ticks[0].from.x).toBe(100);
      ticks.forEach((tick, mm) => {
        expect(tick.from.x).toBe(-50 + mm);
        expect(tick.from.y - tick.to.y).toBeCloseTo(mm % 10 === 0 ? 4.5 : mm % 5 === 0 ? 3 : 2, 9);
      });
      const numbers = ruler.flatMap((e) => (e.kind === 'text' ? [e] : []));
      expect(numbers.map((n) => [n.text, n.position.x])).toEqual(
        Array.from({ length: 11 }, (_, i) => [String(10 * i), -50 + 10 * i]),
      );
      for (const { y } of ruler.flatMap((e) => extent(e as LinePrimitive))) {
        // 148.5 − 250 and 148.5 − 260.
        expect(y).toBeLessThanOrEqual(-101.5);
        expect(y).toBeGreaterThanOrEqual(-111.5);
      }
    }
  });

  it('puts the pin at 105 from the left and 142 from the top on the four discs', () => {
    for (const page of [front, back, rete, paperRete]) {
      const pins = elementsOf(page).filter((e) => e.kind === 'circle' && e.radius === 1.2);
      expect(pins.map((p) => p.kind === 'circle' && p.centre)).toEqual([{ x: 0, y: 6.5 }]);
    }
    // The top of the throne is 17 from the top: 148.5 − 17.
    const top = elementsOf(front).find((e) => e.kind === 'arc' && e.radius === 10);
    expect(top?.kind === 'arc' && top.centre.y + top.radius).toBe(131.5);
  });

  it('keeps the four discs above the ruler', () => {
    for (const page of [front, back, rete, paperRete]) {
      const disc = page.elements
        .filter((e) => e.kind !== 'group' || !['ruler', 'page-text', 'author'].includes(e.name))
        .flatMap(flatten);
      // The disc ends 237 from the top: 148.5 − 237.
      expect(Math.min(...disc.flatMap(extent).map((p) => p.y))).toBeGreaterThanOrEqual(-88.51);
    }
  });

  it('keeps the title and notes from 265 to 290 from the top', () => {
    for (const [, page] of pages()) {
      for (const { x, y } of groupOf(page, 'page-text').flatMap((e) =>
        extent(e as LinePrimitive),
      )) {
        expect(Math.abs(x)).toBeLessThanOrEqual(95);
        expect(y).toBeLessThanOrEqual(148.5 - 265);
        expect(y).toBeGreaterThanOrEqual(148.5 - 290);
      }
    }
  });

  it('refuses notes that do not fit', () => {
    const text = { ...pageTexts('Porto').front, notes: 'word '.repeat(200) };
    const drawing: Primitive = { kind: 'group', name: 'empty', rotation: 0, children: [] };

    expect(() => buildDiscPage({ drawing, text })).toThrow(RangeError);
  });

  const titleOf = (title: string): TextPrimitive => {
    const drawing: Primitive = { kind: 'group', name: 'empty', rotation: 0, children: [] };
    const page = buildDiscPage({
      drawing,
      text: { ...pageTexts('Porto').front, title, notes: '' },
    });
    return groupOf(page, 'page-text')[0] as TextPrimitive;
  };

  // Longer than any municipality has, so that the longest title cannot fit at full size.
  const longName = 'Vila Nova de São João da Pesqueira de Santo António';

  it('writes a title too long for one line smaller, on one line inside the margins', () => {
    const { title } = pageTexts(longName).parts;
    const written = titleOf(title);

    expect(written.text).toBe(title);
    expect(written.size).toBeLessThan(4.4);
    expect(written.size).toBeGreaterThanOrEqual(3.2);
    for (const { x } of textBoxes(written).flatMap(boxCorners)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(95);
    }
  });

  it('refuses a title that would have to be smaller than 3.2 mm', () => {
    expect(() => titleOf('a'.repeat(103))).toThrow(RangeError);
    expect(titleOf('a'.repeat(102)).size).toBeGreaterThanOrEqual(3.2);
  });

  it('moves a turned group without moving it around the origin', () => {
    const point = { x: 10, y: 0 };
    const turned: GroupPrimitive = {
      kind: 'group',
      name: 'turned',
      rotation: Math.PI / 2,
      children: [{ kind: 'line', from: point, to: point, style: 'dial' }],
    };
    const moved = translate(turned, { x: 3, y: 4 }) as GroupPrimitive;
    const line = moved.children[0] as LinePrimitive;

    // The point was at (0, 10) as turned, so it goes to (3, 14).
    const drawn = rotate(line.from, moved.rotation);
    expect(drawn.x).toBeCloseTo(3, 9);
    expect(drawn.y).toBeCloseTo(14, 9);
  });
});
