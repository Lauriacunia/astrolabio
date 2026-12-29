// The look around the parts and the reading matter: its colours and the shapes it is made of.
// Positions are millimetres from the left and from the top of the paper.

import { textWidth } from './font-metrics';
import { fromCorner } from './paper';
import {
  BASELINE_OFFSET,
  STROKES,
  weightOf,
  type Colours,
  type PathCommand,
  type Primitive,
  type StyleName,
  type TextPrimitive,
} from './primitives';
import { arcToCubics } from './shapes';

export const INK = '#12111a';
export const MUTED = '#5e5c70';
export const VIOLET = '#3d2be0';
export const TINT = '#ecebfd';

/** For the styles of the furniture only, so that the parts stay black. */
export const FURNITURE_COLOURS: Colours = {
  accent: VIOLET,
  'accent-strong': VIOLET,
  muted: MUTED,
  'on-dot': '#ffffff',
  tint: TINT,
  dot: VIOLET,
  grid: '#d5d1f6',
  hairline: VIOLET,
  box: VIOLET,
  'box-thick': VIOLET,
  path: VIOLET,
  mini: VIOLET,
};

/** For a page with no parts: words in ink, and every line drawing in violet. */
export const READING_COLOURS: Colours = {
  ...Object.fromEntries(Object.keys(STROKES).map((style) => [style, VIOLET])),
  label: INK,
  strong: INK,
  title: INK,
  'model-limb': '#ffffff',
  'model-blade': '#e4e1ff',
  'model-wall-1': '#5a49e6',
  'model-wall-2': '#6e5fea',
  'model-wall-3': '#8074ee',
  'model-wall-4': '#968cf2',
  'model-wall-5': '#aaa2f6',
  ...FURNITURE_COLOURS,
};

export interface WordOptions {
  size: number;
  style?: StyleName;
  anchor?: TextPrimitive['anchor'];
  /** The widest it may be: a longer text is written smaller. */
  width?: number;
}

/** One line of words, centred vertically `top` millimetres from the top of the paper. */
export function words(
  text: string,
  left: number,
  top: number,
  { size, style = 'label', anchor = 'start', width }: WordOptions,
): TextPrimitive {
  const widest = width ? width / textWidth(text, 1, weightOf(style) === 600) : size;
  // Rounded down, so that it still fits.
  const fitted = Math.min(size, Math.floor(widest * 100) / 100);
  return {
    kind: 'text',
    text,
    position: fromCorner(left, top),
    size: fitted,
    anchor,
    rotation: 0,
    style,
  };
}

/** Words that read upwards, with their baseline `left` mm from the side and starting at `top`. */
export function upright(
  text: string,
  left: number,
  top: number,
  size: number,
  style: StyleName,
): TextPrimitive {
  return {
    ...words(text, left - BASELINE_OFFSET * size, top, { size, style }),
    rotation: Math.PI / 2,
  };
}

export function segment(
  [x1, y1]: readonly [number, number],
  [x2, y2]: readonly [number, number],
  style: StyleName = 'hairline',
): Primitive {
  return { kind: 'line', from: fromCorner(x1, y1), to: fromCorner(x2, y2), style };
}

export function disc(left: number, top: number, radius: number): Primitive {
  return { kind: 'circle', centre: fromCorner(left, top), radius, style: 'dot', filled: true };
}

/** A violet dot with a number on it. */
export const numberDot = (
  value: number,
  left: number,
  top: number,
  radius: number,
): Primitive[] => [
  disc(left, top, radius),
  words(String(value), left, top, { size: radius * 1.15, style: 'on-dot', anchor: 'middle' }),
];

/** A rectangle with rounded corners. */
export function rounded(
  left: number,
  top: number,
  width: number,
  height: number,
  style: StyleName,
  { radius = 3, filled = false } = {},
): Primitive {
  const [x0, y1] = [left - 105, 148.5 - top];
  const [x1, y0] = [x0 + width, y1 - height];
  // The centres of the corners, anticlockwise from the top right one.
  const order = [
    { x: x1 - radius, y: y1 - radius },
    { x: x0 + radius, y: y1 - radius },
    { x: x0 + radius, y: y0 + radius },
    { x: x1 - radius, y: y0 + radius },
  ];
  const commands = order.flatMap((centre, i): PathCommand[] => {
    const [move, ...curves] = arcToCubics(centre, radius, (i * Math.PI) / 2, Math.PI / 2);
    if (move.type !== 'move') throw new Error('An arc starts with a move');
    return [i ? { type: 'line', to: move.to } : move, ...curves];
  });
  return { kind: 'path', commands: [...commands, { type: 'close' }], style, filled };
}

/** A label in capitals between brackets, as on the web page. */
export const bracketed = (text: string): string => `[\u00a0${text.toUpperCase()}\u00a0]`;
