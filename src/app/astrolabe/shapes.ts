// Helpers that build clipped primitives.

import { clipCircle, clipSegment, type Constraint } from './clip';
import type { Primitive, StyleName } from './primitives';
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
