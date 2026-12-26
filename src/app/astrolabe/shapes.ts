// Helpers that build primitives.

import { clipCircle, clipSegment, type Constraint } from './clip';
import { CHARACTER_WIDTH } from './label-placement';
import type { Primitive, StyleName, TextPrimitive } from './primitives';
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

/** A label centred on `position`. */
export function textAt(text: string, position: Point, size: number, rotation = 0): TextPrimitive {
  return { kind: 'text', text, position, size, rotation, anchor: 'middle', style: 'label' };
}

/** Greedy wrapping to lines no wider than `width`, by the estimated width of a character. */
export function wrapText(value: string, size: number, width: number): string[] {
  const limit = Math.floor(width / (size * CHARACTER_WIDTH));
  const lines: string[] = [];
  for (const word of value.split(/\s+/).filter(Boolean)) {
    const joined = `${lines.at(-1)} ${word}`;
    if (lines.length && joined.length <= limit) {
      lines[lines.length - 1] = joined;
    } else {
      lines.push(word);
    }
  }
  return lines;
}
