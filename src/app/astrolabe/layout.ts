// Lays out running text, lists, frames and tables on a page, by the real widths of Archivo.
// Lengths are millimetres. A block is given its width, knows its height, and is drawn from the
// left and from the top of the paper.

import type { Figure } from './figure-kit';
import { textWidth } from './font-metrics';
import { fromCorner, translate } from './page';
import type { Primitive, StyleName, TextPrimitive } from './primitives';
import { group } from './shapes';

export interface Run {
  readonly text: string;
  readonly bold?: boolean;
  /** Makes the words a link. */
  readonly url?: string;
}

/** Plain text in which `**` turns bold on and off, or runs. */
export type Rich = string | readonly Run[];

export interface Block {
  readonly width: number;
  readonly height: number;
  draw(left: number, top: number): Primitive[];
}

export const BODY_SIZE = 3.5;
const LINE_HEIGHT = 4.6 / BODY_SIZE;

export interface TextOptions {
  width: number;
  size?: number;
  lineHeight?: number;
  bold?: boolean;
  align?: 'left' | 'center';
}

const toRuns = (content: Rich): readonly Run[] =>
  typeof content === 'string'
    ? content.split('**').map((text, i) => ({ text, bold: i % 2 === 1 }))
    : content;

/** Part of a line set in one style. */
interface Segment {
  text: string;
  bold: boolean;
  url?: string;
}

const widthOf = ({ text, bold }: Segment, size: number): number => textWidth(text, size, bold);

const sameStyle = (a: Segment, b: Segment): boolean => a.bold === b.bold && a.url === b.url;

/** Adds `next` to `segments`, joined to the last one if both are set alike. */
function append(segments: Segment[], next: Segment): void {
  const last = segments.at(-1);
  if (last && sameStyle(last, next)) {
    last.text += next.text;
  } else {
    segments.push({ ...next });
  }
}

/** A word with the space before it. It may change style half way, as in «link»). */
interface Word {
  space?: Segment;
  pieces: Segment[];
}

/** Words end at ordinary white space only, never at a non-breaking space. */
function words(runs: readonly Run[]): Word[] {
  const found: Word[] = [];
  let space: Segment | undefined;
  let open = false;
  for (const { text, bold = false, url } of runs) {
    for (const part of text.split(/([ \t\r\n]+)/)) {
      if (!part) continue;
      if (/^[ \t\r\n]/.test(part)) {
        space = { text: ' ', bold, url };
        open = false;
        continue;
      }
      if (!open) found.push({ space, pieces: [] });
      open = true;
      found.at(-1)!.pieces.push({ text: part, bold, url });
    }
  }
  return found;
}

function wrap(runs: readonly Run[], width: number, size: number): Segment[][] {
  const lines: Segment[][] = [];
  let taken = 0;
  for (const { space, pieces } of words(runs)) {
    const length = pieces.reduce((sum, piece) => sum + widthOf(piece, size), 0);
    if (length > width) {
      const word = pieces.map((piece) => piece.text).join('');
      throw new RangeError(`"${word}" is wider than the ${width} mm of its line`);
    }
    const gap = space ? widthOf(space, size) : 0;
    let line = lines.at(-1);
    if (line && taken + gap + length <= width) {
      if (space) append(line, space);
      taken += gap + length;
    } else {
      line = [];
      lines.push(line);
      taken = length;
    }
    for (const piece of pieces) append(line, piece);
  }
  return lines;
}

/** Left-aligned or centred running text, wrapped to `width`. */
export function paragraph(content: Rich, options: TextOptions): Block {
  const { width, size = BODY_SIZE, bold = false, align = 'left' } = options;
  const lineHeight = options.lineHeight ?? size * LINE_HEIGHT;
  const runs = toRuns(content).map((run) => ({ ...run, bold: bold || run.bold }));
  const lines = wrap(runs, width, size);

  return {
    width,
    height: lines.length * lineHeight,
    draw: (left, top) =>
      lines.flatMap((line, row) => {
        const length = line.reduce((sum, segment) => sum + widthOf(segment, size), 0);
        let along = align === 'center' ? (width - length) / 2 : 0;
        const middle = top + (row + 0.5) * lineHeight;
        return line.flatMap((segment): TextPrimitive[] => {
          const start = along;
          along += widthOf(segment, size);
          // SVG drops the spaces at the ends of a text, so they are left out and stepped over.
          const text = segment.text.replace(/^ +| +$/g, '');
          if (!text) return [];
          const before = segment.text.length - segment.text.replace(/^ +/, '').length;
          const style: StyleName = segment.bold ? 'strong' : 'label';
          const x = left + start + textWidth(' '.repeat(before), size, segment.bold);
          return [
            {
              kind: 'text',
              text,
              position: fromCorner(x, middle),
              size,
              anchor: 'start',
              rotation: 0,
              style,
              ...(segment.url ? { link: segment.url } : {}),
            },
          ];
        });
      }),
  };
}

export const space = (height: number): Block => ({ width: 0, height, draw: () => [] });

/** Blocks one under another, `gap` apart. */
export function stack(blocks: readonly Block[], gap = 0): Block {
  return {
    width: Math.max(0, ...blocks.map((block) => block.width)),
    height:
      blocks.reduce((sum, block) => sum + block.height, 0) + gap * Math.max(0, blocks.length - 1),
    draw: (left, top) => {
      let at = top;
      return blocks.flatMap((block) => {
        const drawn = block.draw(left, at);
        at += block.height + gap;
        return drawn;
      });
    },
  };
}

/** Two blocks side by side. */
export function columns(first: Block, second: Block, gap: number): Block {
  return {
    width: first.width + gap + second.width,
    height: Math.max(first.height, second.height),
    draw: (left, top) => [...first.draw(left, top), ...second.draw(left + first.width + gap, top)],
  };
}

export interface ListOptions extends TextOptions {
  /** Numbered from 1; bulleted if false. */
  numbered?: boolean;
  /** Room for the marker: the lines of an item hang this far in. */
  indent?: number;
  gap?: number;
}

/** A bulleted or numbered list with hanging indents. */
export function list(items: readonly Rich[], options: ListOptions): Block {
  const { numbered = false, indent = 5, gap = 0, width, size } = options;
  return stack(
    items.map((item, i) => {
      const marker = paragraph(numbered ? `**${i + 1}.**` : '•', { width: indent, size });
      const text = paragraph(item, { ...options, width: width - indent });
      return columns(marker, text, 0);
    }),
    gap,
  );
}

const rule = (
  [x1, y1]: readonly [number, number],
  [x2, y2]: readonly [number, number],
  style: StyleName,
): Primitive => ({ kind: 'line', from: fromCorner(x1, y1), to: fromCorner(x2, y2), style });

export interface FrameOptions {
  width: number;
  thick?: boolean;
  padding?: number;
}

/** A border around the block that `content` makes for the width left inside. */
export function frame(content: (width: number) => Block, options: FrameOptions): Block {
  const { width, thick = false, padding = 3 } = options;
  const inner = content(width - 2 * padding);
  const height = inner.height + 2 * padding;
  return {
    width,
    height,
    draw: (left, top) => [
      {
        kind: 'path',
        style: thick ? 'frame-thick' : 'frame',
        commands: [
          { type: 'move', to: fromCorner(left, top) },
          { type: 'line', to: fromCorner(left + width, top) },
          { type: 'line', to: fromCorner(left + width, top + height) },
          { type: 'line', to: fromCorner(left, top + height) },
          { type: 'close' },
        ],
      },
      ...inner.draw(left + padding, top + padding),
    ],
  };
}

export interface TableOptions {
  widths: readonly number[];
  size?: number;
  lineHeight?: number;
  /** Space above and below the text of a cell. */
  padding?: number;
  align?: TextOptions['align'];
  boldFirstRow?: boolean;
  boldFirstColumn?: boolean;
  /** Rows with a thick line above them. */
  thickAbove?: readonly number[];
}

/** A table with a line above and below every row. */
export function table(rows: readonly (readonly Rich[])[], options: TableOptions): Block {
  const { widths, padding = 0.8, thickAbove = [], align } = options;
  const inset = 1;
  const cells = rows.map((row, i) =>
    row.map((content, j) =>
      paragraph(content, {
        width: widths[j] - 2 * inset,
        size: options.size,
        lineHeight: options.lineHeight,
        align,
        bold: (options.boldFirstRow && i === 0) || (options.boldFirstColumn && j === 0),
      }),
    ),
  );
  const heights = cells.map((row) => Math.max(...row.map((c) => c.height)) + 2 * padding);
  const width = widths.reduce((sum, w) => sum + w, 0);

  return {
    width,
    height: heights.reduce((sum, h) => sum + h, 0),
    draw: (left, top) => {
      const elements: Primitive[] = [];
      let y = top;
      const line = (row: number): void => {
        const style = thickAbove.includes(row) ? 'frame-thick' : 'frame';
        elements.push(rule([left, y], [left + width, y], style));
      };
      cells.forEach((row, i) => {
        line(i);
        let x = left;
        row.forEach((cell, j) => {
          elements.push(...cell.draw(x + inset, y + padding));
          x += widths[j];
        });
        y += heights[i];
      });
      line(cells.length);
      return elements;
    },
  };
}

/** A figure of docs/assembly-instructions.md, section 5. */
export function figureBlock({ number, width, height, elements }: Figure): Block {
  return {
    width,
    height,
    draw: (left, top) => {
      const corner = fromCorner(left, top + height);
      return [translate(group(`figure-${number}`, elements), corner)];
    },
  };
}

export interface Column {
  left: number;
  top: number;
  bottom: number;
}

export interface Flowed {
  /** What each column holds. */
  elements: Primitive[][];
  /** Height left at the foot of each column. */
  free: number[];
}

/**
 * Fills the columns in turn with blocks that are not split, `gap` apart. A block that fits in none
 * of those left is an error.
 */
export function flow(blocks: readonly Block[], places: readonly Column[], gap: number): Flowed {
  const elements: Primitive[][] = places.map(() => []);
  const free = places.map(({ top, bottom }) => bottom - top);
  let column = 0;
  let y = places[0].top;
  blocks.forEach((block, i) => {
    while (y + block.height > places[column].bottom) {
      if (++column === places.length) {
        throw new RangeError(
          `The text does not fit on its page: block ${i + 1} of ${blocks.length}, ${block.height.toFixed(1)} mm high, has no room`,
        );
      }
      y = places[column].top;
    }
    elements[column].push(...block.draw(places[column].left, y));
    y += block.height;
    free[column] = places[column].bottom - y;
    y += gap;
  });
  return { elements, free };
}
