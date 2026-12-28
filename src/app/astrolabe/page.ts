// A4 pages ready to print (docs/parts-spec.md, section 3, "Page"). The preview and the PDF render
// them as they are. A page follows the contract of primitives.ts, with the origin at the middle of
// the paper, +x right and +y up, in millimetres.

import { pointOnCircle } from './clip';
import { CHARACTER_WIDTH } from './label-placement';
import {
  BASELINE_OFFSET,
  type Colours,
  type GroupPrimitive,
  type PathCommand,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import type { Point } from './projection';
import { buildAlidade, buildRule, buildVane } from './rule-alidade';
import { textAt, wrapText } from './shapes';

export const PAGE = { width: 210, height: 297 };

export interface Page {
  width: number;
  height: number;
  elements: Primitive[];
  /** Colours by style name, on this page only. */
  colours?: Colours;
}

export interface PageText {
  title: string;
  /** Instructions under the title. They are wrapped to fit. */
  notes: string;
  /** The line at the foot of every page, with the address it links to. */
  author: { text: string; url: string };
}

export interface PartLabels {
  rule: string;
  alidade: string;
  pinholeVane: string;
  targetVane: string;
}

/** A point given from the left and from the top of the paper. */
export const fromCorner = (left: number, top: number): Point => ({
  x: left - PAGE.width / 2,
  y: PAGE.height / 2 - top,
});

/** Centre of the disc, the same on the front, the back and the rete. */
const DISC_CENTRE = fromCorner(105, 142);

const RULER = { length: 100, left: 55, top: 250, numberDrop: 7.5, numberSize: 2.6 };

/** A title too long for one line at `size` is written smaller, down to `smallest`. */
const TITLE = { top: 267.5, size: 4.4, smallest: 3.2 };
const NOTES = { top: 273.5, size: 3, lineHeight: 4.2, lines: 4 };
/** At the foot of the page, more than 5 mm from the edge of the paper. */
const AUTHOR = { top: 290.5, size: 2.2 };
/** Page numbers end this far from the left, on the baseline of the author line. */
const NUMBER = { right: 202, size: 3.5 };
const TEXT_WIDTH = 190;

/** Where each part goes on the page of loose parts: its origin, from the left and the top. */
const PART_PLACES = {
  rule: fromCorner(105, 50),
  alidade: fromCorner(105, 90),
  pinholeVane: fromCorner(51, 125),
  targetVane: fromCorner(115, 125),
};

/** The same drawing moved by `by`. */
export function translate(primitive: Primitive, by: Point): Primitive {
  const move = ({ x, y }: Point): Point => ({ x: x + by.x, y: y + by.y });
  switch (primitive.kind) {
    case 'line':
      return { ...primitive, from: move(primitive.from), to: move(primitive.to) };
    case 'circle':
    case 'arc':
    case 'arc-text':
      return { ...primitive, centre: move(primitive.centre) };
    case 'text':
      return { ...primitive, position: move(primitive.position) };
    case 'path':
      return {
        ...primitive,
        commands: primitive.commands.map((command): PathCommand => {
          switch (command.type) {
            case 'close':
              return command;
            case 'curve':
              return {
                type: 'curve',
                control1: move(command.control1),
                control2: move(command.control2),
                to: move(command.to),
              };
            default:
              return { type: command.type, to: move(command.to) };
          }
        }),
      };
    case 'group': {
      // The children are turned around the origin after they are moved, so undo that turn. A
      // group that is not turned is moved exactly, without rounding.
      const { rotation } = primitive;
      const origin = { centre: { x: 0, y: 0 }, radius: Math.hypot(by.x, by.y) };
      const local = rotation ? pointOnCircle(origin, Math.atan2(by.y, by.x) - rotation) : by;
      return { ...primitive, children: primitive.children.map((c) => translate(c, local)) };
    }
  }
}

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
  return { kind: 'group', name: 'ruler', rotation: 0, children };
}

/** The largest size, up to the usual one, at which the title fits on one line. */
function titleSize(title: string): number {
  const fits = TEXT_WIDTH / (title.length * CHARACTER_WIDTH);
  // Rounded down, so that it still fits.
  return Math.min(TITLE.size, Math.floor(fits * 100) / 100);
}

function authorLine({ text, url }: PageText['author']): GroupPrimitive {
  const position = fromCorner(PAGE.width / 2, AUTHOR.top);
  return {
    kind: 'group',
    name: 'author',
    rotation: 0,
    children: [{ ...textAt(text, position, AUTHOR.size), link: url }],
  };
}

/** The same page with its number at the bottom right. */
export function numbered(sheet: Page, number: number): Page {
  const baseline = AUTHOR.top + BASELINE_OFFSET * AUTHOR.size;
  const position = fromCorner(NUMBER.right, baseline - BASELINE_OFFSET * NUMBER.size);
  const text: TextPrimitive = { ...textAt(String(number), position, NUMBER.size), anchor: 'end' };
  return {
    ...sheet,
    elements: [
      ...sheet.elements,
      { kind: 'group', name: 'page-number', rotation: 0, children: [text] },
    ],
  };
}

/** Title and notes, below the ruler. */
function pageText({ title, notes }: PageText): GroupPrimitive {
  const size = titleSize(title);
  const noteLines = wrapText(notes, NOTES.size, TEXT_WIDTH);
  if (size < TITLE.smallest || noteLines.length > NOTES.lines) {
    throw new RangeError('The title or the notes do not fit on the page');
  }
  const centred = (value: string, top: number, size: number): TextPrimitive =>
    textAt(value, fromCorner(PAGE.width / 2, top), size);
  return {
    kind: 'group',
    name: 'page-text',
    rotation: 0,
    children: [
      { ...centred(title, TITLE.top, size), style: 'title' },
      ...noteLines.map((value, i) => centred(value, NOTES.top + i * NOTES.lineHeight, NOTES.size)),
    ],
  };
}

const page = (parts: Primitive[], text: PageText): Page => ({
  ...PAGE,
  elements: [...parts, ruler(), pageText(text), authorLine(text.author)],
});

/** A page of reading matter: no ruler, title or notes of its own, only the author line. */
export const buildSheet = (elements: Primitive[], author: PageText['author']): Page => ({
  ...PAGE,
  elements: [...elements, authorLine(author)],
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
