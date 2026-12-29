import { MONTH_NAMES, SIGN_NAMES } from '../astrolabe/data/names';
import regularFile from '../../../public/fonts/archivo/Archivo-Regular.ttf' with {
  loader: 'binary',
};
import semiBoldFile from '../../../public/fonts/archivo/Archivo-SemiBold.ttf' with {
  loader: 'binary',
};
import {
  AUTHOR_LINE,
  AUTHOR_URL,
  DATA_CREDITS,
  pageTexts,
  titlePlace,
} from '../astrolabe/data/page-text';
import data from '../astrolabe/data/municipalities.json';
import type { Municipality } from '../astrolabe/data/types';
import { formatLatitude } from '../astrolabe/format';
import { buildFront } from '../astrolabe/front';
import { renderSvg } from '../astrolabe/svg';
import { toRadians } from '../astrolabe/constants';
import { buildBack } from '../astrolabe/back';
import { buildInstructions, buildOverview, buildTimeTable } from '../astrolabe/text-pages';
import { longestDay } from '../astrolabe/time-table';
import { boxCorners, boxesOverlap, type Box } from '../astrolabe/label-placement';
import { loadRetes } from '../astrolabe/load-retes';
import { buildDiscPage, type Page } from '../astrolabe/page';
import { buildPages, frontLabels, type PageName } from '../astrolabe/pages';
import { PAGE_NAMES as NAMES, pageNumber } from '../astrolabe/page-order';
import {
  BASELINE_OFFSET,
  LINE_ENDS,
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
      /** Where the baseline and the up direction of the letters go: (cos, sin) and (up). */
      axes: [number, number, number, number];
    };

/** A point or direction of the letters, mapped as the contract of primitives.ts says. */
function lettered(element: TextPrimitive, turn: number): (point: Point) => Point {
  const { matrix, rotation } = element;
  return (point) => {
    if (!matrix) return rotate(point, rotation + turn);
    const { x, y } = rotate(point, rotation);
    return rotate({ x: matrix.xx * x + matrix.xy * y, y: matrix.yx * x + matrix.yy * y }, turn);
  };
}

const axesOf = (map: (point: Point) => Point): [number, number, number, number] => {
  const [along, up] = [map({ x: 1, y: 0 }), map({ x: 0, y: 1 })];
  return [along.x, along.y, up.x, up.y];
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
      const before = share * faceOf(element).width(element.text, element.size);
      const map = lettered(element, turn);
      const offset = map({ x: -before, y: -BASELINE_OFFSET * element.size });
      const anchor = rotate(element.position, turn);
      const at = { x: anchor.x + offset.x, y: anchor.y + offset.y };
      return [{ kind: 'text', element, text: element.text, at, axes: axesOf(map) }];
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
        const axes = axesOf((point) => rotate(point, facing));
        return { kind: 'text', element, text: letter, at, axes };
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
      const filled =
        (want.element.kind === 'circle' || want.element.kind === 'path') && !!want.element.filled;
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
      const painted = [paint.cos, paint.sin, ...paint.up];
      if (painted.some((value, j) => Math.abs(value - want.axes[j]) > 1e-4)) {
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
    const [cos, sin, upX, upY] = want.axes;
    const up = BASELINE_OFFSET * element.size;
    const offset = { x: (width / 2) * cos + up * upX, y: (width / 2) * sin + up * upY };
    return {
      text: element.text,
      box: {
        centre: { x: want.at.x + offset.x, y: want.at.y + offset.y },
        // Words in another style, or with a link, follow on without a space: boxes that only
        // touch do not overlap.
        halfWidth: width / 2 - 0.001,
        halfHeight: BASELINE_OFFSET * element.size,
        rotation: Math.atan2(sin, cos),
      },
    };
  });
}

/** Texts that lie over another text, or closer than 5 mm to the edge of the paper. */
function textProblems(page: Page): string[] {
  const texts = page.elements
    .flatMap(flatten)
    // Texts with a matrix are engraved on the astrolabe of the cover, where layers overlap.
    .flatMap((e) =>
      e.kind === 'arc-text' || (e.kind === 'text' && !e.matrix) ? [textBoxes(e)] : [],
    );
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

const WITH_PARTS: readonly PageName[] = ['front', 'back', 'filmRete', 'paperRete', 'parts'];

describe('the PDF of Porto', () => {
  let pages: Record<PageName, Page>;
  let pdf: Awaited<ReturnType<typeof readPdf>>;

  beforeAll(async () => {
    const porto = bySlug('porto');
    pages = buildPages(porto, await loadRetes());
    pdf = await readPdf(await createPdf(porto, fonts));
  }, 30_000);

  const painted = (name: PageName) => pdf.pages[NAMES.indexOf(name)];

  const texts = (name: PageName) =>
    painted(name).paints.filter((paint): paint is PdfText => paint.kind === 'text');

  it('has ten A4 pages, in print order', () => {
    expect(Object.keys(pages)).toEqual(NAMES);
    expect(pdf.pages).toHaveLength(10);
    for (const { mediaBox } of pdf.pages) {
      const [left, bottom, width, height] = mediaBox.map((v) => v * MM_PER_POINT);
      expect([left, bottom]).toEqual([0, 0]);
      expect(width).toBeCloseTo(210, 3);
      expect(height).toBeCloseTo(297, 3);
    }
  });

  it.each(NAMES)('paints every primitive of the %s page where it is', (name) => {
    compare(painted(name).paints, pages[name]);
  });

  it('has a ruler of 100 mm on every page with parts', () => {
    for (const { paints } of WITH_PARTS.map(painted)) {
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
    for (const { paints } of [painted('front'), painted('back')]) {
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

  it('prints the numbers 1 to 9 at the same place, and none on the cover', () => {
    // Digits on the baseline of the author line.
    const numbers = NAMES.map((name) => {
      const author = texts(name).find((t) => t.text === AUTHOR_LINE)!;
      // The page number is the only large figure so low.
      return texts(name).filter(
        (t) => /^\d+$/.test(t.text) && Math.abs(t.start.y - author.start.y) < 1 && t.size > 7,
      );
    });

    expect(numbers[0]).toEqual([]);
    NAMES.slice(1).forEach((name, i) => {
      const [number, ...others] = numbers[i + 1];
      expect(others, name).toEqual([]);
      expect(number.text, name).toBe(String(pageNumber(name)));
      expect(number.text).toBe(String(i + 1));
      // Large, ending 15 mm from the right edge, more than 5 mm clear below.
      expect(number.size).toBeCloseTo(8, 3);
      expect(number.start.x + faces[400].width(number.text, 8)).toBeCloseTo(195 - 105, 2);
      expect(number.start.y + 148.5).toBeGreaterThan(5);
      const author = texts(name).find((t) => t.text === AUTHOR_LINE)!;
      expect(author.start.x + faces[400].width(AUTHOR_LINE, author.size)).toBeLessThan(
        number.start.x - 3,
      );
    });
  });

  // Acrobat may print the wrong sheet when the pages have labels of their own.
  it('gives the pages no labels of its own', () => {
    expect(pdf.catalog).not.toContain('/PageLabels');
  });

  it('colours nothing of the parts: only what surrounds them', () => {
    for (const name of WITH_PARTS) {
      const used = pages[name].elements
        .filter(
          (e) => e.kind !== 'group' || !['page-text', 'page-number', 'author'].includes(e.name),
        )
        .flatMap(flatten)
        .map((e) => e.style);
      expect(used.filter((style) => pages[name].colours?.[style])).toEqual([]);
    }
  });

  it('embeds both weights of Archivo, and no image', () => {
    expect(pdf.fonts).toHaveLength(2);
    expect(pdf.fonts.every((font) => font.embedded)).toBe(true);
    expect(pdf.hasImages).toBe(false);
  });

  it('keeps accents and signs as real text', () => {
    const written = NAMES.flatMap((name) => texts(name).map((t) => t.text)).join('\n');

    for (const character of ['á', 'ã', 'ç', 'é', 'í', 'ñ', '×', '°', '«', '»', '\u2212']) {
      expect(written).toContain(character);
    }
    expect(written).not.toContain('\ufffd');
  });

  it('prints the author line on every page, with a link on the address', () => {
    for (const name of NAMES) {
      const line = texts(name).find((t) => t.text === AUTHOR_LINE)!;
      const link = painted(name).links.find((l) => l.url === AUTHOR_URL)!;
      const from = line.start.x + faces[400].width(AUTHOR_LINE.replace(AUTHOR_URL, ''), line.size);
      expect(link.left).toBeCloseTo(from, 1);
      expect(link.right).toBeCloseTo(from + faces[400].width(AUTHOR_URL, line.size), 1);
      expect(link.bottom).toBeLessThan(line.start.y);
      expect(link.top).toBeGreaterThan(line.start.y + BASELINE_OFFSET * line.size);
      expect(link.bottom).toBeGreaterThanOrEqual(-148.5 + 5);
    }
  });

  it('links the words of the data credits on the first and last pages only', () => {
    const wanted = DATA_CREDITS.flatMap(({ url }) => (url ? [url] : []));
    for (const name of NAMES) {
      const urls = painted(name).links.map((link) => link.url);
      const credited = name === 'overview' || name === 'timeTable';
      // A link broken over two lines is written twice.
      expect([...new Set(urls)].sort()).toEqual(
        [...new Set([AUTHOR_URL, ...(credited ? wanted : [])])].sort(),
      );
    }
  });

  it('puts each link over its own words, those broken over two lines included', () => {
    for (const name of ['overview', 'timeTable'] as const) {
      const linked = pages[name].elements
        .flatMap(flatten)
        .flatMap((e) => (e.kind === 'text' && e.link && e.link !== AUTHOR_URL ? [e] : []));
      const links = painted(name).links.filter((l) => l.url !== AUTHOR_URL);

      expect(links.map((l) => l.url)).toEqual(linked.map((t) => t.link));
      linked.forEach((text, i) => {
        const width = faceOf(text).width(text.text, text.size);
        expect(links[i].left).toBeCloseTo(text.position.x, 1);
        expect(links[i].right).toBeCloseTo(text.position.x + width, 1);
        expect(links[i].bottom).toBeLessThan(text.position.y);
        expect(links[i].top).toBeGreaterThan(text.position.y);
      });
    }
  });

  it('has the same texts, links and dashed lines in the SVG of every page', () => {
    for (const name of NAMES.filter((n) => !WITH_PARTS.includes(n))) {
      const svg = new DOMParser().parseFromString(
        renderSvg(pages[name].elements, { size: { width: 210, height: 297 } }),
        'image/svg+xml',
      );
      const elements = pages[name].elements.flatMap(flatten);

      expect([...svg.querySelectorAll('text')].map((t) => t.textContent)).toEqual(
        elements.flatMap((e) => (e.kind === 'text' ? [e.text] : [])),
      );
      expect([...svg.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(
        elements.flatMap((e) => (e.kind === 'text' && e.link ? [e.link] : [])),
      );
      expect(svg.querySelectorAll('[stroke-dasharray]')).toHaveLength(
        // A fill keeps the dashes of the line before it, which paint nothing.
        painted(name).paints.filter((p) => p.kind === 'path' && !p.filled && p.dash.length).length,
      );
    }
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
    expect(Object.values(pages).flatMap(textProblems)).toEqual([]);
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
  // The front, the titles and the pages of text depend on the municipality. The other drawings do
  // not, so they are not built again.
  const empty: GroupPrimitive = { kind: 'group', name: 'empty', rotation: 0, children: [] };

  it('has a front and titles that fit, at their real widths', async () => {
    const retes = await loadRetes();
    const back = buildBack({ labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: '' } });
    const problems = municipalities.flatMap((municipality) => {
      const { name, latitude, longitude, timeZone } = municipality;
      const text = pageTexts(name);
      const front = buildFront({
        latitude: toRadians(latitude),
        labels: frontLabels({ name, latitude }),
      });
      const pages = [
        buildDiscPage({ drawing: front, text: text.front }),
        ...[text.back, text.rete, text.paperRete, text.parts].map((t) =>
          buildDiscPage({ drawing: empty, text: t }),
        ),
        buildOverview({
          place: name,
          latitude: formatLatitude(latitude),
          stars: 25,
          openings: 11,
          retes,
        }).page,
        ...buildInstructions({
          place: name,
          openings: 11,
          latitude,
          paperRete: retes.paper,
          front,
          back,
          ...longestDay(latitude),
        }).map((built) => built.page),
        buildTimeTable({ place: name, longitude, timeZone }).page,
      ];
      return pages.flatMap(textProblems).map((problem) => `${name}: ${problem}`);
    });

    expect(municipalities).toHaveLength(308);
    expect(problems).toEqual([]);
  }, 120_000);

  it('keeps the pages of the two Lagoas, titled with their district, free of overlaps', async () => {
    const retes = await loadRetes();
    const lagoas = municipalities.filter((m) => m.name === 'Lagoa');
    const problems = lagoas.flatMap((m) =>
      Object.values(buildPages(m, retes, titlePlace(m, municipalities))).flatMap(textProblems),
    );

    expect(lagoas).toHaveLength(2);
    expect(problems).toEqual([]);
  }, 30_000);

  const longest = municipalities.reduce((a, b) => (b.name.length > a.name.length ? b : a));
  const south = municipalities.reduce((a, b) => (b.latitude < a.latitude ? b : a));
  const north = municipalities.reduce((a, b) => (b.latitude > a.latitude ? b : a));

  it('writes a capital with an accent in a name', async () => {
    const pdf = await readPdf(await createPdf(bySlug('agueda'), fonts));
    const written = pdf.pages[1].paints.flatMap((p) => (p.kind === 'text' ? [p.text] : []));

    expect(written.join('')).toContain('\u00c1gueda');
  }, 30_000);

  it.each([longest, south, north])(
    'makes the PDF of $name',
    async (municipality) => {
      const pdf = await readPdf(await createPdf(municipality, fonts));
      const pages = buildPages(municipality, await loadRetes());

      expect(pdf.pages).toHaveLength(10);
      Object.values(pages).forEach((page, i) => compare(pdf.pages[i].paints, page));
      expect(Object.values(pages).flatMap(textProblems)).toEqual([]);
    },
    30_000,
  );
});

const details = { title: 'Test', author: 'Test', subject: 'Test', language: 'pt-PT' };

const pageOf = (...elements: Primitive[]): Page => ({ width: 210, height: 297, elements });

const textsOf = (paints: (PdfPath | PdfText)[]): PdfText[] =>
  paints.flatMap((p) => (p.kind === 'text' ? [p] : []));

describe('unusual shapes', () => {
  const arc = (start: number, sweep: number): Primitive => ({
    kind: 'arc',
    centre: { x: 4, y: -9 },
    radius: 60,
    start,
    sweep,
    style: 'axis',
  });

  it('draws arcs across 0°, tiny, almost full and with negative or large angles', async () => {
    const page = pageOf(
      arc(6.1, 0.5),
      arc(1, 1e-4),
      arc(2, 2 * Math.PI - 1e-4),
      arc(-7.5, 1),
      arc(15, 3),
      { kind: 'circle', centre: { x: 1, y: 2 }, radius: 0.4, style: 'dial', filled: true },
      {
        kind: 'group',
        name: 'turned back more than a turn',
        rotation: -7,
        children: [arc(0, 2)],
      },
    );

    const pdf = await readPdf(renderPdf([page], { fonts, details }));

    compare(pdf.pages[0].paints, page);
  });

  it('keeps the link over its words when the text is turned', async () => {
    const link = 'https://example.org';
    const element: TextPrimitive = {
      kind: 'text',
      text: `Ver ${link} aqui`,
      position: { x: 10, y: 20 },
      size: 4,
      anchor: 'middle',
      rotation: Math.PI / 2,
      style: 'label',
      link,
    };
    const page = pageOf({ kind: 'group', name: 'turned', rotation: 0.3, children: [element] });

    const pdf = await readPdf(renderPdf([page], { fonts, details }));

    const [{ start, cos, sin }] = textsOf(pdf.pages[0].paints);
    const from = faces[400].width('Ver ', element.size);
    const to = from + faces[400].width(link, element.size);
    const [box] = pdf.pages[0].links;
    // The middle of the letters at both ends of the address.
    for (const along of [from, to]) {
      const up = BASELINE_OFFSET * element.size;
      const x = start.x + along * cos - up * sin;
      const y = start.y + along * sin + up * cos;
      expect(x).toBeGreaterThanOrEqual(box.left - TOLERANCE);
      expect(x).toBeLessThanOrEqual(box.right + TOLERANCE);
      expect(y).toBeGreaterThanOrEqual(box.bottom - TOLERANCE);
      expect(y).toBeLessThanOrEqual(box.top + TOLERANCE);
    }
  });

  it('ends and joins lines as the preview does', async () => {
    const page = pageOf({
      kind: 'line',
      from: { x: 0, y: 0 },
      to: { x: 10, y: 0 },
      style: 'edge',
    });

    const pdf = await readPdf(renderPdf([page], { fonts, details }));

    const [path] = pdf.pages[0].paints as PdfPath[];
    // In a PDF, 0 is a butt cap and a miter join.
    expect(LINE_ENDS).toMatchObject({ cap: 'butt', join: 'miter' });
    expect(path.ends).toMatchObject({ cap: 0, join: 0 });
  });

  // jsPDF multiplies what it is given by the millimetre scale, though the limit is a ratio.
  it('ends lines as the preview does, with the same miter limit', async () => {
    const page = pageOf({
      kind: 'line',
      from: { x: 0, y: 0 },
      to: { x: 10, y: 0 },
      style: 'edge',
    });

    const pdf = await readPdf(renderPdf([page], { fonts, details }));

    const [path] = pdf.pages[0].paints as PdfPath[];
    expect(path.ends.miterLimit).toBeCloseTo(LINE_ENDS.miterLimit, 3);
  });
});

describe('characters of the font', () => {
  it('has a glyph for every character of every page of every municipality', async () => {
    const texts = Object.values(buildPages(bySlug('porto'), await loadRetes()))
      .flatMap((page) => page.elements.flatMap(flatten))
      .flatMap((e) => (e.kind === 'text' || e.kind === 'arc-text' ? [e.text] : []));
    for (const { name, latitude } of municipalities) {
      const { front, back, rete, paperRete, parts } = pageTexts(name);
      texts.push(name, formatLatitude(latitude));
      for (const { label, place, heading, notes } of [front, back, rete, paperRete, parts]) {
        texts.push(label, label.toUpperCase(), place.toUpperCase(), heading, ...notes);
      }
    }
    const characters = [...new Set(texts.join(''))];

    for (const face of [faces[400], faces[600]]) {
      expect(characters.filter((c) => !face.glyphOf(c))).toEqual([]);
    }
  });
});

// jsPDF leaves out any character that the font lacks, without an error, while the SVG preview
// shows it in a fallback font.
describe('a character without a glyph', () => {
  const written = (kind: 'text' | 'arc-text', value: string): Primitive =>
    kind === 'text'
      ? {
          kind,
          text: value,
          position: { x: 0, y: 0 },
          size: 5,
          anchor: 'start',
          rotation: 0,
          style: 'label',
        }
      : {
          kind,
          text: value,
          centre: { x: 0, y: 0 },
          radius: 50,
          angle: 0,
          orientation: 'outward',
          size: 5,
          style: 'label',
        };

  it.each([
    ['text', 'A\u2648B', 'U+2648'],
    ['arc-text', 'A\u2648B', 'U+2648'],
    ['text', 'A\u{1F31E}B', 'U+1F31E'],
  ] as const)('stops the PDF of a %s "%s", naming both', (kind, value, code) => {
    const character = [...value][1];

    expect(() => renderPdf([pageOf(written(kind, value))], { fonts, details })).toThrow(
      `The font has no glyph for "${character}" (${code}) in "${value}"`,
    );
  });
});

describe('titles of municipalities that share a name', () => {
  const shared = municipalities.filter((m) =>
    municipalities.some((o) => o !== m && o.name === m.name),
  );

  it('are only those of the two Lagoas', () => {
    expect(shared.map((m) => m.slug).sort()).toEqual(['lagoa-faro', 'lagoa-sao-miguel']);
  });

  it.each([...shared, bySlug('porto')])(
    'names $slug in every title, and keeps the plate as it is',
    async (municipality) => {
      const { name, districtOrIsland } = municipality;
      const expected = shared.includes(municipality) ? `${name}, ${districtOrIsland}` : name;

      const pdf = await readPdf(await createPdf(municipality, fonts));

      const texts = pdf.pages.map((page) => textsOf(page.paints).map((t) => t.text));
      expect(texts[0]).toContain(expected);
      for (const page of texts.slice(1)) {
        // Page 1 and the time table have no colon after the name; the cover has it bare.
        const named = [`(${expected})`, `· ${expected.toUpperCase()}`];
        expect(page.filter((t) => named.some((n) => t.includes(n))).length).toBeGreaterThan(0);
      }
      const pages = buildPages(municipality, await loadRetes(), expected);
      // The plate has the name alone.
      expect(pages.front.elements.flatMap(flatten)).toContainEqual(
        expect.objectContaining({ text: name }),
      );
      expect(Object.values(pages).flatMap(textProblems)).toEqual([]);
    },
    30_000,
  );
});

describe('the file', () => {
  const latin1 = (data: ArrayBuffer): string => new TextDecoder('latin1').decode(data);
  /** Without the two things that differ between two writings of the same PDF. */
  const stable = (data: ArrayBuffer): string =>
    latin1(data)
      .replace(/\/CreationDate \([^)]*\)/, '')
      .replace(/\/ID \[[^\]]*\]/, '');

  it('has a cross-reference table that points at every object', async () => {
    const source = latin1(await createPdf(bySlug('porto'), fonts));

    const table = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(source)![1]);
    const [header, count] = /^xref\r?\n0 (\d+)\r?\n/.exec(source.slice(table))!;
    const size = Number(count);
    const entries = [...source.slice(table + header.length).matchAll(/(\d{10}) \d{5} ([nf])/g)];

    expect(size).toBeGreaterThan(10);
    expect(entries).toHaveLength(size);
    entries.forEach(([, offset, use], id) => {
      if (use === 'n') expect(source.slice(Number(offset))).toMatch(new RegExp(`^${id} 0 obj`));
    });
  }, 30_000);

  it('gives every glyph the width of the font, by which viewers space the letters', async () => {
    const pdf = await readPdf(await createPdf(bySlug('agueda'), fonts));
    const wrong = new Set<string>();

    for (const text of pdf.pages.flatMap((page) => textsOf(page.paints))) {
      // The two weights have different widths: the bounding box tells which this is.
      const face = [faces[400], faces[600]].find(
        (f) => f.boundingBox.join() === text.font.boundingBox.join(),
      )!;
      for (const glyph of text.glyphs) {
        const wanted = face.advanceOfGlyph(glyph) * 1000;
        if (!(Math.abs(text.font.widths.get(glyph)! - wanted) <= 1)) {
          wrong.add(
            `${text.font.unicode.get(glyph)}: ${text.font.widths.get(glyph)} not ${wanted}`,
          );
        }
      }
    }

    expect([...wrong]).toEqual([]);
  }, 30_000);

  it('is not changed by the PDF of another municipality made before it', async () => {
    const first = await createPdf(bySlug('porto'), fonts);
    await createPdf(bySlug('evora'), fonts);

    const again = await createPdf(bySlug('porto'), fonts);

    expect(stable(again) === stable(first)).toBe(true);
  }, 30_000);
});
