// Greedy placement of labels around points, avoiding what is already drawn.

import type { Circle, Point } from './projection';

/** A rectangle turned by `rotation` around its centre. */
export interface Box {
  centre: Point;
  halfWidth: number;
  halfHeight: number;
  rotation: number;
}

export interface Obstacles {
  /** Outlines that a label should not cross. */
  circles: Circle[];
  /** Filled areas that a label must not touch. */
  discs: Circle[];
  /** Placed labels and signs. */
  boxes: Box[];
  /** Lines that a label should not cross, but may if there is no other place. */
  segments: [Point, Point][];
}

/** Average width of a character as a fraction of the font size, on the generous side. */
export const CHARACTER_WIDTH = 0.58;

/** A label is never closer to the dot it names than this, nor farther than `LABEL_GAP`. */
export const LABEL_CLEARANCE = 0.15;
export const LABEL_GAP = 1.8;

/**
 * Another dot could be taken to be the named one unless it is at least `LABEL_LEAD` farther from
 * the label, or is small beside it: under `RIVAL_DOT` of its radius.
 */
export const LABEL_LEAD = 0.8;
export const RIVAL_DOT = 0.65;

/** Coordinates of `point` in the frame of the box. */
function local(box: Box, point: Point): Point {
  const dx = point.x - box.centre.x;
  const dy = point.y - box.centre.y;
  const cos = Math.cos(box.rotation);
  const sin = Math.sin(box.rotation);
  return { x: dx * cos + dy * sin, y: -dx * sin + dy * cos };
}

export function boxCorners({ centre, halfWidth, halfHeight, rotation }: Box): Point[] {
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => ({
    x: centre.x + sx * halfWidth * cos - sy * halfHeight * sin,
    y: centre.y + sx * halfWidth * sin + sy * halfHeight * cos,
  }));
}

function distanceToBox(box: Box, point: Point): number {
  const p = local(box, point);
  return Math.hypot(
    Math.max(Math.abs(p.x) - box.halfWidth, 0),
    Math.max(Math.abs(p.y) - box.halfHeight, 0),
  );
}

export function boxCrossesCircle(box: Box, circle: Circle): boolean {
  const farthest = Math.max(
    ...boxCorners(box).map((p) => Math.hypot(p.x - circle.centre.x, p.y - circle.centre.y)),
  );
  return distanceToBox(box, circle.centre) <= circle.radius && farthest >= circle.radius;
}

export function boxTouchesDisc(box: Box, disc: Circle): boolean {
  return distanceToBox(box, disc.centre) < disc.radius;
}

/** The part of a segment inside the box, as parameters from 0 to 1, or `null`. */
function insideBox(box: Box, [from, to]: [Point, Point]): [number, number] | null {
  const a = local(box, from);
  const b = local(box, to);
  let start = 0;
  let end = 1;
  for (const [p, delta, half] of [
    [a.x, b.x - a.x, box.halfWidth],
    [a.y, b.y - a.y, box.halfHeight],
  ]) {
    if (delta === 0) {
      if (Math.abs(p) > half) return null;
      continue;
    }
    const t1 = (-half - p) / delta;
    const t2 = (half - p) / delta;
    start = Math.max(start, Math.min(t1, t2));
    end = Math.min(end, Math.max(t1, t2));
  }
  return start <= end ? [start, end] : null;
}

export function boxCrossesSegment(box: Box, segment: [Point, Point]): boolean {
  return insideBox(box, segment) !== null;
}

/** What remains of a segment outside a box. */
export function cutSegment(box: Box, segment: [Point, Point]): [Point, Point][] {
  const cut = insideBox(box, segment);
  if (!cut) return [segment];
  const [from, to] = segment;
  const at = (t: number): Point => ({
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  });
  const parts: [Point, Point][] = [];
  if (cut[0] > 0) parts.push([from, at(cut[0])]);
  if (cut[1] < 1) parts.push([at(cut[1]), to]);
  return parts;
}

/** Separating axis test for two turned rectangles. */
export function boxesOverlap(a: Box, b: Box): boolean {
  return [a, b].every((frame) => {
    const other = frame === a ? b : a;
    const corners = boxCorners(other).map((corner) => local(frame, corner));
    const xs = corners.map((p) => p.x);
    const ys = corners.map((p) => p.y);
    return (
      Math.min(...xs) < frame.halfWidth &&
      Math.max(...xs) > -frame.halfWidth &&
      Math.min(...ys) < frame.halfHeight &&
      Math.max(...ys) > -frame.halfHeight
    );
  });
}

/** Distance from a label to the edge of a dot. */
export function dotGap(box: Box, dot: Circle): number {
  return distanceToBox(box, dot.centre) - dot.radius;
}

/** Directions from the star to try, in degrees from the baseline: the sides first. */
const DIRECTIONS = [
  0, 180, 90, 270, 45, 135, 315, 225, 20, 160, 340, 200, 70, 110, 290, 250, 10, 170, 350, 190, 30,
  150, 330, 210, 55, 125, 305, 235, 80, 100, 280, 260,
];

/**
 * A free place for a label of `text` next to a dot, or `null` if there is none that cannot be
 * read as naming another dot. The baseline is kept tangent to the circle around the origin, so
 * the label reads upright at the top; where that does not fit, it is turned along the radius or
 * halfway between the two.
 */
export function placeLabel(
  text: string,
  size: number,
  anchor: Point,
  dotRadius: number,
  obstacles: Obstacles,
  limit: number,
): Box | null {
  const halfWidth = (text.length * size * CHARACTER_WIDTH) / 2;
  const halfHeight = size * 0.55;
  // Next to the pole there is no meaningful tangent.
  const tangent = Math.hypot(anchor.x, anchor.y) < 3 ? 0 : -Math.atan2(anchor.x, anchor.y);
  // The radial baseline that reads from left to right.
  const radial = tangent + (Math.sin(tangent) > 0 ? -Math.PI / 2 : Math.PI / 2);
  let fallback: Box | null = null;
  let fewest = Infinity;

  const halfway = (tangent + radial) / 2;
  for (const rotation of [tangent, radial, halfway, halfway + Math.PI / 2]) {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    for (const gap of [0.4, 0.7, 1, 1.4, LABEL_GAP]) {
      for (const direction of DIRECTIONS) {
        const dx = Math.cos((direction * Math.PI) / 180);
        const dy = Math.sin((direction * Math.PI) / 180);
        // Distance at which the label clears the dot in this direction.
        const reach =
          dotRadius + gap + Math.min(halfWidth / Math.abs(dx), halfHeight / Math.abs(dy));
        const box: Box = {
          centre: {
            x: anchor.x + reach * (dx * cos - dy * sin),
            y: anchor.y + reach * (dx * sin + dy * cos),
          },
          halfWidth,
          halfHeight,
          rotation,
        };
        const blocked =
          boxCorners(box).some((p) => Math.hypot(p.x, p.y) > limit) ||
          obstacles.boxes.some((other) => boxesOverlap(box, other)) ||
          obstacles.discs.some((disc) => boxTouchesDisc(box, disc)) ||
          obstacles.circles.some((circle) => boxCrossesCircle(box, circle));
        if (blocked) continue;
        // The label must not look as if it named another star.
        const own = dotGap(box, { centre: anchor, radius: dotRadius });
        const ambiguous = obstacles.discs.some(
          (disc) =>
            disc.radius >= dotRadius * RIVAL_DOT &&
            // Not the star itself, nor the centre mark around Polaris.
            Math.hypot(disc.centre.x - anchor.x, disc.centre.y - anchor.y) >= disc.radius &&
            dotGap(box, disc) < own + LABEL_LEAD,
        );
        if (own < LABEL_CLEARANCE || own > LABEL_GAP || ambiguous) continue;
        const crossings = obstacles.segments.filter((s) => boxCrossesSegment(box, s)).length;
        if (crossings === 0) return box;
        if (crossings < fewest) {
          fewest = crossings;
          fallback = box;
        }
      }
    }
  }
  return fallback;
}
