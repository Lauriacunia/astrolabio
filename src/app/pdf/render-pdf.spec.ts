import regularFile from '../../../public/fonts/archivo/Archivo-Regular.ttf' with {
  loader: 'binary',
};
import semiBoldFile from '../../../public/fonts/archivo/Archivo-SemiBold.ttf' with {
  loader: 'binary',
};
import { AUTHOR_LINE, AUTHOR_URL, pageTexts } from '../astrolabe/data/page-text';
import data from '../astrolabe/data/municipalities.json';
import type { Municipality } from '../astrolabe/data/types';
import { formatLatitude } from '../astrolabe/format';
import { buildFront } from '../astrolabe/front';
import { toRadians } from '../astrolabe/constants';
import { boxCorners, boxesOverlap, type Box } from '../astrolabe/label-placement';
import { loadRetes } from '../astrolabe/load-retes';
import { buildDiscPage, type Page } from '../astrolabe/page';
import { buildPages } from '../astrolabe/pages';
import {
  BASELINE_OFFSET,
  STROKES,
  flatten,
  weightOf,
  type ArcTextPrimitive,
  type GroupPrimitive,
  type Primitive,
  type TextPrimitive,
} from '../astrolabe/primitives';
import type { Point } from '../astrolabe/projection';
import { distance, rotate } from '../astrolabe/testing';
import { createPdf } from './create-pdf';
import { renderPdf, type PdfFonts } from './render-pdf';
import { MM_PER_POINT, readFont, readPdf, type PdfPath, type PdfText } from './testing';

const municipalities = data as Municipality[];
const bySlug = (slug: string) => municipalities.find((m) => m.slug === slug)!;

const base64 = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
const fonts: PdfFonts = { regular: base64(regularFile), semiBold: base64(semiBoldFile) };
const faces = { 400: readFont(regularFile), 600: readFont(semiBoldFile) };
const faceOf = (element: TextPrimitive | ArcTextPrimitive) => faces[weightOf(element.style)];

/** Largest error allowed anywhere on paper, in millimetres. */
const TOLERANCE = 0.01;

/** One thing that must be painted, worked out from the primitives. */
type Expected =
  | { kind: 'shape'; element: Exclude<Primitive, GroupPrimitive>; turn: number }
  | {
      kind: 'text';
      element: TextPrimitive | ArcTextPrimitive;
      text: string;
      at: Point;
      turn: number;
    };

/** A text anchored at its middle or start: where its baseline starts. */
function baselineStart(at: Point, turn: number, size: number, before: number): Point {
  const offset = rotate({ x: -before, y: -BASELINE_OFFSET * size }, turn);
  return { x: at.x + offset.x, y: at.y + offset.y };
}

function expected(element: Primitive, turn = 0): Expected[] {
  switch (element.kind) {
    case 'group':
      return element.children.flatMap((child) => expected(child, turn + element.rotation));
    case 'text': {
      const share = { start: 0, middle: 0.5, end: 1 }[element.anchor];
      const at = baselineStart(
        rotate(element.position, turn),
        element.rotation + turn,
        element.size,
        share * faceOf(element).width(element.text, element.size),
      );
      return [{ kind: 'text', element, text: element.text, at, turn: element.rotation + turn }];
    }
    case 'arc-text': {
      const face = faceOf(element);
      const reading = element.orientation === 'outward' ? -1 : 1;
      const total = face.width(element.text, element.size);
      return Array.from(element.text).map((letter, i) => {
        const half = face.width(letter, element.size) / 2;
        const along = face.width(element.text.slice(0, i), element.size) + half - total / 2;
        const angle = element.angle + turn + (reading * along) / element.radius;
        const centre = rotate(element.centre, turn);
        const middle = {
          x: centre.x + element.radius * Math.cos(angle),
          y: centre.y + element.radius * Math.sin(angle),
        };
        const facing = angle + (reading * Math.PI) / 2;
        const at = baselineStart(middle, facing, element.size, half);
        return { kind: 'text', element, text: letter, at, turn: facing };
      });
    }
    default:
      return [{ kind: 'shape', element, turn }];
  }
}

/** Points along the curves and at the ends of the lines of a painted path. */
function samples({ commands }: PdfPath, steps = 8): Point[] {
  const points: Point[] = [];
  let from = { x: 0, y: 0 };
  for (const { type, points: to } of commands) {
    if (type === 'c') {
      const [a, b, c] = to;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const at = (key: 'x' | 'y') =>
          (1 - t) ** 3 * from[key] +
          3 * (1 - t) ** 2 * t * a[key] +
          3 * (1 - t) * t ** 2 * b[key] +
          t ** 3 * c[key];
        points.push({ x: at('x'), y: at('y') });
      }
    } else {
      points.push(...to);
    }
    from = to.at(-1) ?? from;
  }
  return points;
}

/** How far the painted path is from the shape it stands for, in millimetres. */
function shapeError(path: PdfPath, element: Primitive, turn: number): number {
  const points = (list: (readonly [Point, Point])[]) =>
    Math.max(...list.map(([painted, wanted]) => distance(painted, rotate(wanted, turn))));
  const kinds = path.commands.map((c) => c.type).join('');

  switch (element.kind) {
    case 'line':
      expect(kinds).toBe('ml');
      return points([
        [path.commands[0].points[0], element.from],
        [path.commands[1].points[0], element.to],
      ]);
    case 'circle':
    case 'arc': {
      const [start, sweep] =
        element.kind === 'arc' ? [element.start, element.sweep] : [0, 2 * Math.PI];
      expect(kinds).toMatch(element.kind === 'arc' ? /^mc+$/ : /^mc+h$/);
      const on = samples(path);
      const centre = rotate(element.centre, turn);
      const radial = Math.max(...on.map((p) => Math.abs(distance(p, centre) - element.radius)));
      // The angles swept from one sample to the next add up to the sweep of the arc.
      let swept = 0;
      for (let i = 1; i < on.length; i++) {
        const [a, b] = [on[i - 1], on[i]].map((p) => Math.atan2(p.y - centre.y, p.x - centre.x));
        swept += Math.atan2(Math.sin(b - a), Math.cos(b - a));
      }
      const end = (angle: number): Point => ({
        x: element.centre.x + element.radius * Math.cos(angle),
        y: element.centre.y + element.radius * Math.sin(angle),
      });
      return Math.max(
        radial,
        Math.abs(swept - sweep) * element.radius,
        points([
          [on[0], end(start)],
          [on.at(-1)!, end(start + sweep)],
        ]),
      );
    }
    case 'path': {
      const letters = { move: 'm', line: 'l', curve: 'c', close: 'h' };
      expect(kinds).toBe(element.commands.map((c) => letters[c.type]).join(''));
      return Math.max(
        ...element.commands.map((command, i) => {
          if (command.type === 'close') return 0;
          const wanted =
            command.type === 'curve'
              ? [command.control1, command.control2, command.to]
              : [command.to];
          return points(wanted.map((p, j) => [path.commands[i].points[j], p] as const));
        }),
      );
    }
    default:
      throw new Error(`Not a shape: ${element.kind}`);
  }
}

/** Compares a painted page with its primitives, one to one and in order. */
function compare(paints: (PdfPath | PdfText)[], page: Page): void {
  const wanted = page.elements.flatMap((element) => expected(element));
  expect(paints.length).toBe(wanted.length);
  const wrong: string[] = [];
  let largest = 0;

  wanted.forEach((want, i) => {
    const paint = paints[i];
    const name = `${i} ${want.element.kind} ${want.element.style}`;
    if (want.kind === 'shape') {
      if (paint.kind !== 'path') return wrong.push(`${name}: not a path`);
      const filled = want.element.kind === 'circle' && !!want.element.filled;
      const style: { width: number; dash?: readonly number[] } = STROKES[want.element.style];
      if (paint.filled !== filled) wrong.push(`${name}: fill`);
      if (!filled && Math.abs(paint.width - style.width) > 1e-3) wrong.push(`${name}: width`);
      const dash = style.dash ?? [];
      if (
        !filled &&
        paint.dash.map((v) => v.toFixed(3)).join() !== dash.map((v) => v.toFixed(3)).join()
      ) {
        wrong.push(`${name}: dash`);
      }
      largest = Math.max(largest, shapeError(paint, want.element, want.turn));
    } else {
      if (paint.kind !== 'text') return wrong.push(`${name}: not a text`);
      const face = faces[weightOf(want.element.style)];
      if (paint.text !== want.text) wrong.push(`${name}: "${paint.text}" for "${want.text}"`);
      if (paint.glyphs.join() !== Array.from(want.text, face.glyphOf).join()) {
        wrong.push(`${name}: glyphs`);
      }
      if (paint.font.boundingBox.join() !== face.boundingBox.join()) wrong.push(`${name}: weight`);
      if (Math.abs(paint.size - want.element.size) > 1e-3) wrong.push(`${name}: size`);
      if (Math.hypot(paint.cos - Math.cos(want.turn), paint.sin - Math.sin(want.turn)) > 1e-4) {
        wrong.push(`${name}: rotation`);
      }
      largest = Math.max(largest, distance(paint.start, want.at));
    }
    return undefined;
  });

  expect(wrong).toEqual([]);
  expect(largest).toBeLessThan(TOLERANCE);
}

/** The room a text takes by the real widths of the font, as high as its capitals. */
function textBoxes(element: TextPrimitive | ArcTextPrimitive): { text: string; box: Box }[] {
  return expected(element).map((want) => {
    if (want.kind !== 'text') throw new Error('Not a text');
    const width = faceOf(element).width(want.text, element.size);
    const offset = rotate({ x: width / 2, y: BASELINE_OFFSET * element.size }, want.turn);
    return {
      text: element.text,
      box: {
        centre: { x: want.at.x + offset.x, y: want.at.y + offset.y },
        halfWidth: width / 2,
        halfHeight: BASELINE_OFFSET * element.size,
        rotation: want.turn,
      },
    };
  });
}

/** Texts that lie over another text, or closer than 5 mm to the edge of the paper. */
function textProblems(page: Page): string[] {
  const texts = page.elements
    .flatMap(flatten)
    .flatMap((e) => (e.kind === 'text' || e.kind === 'arc-text' ? [textBoxes(e)] : []));
  const outside = texts.flatMap((boxes) =>
    boxes
      .filter(({ box }) =>
        boxCorners(box).some(
          ({ x, y }) => Math.abs(x) > page.width / 2 - 5 || Math.abs(y) > page.height / 2 - 5,
        ),
      )
      .map(({ text }) => `${text} is outside`),
  );
  const overlapping = texts.flatMap((boxes, i) =>
    texts
      .slice(i + 1)
      .filter((other) => boxes.some((a) => other.some((b) => boxesOverlap(a.box, b.box))))
      .map((other) => `${boxes[0].text} lies over ${other[0].text}`),
  );
  return [...outside, ...overlapping];
}

describe('the PDF of Porto', () => {
  let pages: Page[];
  let pdf: Awaited<ReturnType<typeof readPdf>>;

  beforeAll(async () => {
    const porto = bySlug('porto');
    pages = buildPages(porto, await loadRetes());
    pdf = await readPdf(await createPdf(porto, fonts));
  }, 30_000);

  const texts = (index: number) =>
    pdf.pages[index].paints.filter((paint): paint is PdfText => paint.kind === 'text');

  it('has five A4 pages', () => {
    expect(pdf.pages).toHaveLength(5);
    for (const { mediaBox } of pdf.pages) {
      const [left, bottom, width, height] = mediaBox.map((v) => v * MM_PER_POINT);
      expect([left, bottom]).toEqual([0, 0]);
      expect(width).toBeCloseTo(210, 3);
      expect(height).toBeCloseTo(297, 3);
    }
  });

  it.each([0, 1, 2, 3, 4])('paints every primitive of page %i where it is', (index) => {
    compare(pdf.pages[index].paints, pages[index]);
  });

  it('has a ruler of 100 mm on every page', () => {
    for (const { paints } of pdf.pages) {
      // The ticks of the ruler hang from a line 250 mm from the top of the paper.
      const top = 148.5 - 250;
      const ticks = paints.flatMap((paint) => {
        if (paint.kind !== 'path') return [];
        const [a, b] = paint.commands.map((c) => c.points[0]);
        return paint.commands.length === 2 && a.x === b.x && Math.abs(a.y - top) < TOLERANCE
          ? [a.x / MM_PER_POINT]
          : [];
      });
      expect(ticks).toHaveLength(101);
      expect(Math.max(...ticks) - Math.min(...ticks)).toBeCloseTo(100 / MM_PER_POINT, 3);
    }
  });

  it('draws the outer circle of the front and the back 190 mm across', () => {
    for (const { paints } of pdf.pages.slice(0, 2)) {
      const across = paints.flatMap((paint) =>
        paint.kind === 'path' && Math.abs(paint.width - STROKES.edge.width) < 1e-3
          ? // Fine enough to come within 0.002 mm of the leftmost and rightmost points.
            samples(paint, 64).map((p) => p.x / MM_PER_POINT)
          : [],
      );
      expect(
        Math.abs(Math.max(...across) - Math.min(...across) - 190 / MM_PER_POINT) * MM_PER_POINT,
      ).toBeLessThan(TOLERANCE);
    }
  });

  it('embeds both weights of Archivo, and no image', () => {
    expect(pdf.fonts).toHaveLength(2);
    expect(pdf.fonts.every((font) => font.embedded)).toBe(true);
    expect(pdf.hasImages).toBe(false);
  });

  it('keeps accents and signs as real text', () => {
    const written = pdf.pages.flatMap((_, i) => texts(i).map((t) => t.text)).join('\n');

    for (const character of ['á', 'ã', 'ç', 'é', 'í', 'ñ', '×', '°', '«', '»', '\u2212']) {
      expect(written).toContain(character);
    }
    expect(written).not.toContain('\ufffd');
  });

  it('prints the author line on every page, with a link on the address', () => {
    pdf.pages.forEach(({ links }, i) => {
      const line = texts(i).find((t) => t.text === AUTHOR_LINE)!;
      expect(links.map((link) => link.url)).toEqual([AUTHOR_URL]);
      const [link] = links;
      const from = line.start.x + faces[400].width(AUTHOR_LINE.replace(AUTHOR_URL, ''), line.size);
      expect(link.left).toBeCloseTo(from, 1);
      expect(link.right).toBeCloseTo(from + faces[400].width(AUTHOR_URL, line.size), 1);
      expect(link.bottom).toBeLessThan(line.start.y);
      expect(link.top).toBeGreaterThan(line.start.y + BASELINE_OFFSET * line.size);
      expect(link.bottom).toBeGreaterThanOrEqual(-148.5 + 5);
    });
  });

  it('names the file, its author and its language, and asks not to be rescaled', () => {
    // Text with characters outside Latin-1 would be UTF-16; these are Latin-1.
    expect(pdf.info).toContain('/Title (');
    expect(pdf.info).toContain('/Subject (');
    expect(pdf.info).toContain('/Author (Laura Acu\u00f1a)');
    expect(pdf.catalog).toContain('/Lang (pt-PT)');
    expect(pdf.catalog).toMatch(/\/PrintScaling \/None/);
  });

  it('keeps every text apart from the others and 5 mm from the edge, at its real width', () => {
    expect(pages.map(textProblems)).toEqual([[], [], [], [], []]);
  });
});

describe('turned groups', () => {
  it('turns lines, curves and texts around the origin', async () => {
    const page: Page = {
      width: 210,
      height: 297,
      elements: [
        {
          kind: 'group',
          name: 'outer',
          rotation: 0.4,
          children: [
            { kind: 'line', from: { x: 10, y: 0 }, to: { x: 40, y: 5 }, style: 'dial' },
            { kind: 'circle', centre: { x: 20, y: 10 }, radius: 5, style: 'twilight' },
            {
              kind: 'group',
              name: 'inner',
              rotation: 1.1,
              children: [
                {
                  kind: 'arc',
                  centre: { x: 5, y: -30 },
                  radius: 20,
                  start: 0.3,
                  sweep: 4,
                  style: 'axis',
                },
                {
                  kind: 'text',
                  text: 'Évora',
                  position: { x: -30, y: 20 },
                  size: 4,
                  anchor: 'end',
                  rotation: 0.2,
                  style: 'label',
                },
                {
                  kind: 'arc-text',
                  text: 'Março',
                  centre: { x: 0, y: 0 },
                  radius: 60,
                  angle: 1,
                  orientation: 'outward',
                  size: 3,
                  style: 'label',
                },
              ],
            },
          ],
        },
      ],
    };
    const details = { title: 'Test', author: 'Test', subject: 'Test', language: 'pt-PT' };
    const pdf = await readPdf(renderPdf([page], { fonts, details }));

    compare(pdf.pages[0].paints, page);
  });
});

describe('every municipality', () => {
  // Only the front and the titles depend on the municipality, so the rest is not built again.
  const empty: GroupPrimitive = { kind: 'group', name: 'empty', rotation: 0, children: [] };

  it('has a front and titles that fit, at their real widths', () => {
    const problems = municipalities.flatMap(({ name, latitude }) => {
      const text = pageTexts(name);
      const front = buildFront({
        latitude: toRadians(latitude),
        labels: {
          place: name,
          latitude: formatLatitude(latitude),
          north: 'N',
          south: 'S',
          east: 'E',
          west: 'O',
        },
      });
      const pages = [
        buildDiscPage({ drawing: front, text: text.front }),
        ...[text.back, text.rete, text.paperRete, text.parts].map((t) =>
          buildDiscPage({ drawing: empty, text: t }),
        ),
      ];
      return pages.flatMap(textProblems).map((problem) => `${name}: ${problem}`);
    });

    expect(municipalities).toHaveLength(308);
    expect(problems).toEqual([]);
  }, 120_000);

  const longest = municipalities.reduce((a, b) => (b.name.length > a.name.length ? b : a));
  const south = municipalities.reduce((a, b) => (b.latitude < a.latitude ? b : a));
  const north = municipalities.reduce((a, b) => (b.latitude > a.latitude ? b : a));

  it('writes a capital with an accent in a name', async () => {
    const pdf = await readPdf(await createPdf(bySlug('agueda'), fonts));
    const written = pdf.pages[0].paints.flatMap((p) => (p.kind === 'text' ? [p.text] : []));

    expect(written.join('')).toContain('\u00c1gueda');
  }, 30_000);

  it.each([longest, south, north])(
    'makes the PDF of $name',
    async (municipality) => {
      const pdf = await readPdf(await createPdf(municipality, fonts));
      const pages = buildPages(municipality, await loadRetes());

      expect(pdf.pages).toHaveLength(5);
      pages.forEach((page, i) => compare(pdf.pages[i].paints, page));
      expect(pages.map(textProblems)).toEqual([[], [], [], [], []]);
    },
    30_000,
  );
});
