// A4 pages ready to print (docs/parts-spec.md, section 3, "Page"). The preview and the PDF render
// them as they are. A page follows the contract of primitives.ts, with the origin at the middle of
// the paper, +x right and +y up, in millimetres.

import { PAGE, fromCorner, translate } from './paper';
import { paragraph, stack } from './layout';
import { FURNITURE_COLOURS, bracketed, numberDot, rounded, segment, words } from './page-kit';
import {
  type Colours,
  type GroupPrimitive,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import { buildAlidade, buildRule, buildVane } from './rule-alidade';
import { group, textAt } from './shapes';

export { PAGE, fromCorner, translate } from './paper';

export interface Page {
  width: number;
  height: number;
  elements: Primitive[];
  /** Colours by style name, on this page only. */
  colours?: Colours;
}

/** The line at the foot of every page, with the address it links to. */
export interface Author {
  text: string;
  url: string;
}

export interface PageText {
  /** What the page holds, between brackets at the top left. */
  label: string;
  /** Which astrolabe it is, at the top right. */
  place: string;
  /** Large, below the ruler. */
  heading: string;
  /** Numbered instructions beside the heading. */
  notes: readonly string[];
  /** In a box of its own above the ruler. */
  warning?: string;
  author: Author;
}

export interface PartLabels {
  rule: string;
  alidade: string;
  pinholeVane: string;
  targetVane: string;
}

/** Where each part goes on the page of loose parts: its origin, from the left and the top. */
const PART_PLACES = {
  rule: fromCorner(105, 50),
  alidade: fromCorner(105, 90),
  pinholeVane: fromCorner(51, 125),
  targetVane: fromCorner(115, 125),
};

/** Centre of the disc, the same on the front, the back and the rete. */
const DISC_CENTRE = fromCorner(105, 142);

const RULER = { length: 100, left: 55, top: 250, numberDrop: 7.5, numberSize: 2.6 };

const HEADER = { top: 12, left: 12, right: 198, size: 2.8 };
const HEADING = { left: 15, middle: 271, size: 9, width: 34 };
/** The notes, centred between `top` and `bottom` to the right of an upright hairline. */
const NOTES = { rule: 52, dot: 58, left: 62.5, width: 135.5, top: 261.5, bottom: 281, size: 3 };
const WARNING = { left: 40, top: 224, width: 130, height: 15 };
/** At the foot of the page, more than 5 mm from the edge of the paper. */
const AUTHOR = { left: 15, top: 288, size: 2.1 };
/** The page number, beside a short upright hairline. */
const NUMBER = { rule: 186, right: 195, middle: 286.5, size: 8 };

/** A 100 mm ruler to check that the page was printed at full size. */
function ruler(): GroupPrimitive {
  const { length, left, top, numberDrop, numberSize } = RULER;
  const start = fromCorner(left, top);
  const children: Primitive[] = [
    { kind: 'line', from: start, to: { x: start.x + length, y: start.y }, style: 'dial' },
  ];
  for (let mm = 0; mm <= length; mm++) {
    const x = start.x + mm;
    const tick = mm % 10 === 0 ? 4.5 : mm % 5 === 0 ? 3 : 2;
    children.push({
      kind: 'line',
      from: { x, y: start.y },
      to: { x, y: start.y - tick },
      style: mm % 10 === 0 ? 'dial' : 'dial-tick',
    });
    if (mm % 10 === 0) {
      children.push(textAt(String(mm), { x, y: start.y - numberDrop }, numberSize));
    }
  }
  return group('ruler', children);
}

function authorLine({ text, url }: Author): GroupPrimitive {
  const line = words(text, AUTHOR.left, AUTHOR.top, { size: AUTHOR.size, style: 'muted' });
  return group('author', [{ ...line, link: url }]);
}

/** The same page with its number at the bottom right. */
export function numbered(sheet: Page, number: number): Page {
  const { rule, right, middle, size } = NUMBER;
  const text: TextPrimitive = words(String(number), right, middle, {
    size,
    style: 'accent',
    anchor: 'end',
  });
  return {
    ...sheet,
    elements: [
      ...sheet.elements,
      group('page-number', [segment([rule, 281.5], [rule, 291]), text]),
    ],
  };
}

/** The labels at the top, and below the ruler the heading with its numbered notes. */
function furniture({ label, place, heading, notes, warning }: PageText): GroupPrimitive {
  const { top, left, right, size } = HEADER;
  const items = notes.map((note) =>
    paragraph(note, { width: NOTES.width, size: NOTES.size, lineHeight: NOTES.size * 1.3 }),
  );
  const gap = 1;
  const height = stack(items, gap).height;
  const room = NOTES.bottom - NOTES.top;
  if (height > room) throw new RangeError('The notes do not fit on the page');

  let at = NOTES.top + (room - height) / 2;
  const listed = items.flatMap((item, i) => {
    const line = at + (NOTES.size * 1.3) / 2;
    const drawn = [...numberDot(i + 1, NOTES.dot, line, 1.9), ...item.draw(NOTES.left, at)];
    at += item.height + gap;
    return drawn;
  });

  const boxed: Primitive[] = [];
  if (warning) {
    const text = paragraph(warning, {
      width: WARNING.width - 8,
      size: 3.6,
      bold: true,
      align: 'center',
    });
    const box = [WARNING.left, WARNING.top, WARNING.width, WARNING.height] as const;
    boxed.push(
      rounded(...box, 'tint', { filled: true }),
      rounded(...box, 'box-thick'),
      ...text.draw(WARNING.left + 4, WARNING.top + (WARNING.height - text.height) / 2),
    );
  }

  return group('page-text', [
    words(bracketed(label), left, top, { size, style: 'accent' }),
    words(place.toUpperCase(), right, top, { size, style: 'accent', anchor: 'end' }),
    words(`${RULER.length}\u00a0mm`, RULER.left + RULER.length + 3, RULER.top + 3, {
      size: 3.4,
      style: 'accent-strong',
    }),
    words(heading, HEADING.left, HEADING.middle, {
      size: HEADING.size,
      width: HEADING.width,
      style: 'accent-strong',
    }),
    segment([NOTES.rule, 264], [NOTES.rule, NOTES.bottom]),
    ...listed,
    ...boxed,
  ]);
}

const page = (parts: Primitive[], text: PageText): Page => ({
  ...PAGE,
  elements: [...parts, ruler(), furniture(text), authorLine(text.author)],
  colours: FURNITURE_COLOURS,
});

/** A page of reading matter: no ruler or notes of its own, only the author line. */
export const buildSheet = (elements: Primitive[], author: Author, colours?: Colours): Page => ({
  ...PAGE,
  elements: [...elements, authorLine(author)],
  ...(colours ? { colours } : {}),
});

/** The front, the back or the rete, with its pin at the common centre. */
export function buildDiscPage({ drawing, text }: { drawing: Primitive; text: PageText }): Page {
  return page([translate(drawing, DISC_CENTRE)], text);
}

/** The rule, the alidade and its two vanes. */
export function buildPartsPage({ labels, text }: { labels: PartLabels; text: PageText }): Page {
  return page(
    [
      translate(buildRule({ name: labels.rule }), PART_PLACES.rule),
      translate(buildAlidade({ name: labels.alidade }), PART_PLACES.alidade),
      translate(buildVane('pinhole', labels.pinholeVane), PART_PLACES.pinholeVane),
      translate(buildVane('target', labels.targetVane), PART_PLACES.targetVane),
    ],
    text,
  );
}
