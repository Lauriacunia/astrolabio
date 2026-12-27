// Helpers that build primitives.

import { clipCircle, clipSegment, type Constraint } from './clip';
import { textWidth } from './font-metrics';
import type {
  GroupPrimitive,
  PathCommand,
  Primitive,
  StyleName,
  TextPrimitive,
} from './primitives';
import type { Circle, Point } from './projection';

export function clippedCircle(
  circle: Circle,
  style: StyleName,
  constraints: readonly Constraint[],
): Primitive[] {
  return clipCircle(circle, constraints).map(({ start, sweep }) =>
    sweep >= 2 * Math.PI
      ? { kind: 'circle', centre: circle.centre, radius: circle.radius, style }
      : { kind: 'arc', centre: circle.centre, radius: circle.radius, start, sweep, style },
  );
}

export function clippedLine(
  from: Point,
  to: Point,
  style: StyleName,
  constraints: readonly Constraint[],
): Primitive[] {
  return clipSegment(from, to, constraints).map(([a, b]) => ({
    kind: 'line',
    from: a,
    to: b,
    style,
  }));
}

export function line(x1: number, y1: number, x2: number, y2: number, style: StyleName): Primitive {
  return { kind: 'line', from: { x: x1, y: y1 }, to: { x: x2, y: y2 }, style };
}

/** A group that is not turned. */
export function group(name: string, children: Primitive[]): GroupPrimitive {
  return { kind: 'group', name, rotation: 0, children };
}

/** Widest step of an arc that one cubic Bézier curve stands for. */
const ARC_STEP = Math.PI / 4;

/**
 * An arc as a move and cubic Bézier curves, for a renderer without arcs. Angles are radians,
 * anticlockwise from +x, and a negative sweep runs clockwise. Within 0.0005 mm of the circle at a
 * radius of 95 mm.
 */
export function arcToCubics(
  centre: Point,
  radius: number,
  start: number,
  sweep: number,
): PathCommand[] {
  // The margin keeps rounding from adding a step to a sweep of a whole number of steps.
  const steps = Math.max(1, Math.ceil(Math.abs(sweep) / ARC_STEP - 1e-9));
  const step = sweep / steps;
  // Length of the handles, as a fraction of the radius.
  const handle = (4 / 3) * Math.tan(step / 4);
  const at = (angle: number, along = 0): Point => ({
    x: centre.x + radius * (Math.cos(angle) - along * Math.sin(angle)),
    y: centre.y + radius * (Math.sin(angle) + along * Math.cos(angle)),
  });

  const curves = Array.from({ length: steps }, (_, i): PathCommand => {
    const from = start + i * step;
    const to = from + step;
    return { type: 'curve', control1: at(from, handle), control2: at(to, -handle), to: at(to) };
  });
  return [{ type: 'move', to: at(start) }, ...curves];
}

/** A label centred on `position`. */
export function textAt(text: string, position: Point, size: number, rotation = 0): TextPrimitive {
  return { kind: 'text', text, position, size, rotation, anchor: 'middle', style: 'label' };
}

/**
 * Greedy wrapping to lines no wider than `width`, by the widths of the font. Lines break at
 * ordinary white space only, never at a non-breaking space. A word wider than the line is an error.
 */
export function wrapText(value: string, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const word of value.split(/[ \t\r\n]+/).filter(Boolean)) {
    if (textWidth(word, size) > width) {
      throw new RangeError(`"${word}" is wider than the ${width} mm of its line`);
    }
    const joined = `${lines.at(-1)} ${word}`;
    if (lines.length && textWidth(joined, size) <= width) {
      lines[lines.length - 1] = joined;
    } else {
      lines.push(word);
    }
  }
  return lines;
}
