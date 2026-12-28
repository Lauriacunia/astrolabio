// Where the names of the parts go around the exploded view, in CSS pixels. No DOM or Angular.

import type { Insets, Pose } from './scene3d/framing';

export type Side = 'top' | 'bottom' | 'right';
/** `rows`: the stack runs across, names above and below. `column`: it runs down, names beside. */
export type Arrangement = 'rows' | 'column';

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

/** Length of the hairline between a part and its name, above or below it. */
export const LEAD = 28;
/** The same beside it, where width is scarce. */
export const SIDE_LEAD = 18;
/** Least room between two names. */
export const GAP = 8;
/** Room around the astrolabe. */
const EDGE = 8;
/** Where the hairline meets a name beside it, from its top: the middle of the first line. */
const FIRST_LINE = 11;

const ROWS = { minWidth: 640, minRatio: 1.1 };
/** A low canvas runs across sooner: a column would leave the astrolabe very small. */
const LOW_ROWS = { maxHeight: 400, minWidth: 480, minRatio: 1.5 };
const REST: Record<Arrangement, Pose> = {
  rows: { yaw: -0.98, pitch: -0.22 },
  column: { yaw: -0.3, pitch: -0.98 },
};
/**
 * The side of each name in rows, front to back: away from the other parts. Above the body is its
 * throne, and below the alidade there is nothing.
 */
const IN_ROWS: readonly Side[] = ['top', 'bottom', 'bottom', 'top', 'bottom'];

export function arrangementOf({ width, height }: Size): Arrangement {
  const { minWidth, minRatio } = height < LOW_ROWS.maxHeight ? LOW_ROWS : ROWS;
  return width >= minWidth && width >= minRatio * height ? 'rows' : 'column';
}

export function framingOf(canvas: Size, labels: readonly Size[]): Framing {
  const arrangement = arrangementOf(canvas);
  const rest = REST[arrangement];
  if (arrangement === 'column') {
    const widest = Math.max(0, ...labels.map((label) => label.width));
    return {
      rest,
      insets: { top: EDGE, right: widest + SIDE_LEAD, bottom: EDGE, left: EDGE },
      sides: labels.map(() => 'right'),
    };
  }
  const tallest = Math.max(0, ...labels.map((label) => label.height)) + LEAD;
  return {
    rest,
    insets: { top: tallest, right: EDGE, bottom: tallest, left: EDGE },
    sides: labels.map((_, i) => IN_ROWS[i % IN_ROWS.length]),
  };
}

const within = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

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

/** A name for each anchor: beside it in a column, above or below it in rows. */
export function placeCallouts(
  canvas: Size,
  anchors: readonly Position[],
  labels: readonly Size[],
): Placed[] {
  const { sides } = framingOf(canvas, labels);

  if (arrangementOf(canvas) === 'column') {
    // One straight column, as near to the parts as the widest name allows.
    const widest = Math.max(0, ...labels.map((label) => label.width));
    const x = Math.max(
      0,
      Math.min(canvas.width - widest, Math.max(...anchors.map((a) => a.x)) + SIDE_LEAD),
    );
    const ys = spread(
      anchors.map((a) => a.y - FIRST_LINE),
      labels.map((label) => label.height),
      canvas.height,
    );
    return anchors.map((from, i) => ({
      x,
      y: ys[i],
      line: { from, to: { x: x - 4, y: ys[i] + Math.min(FIRST_LINE, labels[i].height / 2) } },
    }));
  }

  const placed: Placed[] = anchors.map((from, i) => {
    const { height } = labels[i];
    // Each side keeps to its half of the canvas, so that a name above never meets one below.
    const middle = canvas.height / 2;
    const y =
      sides[i] === 'top'
        ? within(from.y - LEAD - height, 0, middle - height)
        : within(from.y + LEAD, middle, canvas.height - height);
    return { x: 0, y, line: { from, to: from } };
  });
  for (const side of ['top', 'bottom'] as const) {
    const mine = anchors.map((_, i) => i).filter((i) => sides[i] === side);
    const xs = spread(
      mine.map((i) => anchors[i].x),
      mine.map((i) => labels[i].width),
      canvas.width,
    );
    mine.forEach((i, n) => {
      const { width, height } = labels[i];
      const to = {
        x: within(anchors[i].x, xs[n], xs[n] + width),
        y: side === 'top' ? placed[i].y + height : placed[i].y,
      };
      placed[i] = { x: xs[n], y: placed[i].y, line: { from: anchors[i], to } };
    });
  }
  return placed;
}
