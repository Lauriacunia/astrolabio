import { buildBack } from './back';
import { toRadians } from './constants';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES, STAR_NAMES, type NameLocale } from './data/names';
import data from './data/stars.json';
import type { StarCatalogue } from './data/types';
import { buildFilmRete } from './film-rete';
import { buildFront } from './front';
import { boxCorners, boxesOverlap } from './label-placement';
import { buildDiscPage, buildPartsPage, translate, type Page } from './page';
import {
  STROKES,
  flatten,
  type GroupPrimitive,
  type LinePrimitive,
  type Primitive,
} from './primitives';
import type { Point } from './projection';
import { buildPaperRete } from './paper-rete';
import { SAMPLE_PAGE_TEXT, SAMPLE_SUN_WARNINGS, rotate, textBoxes } from './testing';

const catalogue = data as unknown as StarCatalogue;

const built = new Map<NameLocale, [string, Page][]>();

/** The five pages of a language, built once: placing the star names is slow. */
function pages(locale: NameLocale): [string, Page][] {
  const known = built.get(locale) ?? buildPages(locale);
  built.set(locale, known);
  return known;
}

function buildPages(locale: NameLocale): [string, Page][] {
  const front = buildFront({
    latitude: toRadians(41.15),
    labels: { place: 'Porto', latitude: '41', north: 'N', south: 'S', east: 'E', west: 'O' },
  });
  const back = buildBack({
    labels: {
      signs: SIGN_NAMES.map((n) => n[locale]),
      months: MONTH_NAMES.map((n) => n[locale]),
      sunWarning: SAMPLE_SUN_WARNINGS[locale],
    },
  });
  const rete = buildFilmRete({
    ...catalogue,
    starLabel: (s) => STAR_NAMES[s.id]?.[locale] ?? s.name,
  });
  const paperRete = buildPaperRete({
    ...catalogue,
    starLabel: (s) => STAR_NAMES[s.id]?.[locale] ?? s.name,
  });
  const text = SAMPLE_PAGE_TEXT[locale];
  const labels = {
    rule: PART_NAMES.rule[locale],
    alidade: PART_NAMES.alidade[locale],
    pinholeVane: text.vanes.pinhole,
    targetVane: text.vanes.target,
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
    default:
      return textBoxes(element).flatMap(boxCorners);
  }
}

const elementsOf = (page: Page): Exclude<Primitive, GroupPrimitive>[] =>
  page.elements.flatMap(flatten);
const groupOf = (page: Page, name: string): Primitive[] =>
  flatten(page.elements.find((e): e is GroupPrimitive => e.kind === 'group' && e.name === name)!);

describe.each(['pt-PT', 'es', 'en'] as NameLocale[])('A4 pages in %s', (locale) => {
  it.each(pages(locale))('prints nothing within 5 mm of the edge of the %s page', (_, page) => {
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

describe.each(['pt-PT', 'es', 'en'] as NameLocale[])('text on the pages in %s', (locale) => {
  it.each(pages(locale))('never lies over other text on the %s page', (_, page) => {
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

describe('page layout', () => {
  const [[, front], [, back], [, rete], , [, paperRete]] = pages('en');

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
        .filter((e) => e.kind !== 'group' || !['ruler', 'page-text'].includes(e.name))
        .flatMap(flatten);
      // The disc ends 237 from the top: 148.5 − 237.
      expect(Math.min(...disc.flatMap(extent).map((p) => p.y))).toBeGreaterThanOrEqual(-88.51);
    }
  });

  it('keeps the title and notes from 265 to 290 from the top', () => {
    for (const locale of ['pt-PT', 'es', 'en'] as NameLocale[]) {
      for (const [, page] of pages(locale)) {
        for (const { x, y } of groupOf(page, 'page-text').flatMap((e) =>
          extent(e as LinePrimitive),
        )) {
          expect(Math.abs(x)).toBeLessThanOrEqual(95);
          expect(y).toBeLessThanOrEqual(148.5 - 265);
          expect(y).toBeGreaterThanOrEqual(148.5 - 290);
        }
      }
    }
  });

  it('refuses notes that do not fit', () => {
    const text = { title: 'Title', notes: 'word '.repeat(200) };
    const drawing: Primitive = { kind: 'group', name: 'empty', rotation: 0, children: [] };

    expect(() => buildDiscPage({ drawing, text })).toThrow(RangeError);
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
