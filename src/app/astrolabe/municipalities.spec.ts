// The front for every municipality, not only for sample latitudes, and the longest names in the
// three languages. Portuguese is used for the sweep: its curve names and cardinals are no shorter.

import { pointOnCircle } from './clip';
import { CAPRICORN_RADIUS, toRadians } from './constants';
import { PART_NAMES, type NameLocale } from './data/names';
import data from './data/municipalities.json';
import type { Municipality } from './data/types';
import { formatLatitude } from './format';
import { buildFront } from './front';
import {
  boxCorners,
  boxCrossesSegment,
  boxesOverlap,
  CHARACTER_WIDTH,
  type Box,
} from './label-placement';
import { buildDiscPage } from './page';
import {
  flatten,
  type ArcTextPrimitive,
  type GroupPrimitive,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import type { Point } from './projection';
import { SAMPLE_PAGE_TEXT, textBoxes } from './testing';

const municipalities = data as Municipality[];
const LOCALES: NameLocale[] = ['pt-PT', 'es', 'en'];
const longest = [...municipalities].sort((a, b) => b.name.length - a.name.length).slice(0, 6);

const labelsFor = (town: Municipality, locale: NameLocale) => ({
  place: town.name,
  latitude: formatLatitude(town.latitude, locale),
  north: 'N',
  south: 'S',
  east: 'E',
  west: locale === 'en' ? 'W' : 'O',
  twilight: PART_NAMES.twilight[locale],
  equator: PART_NAMES.equator[locale],
  tropicOfCancer: PART_NAMES.tropicOfCancer[locale],
  tropicOfCapricorn: PART_NAMES.tropicOfCapricorn[locale],
});

const frontFor = (town: Municipality, locale: NameLocale = 'pt-PT') =>
  flatten(buildFront({ latitude: toRadians(town.latitude), labels: labelsFor(town, locale) }));

type Shape = Exclude<Primitive, GroupPrimitive>;
type Text = TextPrimitive | ArcTextPrimitive;
const isText = (e: Shape): e is Text => e.kind === 'text' || e.kind === 'arc-text';

/**
 * The room the glyphs take, deliberately smaller than the estimate of `textBoxes`: digits and
 * capitals are about 0.7 em high.
 */
const ink = (text: Text): Box[] =>
  textBoxes(text).map((box) => ({
    ...box,
    halfWidth: (box.halfWidth * 0.55) / CHARACTER_WIDTH,
    halfHeight: box.halfHeight * 0.7,
  }));

/** Whether a line, arc or circle runs through a box. Only the part of a curve near it is split. */
function crosses(box: Box, element: Shape): boolean {
  if (element.kind === 'line') return boxCrossesSegment(box, [element.from, element.to]);
  if (element.kind !== 'arc' && element.kind !== 'circle') return false;
  const { centre, radius } = element;
  const reach = Math.hypot(box.halfWidth, box.halfHeight);
  const away = Math.hypot(box.centre.x - centre.x, box.centre.y - centre.y);
  if (Math.abs(away - radius) > reach) return false;
  const [start, sweep] = element.kind === 'arc' ? [element.start, element.sweep] : [0, 2 * Math.PI];
  const count = Math.ceil((sweep * radius) / 0.5);
  const at = (i: number): Point => pointOnCircle(element, start + (sweep * i) / count);
  const near = (p: Point) => Math.hypot(p.x - box.centre.x, p.y - box.centre.y) <= reach + 0.5;
  for (let i = 0; i < count; i++) {
    const a = at(i);
    if (near(a) && boxCrossesSegment(box, [a, at(i + 1)])) return true;
  }
  return false;
}

describe('front of every municipality', () => {
  const problems = {
    numbers: [] as string[],
    labels: [] as string[],
    finite: [] as string[],
    bounds: [] as string[],
    texts: [] as string[],
    lines: [] as string[],
  };
  let built = 0;

  beforeAll(() => {
    for (const town of municipalities) {
      const elements = frontFor(town);
      built++;
      const texts = elements.filter(isText);
      const written = texts.map((t) => t.text);

      for (const label of Object.values(labelsFor(town, 'pt-PT'))) {
        if (written.filter((w) => w === label).length !== 1) {
          problems.labels.push(`${town.name}: ${label}`);
        }
      }
      // Hour numerals are outside the plate, so these are altitudes and azimuths.
      const onPlate = texts.flatMap((t) =>
        t.kind === 'text' && Math.hypot(t.position.x, t.position.y) < CAPRICORN_RADIUS
          ? [t.text]
          : [],
      );
      // 120 to 240 are left out where the plate has no room.
      for (const value of [10, 20, 30, 40, 50, 60, 70, 80, 300, 330]) {
        if (!onPlate.includes(String(value))) problems.numbers.push(`${town.name}: ${value}`);
      }
      // A NaN or an infinity is written as null.
      if (JSON.stringify(elements).includes('null')) problems.finite.push(town.name);

      const boxes = texts.map(textBoxes);
      texts.forEach((text, i) => {
        // The throne and the hole reach 125 from the centre; everything else stays on the disc.
        const corners = boxes[i].flatMap(boxCorners);
        const limit = text.kind === 'arc-text' ? CAPRICORN_RADIUS : 95;
        if (corners.some((p) => Math.hypot(p.x, p.y) > limit)) {
          problems.bounds.push(`${town.name}: ${text.text}`);
        }
        for (let j = i + 1; j < texts.length; j++) {
          if (boxes[i].some((a) => boxes[j].some((b) => boxesOverlap(a, b)))) {
            problems.texts.push(`${town.name}: ${text.text} and ${texts[j].text}`);
          }
        }
        // The azimuth 300 has its own test below.
        if (text.text !== '300' && ink(text).some((b) => elements.some((e) => crosses(b, e)))) {
          problems.lines.push(`${town.name}: ${text.text}`);
        }
      });
    }
  }, 60_000);

  it('builds all 308', () => {
    expect(built).toBe(308);
  });

  it('writes each given label once, with every altitude and azimuth number', () => {
    expect(problems.labels).toEqual([]);
    expect(problems.numbers).toEqual([]);
  });

  it('has only finite numbers', () => {
    expect(problems.finite).toEqual([]);
  });

  it('keeps the curved names inside the plate and all text on the disc', () => {
    expect(problems.bounds).toEqual([]);
  });

  it('writes no text over another', () => {
    expect(problems.texts).toEqual([]);
  });

  it('draws no line through a text, the azimuth 300 apart', () => {
    expect(problems.lines).toEqual([]);
  });

  // BUG (front.ts, `AZIMUTH_TEXT.clear` = 1.55): three digits of size 2.1 reach about 1.75 from
  // their middle, so the Tropic of Cancer or the equator runs into the last digit at the lower
  // latitudes. 52 municipalities, up to 0.36 mm, among them Vila do Porto.
  it.fails('draws no line through the azimuth 300 in Vila do Porto', () => {
    const elements = frontFor(municipalities.find((m) => m.name === 'Vila do Porto')!);
    const number = elements.filter(isText).find((t) => t.text === '300')!;

    expect(elements.filter((e) => ink(number).some((box) => crosses(box, e)))).toEqual([]);
  });
});

describe('longest municipality names', () => {
  it('includes the longest of all', () => {
    expect(longest[0].name).toBe('Figueira de Castelo Rodrigo');
    expect(longest.map((m) => m.name)).toContain('Vila Real de Santo António');
  });

  it.each(LOCALES)('fit on the plate without collisions in %s', (locale) => {
    const names = [...longest, municipalities.find((m) => m.name === 'Calheta de São Jorge')!];
    for (const town of names) {
      const texts = frontFor(town, locale).filter(isText);
      for (const label of Object.values(labelsFor(town, locale))) {
        expect(
          texts.map((t) => t.text),
          town.name,
        ).toContain(label);
      }
      const boxes = texts.map(textBoxes);
      const overlapping = texts.filter((_, i) =>
        boxes.some(
          (other, j) => i !== j && boxes[i].some((a) => other.some((b) => boxesOverlap(a, b))),
        ),
      );
      expect(overlapping, town.name).toEqual([]);
    }
  });

  // The titles are the drafts of the specs: the app has none yet.
  it.each(LOCALES)('fit on one line of every page title in %s', (locale) => {
    const empty: Primitive = { kind: 'group', name: 'empty', rotation: 0, children: [] };
    const { front, back, rete, paperRete, parts } = SAMPLE_PAGE_TEXT[locale];
    for (const { name } of longest) {
      for (const text of [front, back, rete, paperRete, parts]) {
        const title = text.title.replace('Porto', name);
        expect(() => buildDiscPage({ drawing: empty, text: { ...text, title } })).not.toThrow();
      }
    }
  });
});

describe('latitude of every municipality', () => {
  it.each([
    ['lowest', 'Câmara de Lobos', '32,65° N'],
    ['highest', 'Melgaço', '42,11° N'],
    ['of Corvo', 'Vila do Corvo', '39,67° N'],
  ])('is written with two decimals for the %s', (_, name, expected) => {
    const town = municipalities.find((m) => m.name === name || `Vila do ${m.name}` === name)!;

    expect(formatLatitude(town.latitude, 'pt-PT')).toBe(expected);
  });

  it('spans the lowest to the highest latitude of the data', () => {
    const sorted = [...municipalities].sort((a, b) => a.latitude - b.latitude);

    expect([sorted[0].name, sorted.at(-1)!.name]).toEqual(['Câmara de Lobos', 'Melgaço']);
  });
});
