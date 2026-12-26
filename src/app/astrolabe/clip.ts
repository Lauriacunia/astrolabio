// Analytic clipping. Curves are cut into the arcs and segments that satisfy every constraint, so
// that no renderer needs a clip path and the SVG and the PDF get the same geometry.

import type { Circle, Point } from './projection';

export interface Constraint {
  circle: Circle;
  keep: 'inside' | 'outside';
}

/** An arc given by its start angle (anticlockwise from +x) and its anticlockwise sweep. */
export interface ArcSpan {
  start: number;
  sweep: number;
}

const FULL_TURN = 2 * Math.PI;
const TOLERANCE = 1e-9;
/**
 * Millimetres. An arc that misses less than this of its circle is the whole circle: it comes from
 * a circle that only touches another, and SVG would draw nothing between two ends so close.
 */
const CLOSED_GAP = 0.002;

export const inside = (circle: Circle): Constraint => ({ circle, keep: 'inside' });
export const outside = (circle: Circle): Constraint => ({ circle, keep: 'outside' });

export function pointOnCircle({ centre, radius }: Circle, angle: number): Point {
  return { x: centre.x + radius * Math.cos(angle), y: centre.y + radius * Math.sin(angle) };
}

function satisfies(point: Point, constraints: readonly Constraint[]): boolean {
  return constraints.every(({ circle, keep }) => {
    const excess = Math.hypot(point.x - circle.centre.x, point.y - circle.centre.y) - circle.radius;
    return keep === 'inside' ? excess <= TOLERANCE : excess >= -TOLERANCE;
  });
}

/** Points where two circles meet. Empty when they do not cross or are concentric. */
export function intersectCircles(a: Circle, b: Circle): Point[] {
  const dx = b.centre.x - a.centre.x;
  const dy = b.centre.y - a.centre.y;
  const distance = Math.hypot(dx, dy);
  if (distance < TOLERANCE) {
    return [];
  }
  const along = (distance * distance + a.radius * a.radius - b.radius * b.radius) / (2 * distance);
  const squared = a.radius * a.radius - along * along;
  if (squared < 0) {
    return [];
  }
  const across = Math.sqrt(squared);
  const x = a.centre.x + (along * dx) / distance;
  const y = a.centre.y + (along * dy) / distance;
  return [
    { x: x - (across * dy) / distance, y: y + (across * dx) / distance },
    { x: x + (across * dy) / distance, y: y - (across * dx) / distance },
  ];
}

/** Parts of a circle that satisfy every constraint. A single span of 2π is the whole circle. */
export function clipCircle(circle: Circle, constraints: readonly Constraint[]): ArcSpan[] {
  const cuts = constraints
    .flatMap((constraint) => intersectCircles(circle, constraint.circle))
    .map((p) => (Math.atan2(p.y - circle.centre.y, p.x - circle.centre.x) + FULL_TURN) % FULL_TURN)
    .sort((a, b) => a - b);

  if (cuts.length === 0) {
    return satisfies(pointOnCircle(circle, 0), constraints) ? [{ start: 0, sweep: FULL_TURN }] : [];
  }

  const spans: ArcSpan[] = [];
  cuts.forEach((start, index) => {
    const end = index + 1 < cuts.length ? cuts[index + 1] : cuts[0] + FULL_TURN;
    const sweep = end - start;
    if (sweep < TOLERANCE || !satisfies(pointOnCircle(circle, start + sweep / 2), constraints)) {
      return;
    }
    const previous = spans.at(-1);
    if (previous && Math.abs(previous.start + previous.sweep - start) < TOLERANCE) {
      previous.sweep += sweep;
    } else {
      spans.push({ start, sweep });
    }
  });

  // The last span may continue into the first one across angle zero.
  const first = spans[0];
  const last = spans.at(-1);
  if (
    first &&
    last &&
    first !== last &&
    Math.abs(last.start + last.sweep - FULL_TURN - first.start) < TOLERANCE
  ) {
    last.sweep += first.sweep;
    spans.shift();
  }
  return spans.map(({ start, sweep }) => ({
    start,
    sweep: (FULL_TURN - sweep) * circle.radius < CLOSED_GAP ? FULL_TURN : sweep,
  }));
}

/** Parts of the segment from `from` to `to` that satisfy every constraint. */
export function clipSegment(
  from: Point,
  to: Point,
  constraints: readonly Constraint[],
): [Point, Point][] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const a = dx * dx + dy * dy;
  const at = (t: number): Point => ({ x: from.x + t * dx, y: from.y + t * dy });

  const cuts = [0, 1];
  for (const { circle } of constraints) {
    const fx = from.x - circle.centre.x;
    const fy = from.y - circle.centre.y;
    const b = 2 * (fx * dx + fy * dy);
    const discriminant = b * b - 4 * a * (fx * fx + fy * fy - circle.radius ** 2);
    if (a > 0 && discriminant > 0) {
      const root = Math.sqrt(discriminant);
      cuts.push(...[(-b - root) / (2 * a), (-b + root) / (2 * a)].filter((t) => t > 0 && t < 1));
    }
  }
  cuts.sort((p, q) => p - q);

  const spans: [number, number][] = [];
  for (let index = 1; index < cuts.length; index++) {
    const start = cuts[index - 1];
    const end = cuts[index];
    if (end - start < TOLERANCE || !satisfies(at((start + end) / 2), constraints)) {
      continue;
    }
    const previous = spans.at(-1);
    if (previous && previous[1] === start) {
      previous[1] = end;
    } else {
      spans.push([start, end]);
    }
  }
  return spans.map(([start, end]) => [at(start), at(end)]);
}
