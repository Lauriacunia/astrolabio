// No text may overlap another text, a cut line or the edge of the plate.

import { buildBack } from './back';
import { pointOnCircle } from './clip';
import { CAPRICORN_RADIUS, toRadians } from './constants';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES, STAR_NAMES } from './data/names';
import { SUN_WARNING, VANE_NAMES, pageTexts } from './data/page-text';
import data from './data/stars.json';
import type { StarCatalogue } from './data/types';
import { buildFilmRete } from './film-rete';
import { formatLatitude } from './format';
import { buildFront } from './front';
import { boxCrossesSegment, boxesOverlap } from './label-placement';
import { buildDiscPage, buildPartsPage, type Page } from './page';
import { flatten, type GroupPrimitive, type Primitive } from './primitives';
import type { Point } from './projection';
import { realBoxes, textBoxes } from './testing';

const catalogue = data as unknown as StarCatalogue;

/** A line, arc or circle as short segments. */
type Shape = Exclude<Primitive, GroupPrimitive>;

function segments(element: Shape): [Point, Point][] {
  switch (element.kind) {
    case 'line':
      return [[element.from, element.to]];
    case 'arc':
    case 'circle': {
      const [start, sweep] =
        element.kind === 'arc' ? [element.start, element.sweep] : [0, 2 * Math.PI];
      const count = Math.ceil(sweep * element.radius);
      const at = (i: number) => pointOnCircle(element, start + (sweep * i) / count);
      return Array.from({ length: count }, (_, i) => [at(i), at(i + 1)]);
    }
    default:
      return [];
  }
}

/** Descriptions of the texts that collide with each other or with one of `lines`. */
function collisions(
  drawing: GroupPrimitive,
  isLine: (e: Shape) => boolean,
  /** On a whole page the words are set in running lines, which need the real widths. */
  boxesOf = textBoxes,
): string[] {
  const elements = flatten(drawing);
  const texts = elements.flatMap((e) =>
    e.kind === 'text' || e.kind === 'arc-text' ? [{ text: e.text, boxes: boxesOf(e) }] : [],
  );
  const lines = elements.filter(isLine).flatMap(segments);
  expect(texts.length).toBeGreaterThan(0);
  expect(lines.length).toBeGreaterThan(0);
  return texts.flatMap(({ text, boxes }, i) => [
    ...texts
      .slice(i + 1)
      .filter((other) => boxes.some((a) => other.boxes.some((b) => boxesOverlap(a, b))))
      .map((other) => `"${text}" overlaps "${other.text}"`),
    ...(boxes.some((box) => lines.some((line) => boxCrossesSegment(box, line)))
      ? [`"${text}" crosses a line`]
      : []),
  ]);
}

const asGroup = ({ elements }: Page): GroupPrimitive => ({
  kind: 'group',
  name: 'page',
  rotation: 0,
  children: elements,
});

const isCut = (e: Shape): boolean => e.style === 'edge' || e.style === 'rete-edge';

/** The tropic of Capricorn, which bounds the plate and is not a cut line. */
const isPlateEdge = (e: Shape): boolean =>
  (e.kind === 'circle' || e.kind === 'arc') && e.radius === CAPRICORN_RADIUS;

describe('text', () => {
  it.each([32.65, 37.02, 41.15, 43])('is clear on the front at %d°', (degrees) => {
    const front = buildFront({
      latitude: toRadians(degrees),
      labels: {
        place: 'Vila Real de Santo António',
        latitude: formatLatitude(degrees),
        north: 'N',
        south: 'S',
        east: 'E',
        west: 'O',
        twilight: PART_NAMES.twilight.text,
        equator: PART_NAMES.equator.text,
        tropicOfCancer: PART_NAMES.tropicOfCancer.text,
        tropicOfCapricorn: PART_NAMES.tropicOfCapricorn.text,
      },
    });

    expect(collisions(front, (e) => isCut(e) || isPlateEdge(e))).toEqual([]);
  });

  it('is clear of every line on the back', () => {
    const back = buildBack({
      labels: {
        signs: SIGN_NAMES,
        months: MONTH_NAMES,
        sunWarning: SUN_WARNING,
      },
    });

    expect(collisions(back, (e) => e.kind !== 'text' && e.kind !== 'arc-text')).toEqual([]);
  });

  it('is clear on the film rete', () => {
    const rete = buildFilmRete({
      ...catalogue,
      starLabel: (s) => STAR_NAMES[s.id]?.text ?? s.name,
    });

    expect(collisions(rete, isCut)).toEqual([]);
  });

  it('is clear on the page of loose parts', () => {
    const text = pageTexts('Porto');
    const page = buildPartsPage({
      labels: {
        rule: PART_NAMES.rule.text,
        alidade: PART_NAMES.alidade.text,
        pinholeVane: VANE_NAMES.pinhole,
        targetVane: VANE_NAMES.target,
      },
      text: text.parts,
    });
    const names = flatten(asGroup(page)).flatMap((e) => (e.kind === 'text' ? [e.text] : []));

    // Both strips have room for their names.
    expect(names).toContain(VANE_NAMES.pinhole);
    expect(names).toContain(VANE_NAMES.target);
    // The pale box of the warning and the dots of the notes lie under their own words.
    const isLine = (e: Shape): boolean =>
      e.kind !== 'text' && e.kind !== 'arc-text' && e.style !== 'tint' && e.style !== 'dot';
    expect(collisions(asGroup(page), isLine, realBoxes)).toEqual([]);
  });

  it.each(['front', 'back', 'rete'] as const)('is clear below the %s on its page', (side) => {
    const drawing: GroupPrimitive = { kind: 'group', name: side, rotation: 0, children: [] };
    const page = buildDiscPage({ drawing, text: pageTexts('Porto')[side] });

    // The disc ends 237 from the top, above the ruler: see page.spec.ts and the checks above.
    expect(collisions(asGroup(page), (e) => e.kind === 'line', realBoxes)).toEqual([]);
  });
});
