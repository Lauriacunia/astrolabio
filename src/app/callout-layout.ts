// Where the names of the parts go around the exploded view, in CSS pixels. No DOM or Angular.

import type { Insets, Pose } from './scene3d/framing';

export type Side = 'left' | 'right';
/** The stack runs down. `sides`: names left and right by turns. `column`: all on its right. */
export type Arrangement = 'sides' | 'column';

export interface Size {
  width: number;
  height: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface Placed extends Position {
  /** The hairline, from the point of the part to the name. */
  line: { from: Position; to: Position };
}

/** How the view is framed for a canvas: its pose, the room for names, and where they point. */
export interface Framing {
  rest: Pose;
  insets: Insets;
  /** One for each part, front to back. */
  sides: readonly Side[];
}

/** Length of the shortest hairline between a part and its name. */
export const SIDE_LEAD = 18;
/** Least room between two names. */
export const GAP = 8;
/** Room around the astrolabe. */
const EDGE = 8;
/** Where the hairline meets a name, from its top: the middle of the first line. */
const FIRST_LINE = 11;
/** A narrower canvas has all its names on one side: two columns would leave too little room. */
const SIDES_WIDTH = 520;
/** The stack stands on the vertical, seen from above, the front at the top. */
const REST: Pose = { yaw: 0, pitch: -0.98 };

export function arrangementOf({ width }: Size): Arrangement {
  return width >= SIDES_WIDTH ? 'sides' : 'column';
}

const widestOf = (labels: readonly Size[]): number =>
  Math.max(0, ...labels.map((label) => label.width));

export function framingOf(canvas: Size, labels: readonly Size[]): Framing {
  const column = arrangementOf(canvas) === 'column';
  const room = widestOf(labels) + SIDE_LEAD;
  return {
    rest: REST,
    insets: { top: EDGE, right: room, bottom: EDGE, left: column ? EDGE : room },
    // Front to back: the pin on the right, the rule on the left, and so on.
    sides: labels.map((_, i) => (column || i % 2 === 0 ? 'right' : 'left')),
  };
}

/**
 * Moves boxes along one axis, as little as a simple sweep can, so that they do not meet and stay
 * between 0 and `end`. Returns their new starts, in the order given.
 */
export function spread(starts: readonly number[], sizes: readonly number[], end: number): number[] {
  const order = starts.map((_, i) => i).sort((a, b) => starts[a] - starts[b]);
  const result = [...starts];
  let from = 0;
  for (const i of order) {
    result[i] = Math.max(starts[i], from);
    from = result[i] + sizes[i] + GAP;
  }
  let to = end;
  for (const i of [...order].reverse()) {
    result[i] = Math.max(0, Math.min(result[i], to - sizes[i]));
    to = result[i] - GAP;
  }
  return result;
}

/** A name for each anchor, beside it, in one straight column on each side. */
export function placeCallouts(
  canvas: Size,
  anchors: readonly Position[],
  labels: readonly Size[],
): Placed[] {
  const { sides } = framingOf(canvas, labels);
  const widest = widestOf(labels);
  const across = anchors.map((a) => a.x);
  // As near to the parts as the widest name allows, and the two columns never over each other.
  const two = sides.includes('left');
  const starts = Math.max(
    two ? widest + GAP : 0,
    Math.min(canvas.width - widest, Math.max(...across) + SIDE_LEAD),
  );
  const ends = Math.min(starts - GAP, Math.max(widest, Math.min(...across) - SIDE_LEAD));

  const placed: Placed[] = anchors.map((from) => ({ x: 0, y: 0, line: { from, to: from } }));
  for (const side of ['left', 'right'] as const) {
    const mine = anchors.map((_, i) => i).filter((i) => sides[i] === side);
    const ys = spread(
      mine.map((i) => anchors[i].y - FIRST_LINE),
      mine.map((i) => labels[i].height),
      canvas.height,
    );
    mine.forEach((i, n) => {
      const x = side === 'right' ? starts : ends - labels[i].width;
      const to = {
        x: side === 'right' ? starts - 4 : ends + 4,
        y: ys[n] + Math.min(FIRST_LINE, labels[i].height / 2),
      };
      placed[i] = { x, y: ys[n], line: { from: anchors[i], to } };
    });
  }
  return placed;
}
