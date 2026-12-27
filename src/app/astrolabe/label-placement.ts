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
  /** Dots that a label could be taken to name. */
  stars: Circle[];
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
 * A label is clearly nearer its own dot when every other dot, whatever its size, is at least this
 * much farther from it.
 */
export const LABEL_LEAD = 0.8;

/** Distance from the centre of a box to its corners. */
const cornerReach = ({ halfWidth, halfHeight }: Box): number =>
  Math.sqrt(halfWidth * halfWidth + halfHeight * halfHeight);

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

// The next three tests run thousands of times while labels are placed, so they first rule out what
// is farther from the box than its corners reach.

export function boxTouchesDisc(box: Box, disc: Circle): boolean {
  const dx = disc.centre.x - box.centre.x;
  const dy = disc.centre.y - box.centre.y;
  if (dx * dx + dy * dy > (cornerReach(box) + disc.radius) ** 2) return false;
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
  const [from, to] = segment;
  const reach = cornerReach(box);
  const { x, y } = box.centre;
  if (
    (from.x < x - reach && to.x < x - reach) ||
    (from.x > x + reach && to.x > x + reach) ||
    (from.y < y - reach && to.y < y - reach) ||
    (from.y > y + reach && to.y > y + reach)
  ) {
    return false;
  }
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
  const dx = b.centre.x - a.centre.x;
  const dy = b.centre.y - a.centre.y;
  if (dx * dx + dy * dy > (cornerReach(a) + cornerReach(b)) ** 2) return false;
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

/** By how much the nearest other dot is farther from the label than its own dot. */
function lead(box: Box, own: Circle, stars: readonly Circle[]): number {
  const gap = dotGap(box, own);
  return Math.min(
    ...stars
      // A dot centred inside its own is drawn as part of it.
      .filter((s) => Math.hypot(s.centre.x - own.centre.x, s.centre.y - own.centre.y) >= own.radius)
      .map((s) => dotGap(box, s) - gap),
  );
}

/** Places to try: distances from the dot, and directions in degrees from the baseline. */
interface Search {
  gaps: readonly number[];
  directions: readonly number[];
}

/** The usual places, best first: the sides before the rest. */
const COARSE: Search = {
  gaps: [0.4, 0.2, 0.7, 1, 1.4, LABEL_GAP],
  directions: [
    0, 180, 90, 270, 45, 135, 315, 225, 20, 160, 340, 200, 70, 110, 290, 250, 10, 170, 350, 190, 30,
    150, 330, 210, 55, 125, 305, 235, 80, 100, 280, 260,
  ],
};

/** A closer look, only where none of the usual places is clearly nearer its own dot. */
const FINE: Search = {
  gaps: Array.from({ length: 17 }, (_, i) => LABEL_CLEARANCE + 0.05 + i * 0.1),
  directions: Array.from({ length: 72 }, (_, i) => i * 5),
};

/** Baselines every 5°: the last resort of a `required` label, tried at the usual places. */
const EVERY_TURN = Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36);

/**
 * A free place for a label of `text` next to a dot, clearly nearer that dot than any other. Where
 * there is none, `null`, or the least ambiguous free place if the label is `required`. The
 * baseline is kept tangent to the circle around the origin, so the label reads upright at the
 * top; where that does not fit, it is turned along the radius or halfway between the two, and a
 * `required` label may then take any other angle.
 */
export function placeLabel(
  text: string,
  size: number,
  anchor: Point,
  dotRadius: number,
  obstacles: Obstacles,
  limit: number,
  required = false,
): Box | null {
  const halfWidth = (text.length * size * CHARACTER_WIDTH) / 2;
  const halfHeight = size * 0.55;
  // Next to the pole there is no meaningful tangent.
  const tangent = Math.hypot(anchor.x, anchor.y) < 3 ? 0 : -Math.atan2(anchor.x, anchor.y);
  // The radial baseline that reads from left to right.
  const radial = tangent + (Math.sin(tangent) > 0 ? -Math.PI / 2 : Math.PI / 2);
  const own: Circle = { centre: anchor, radius: dotRadius };
  const halfway = (tangent + radial) / 2;
  const rotations = [tangent, radial, halfway, halfway + Math.PI / 2];
  // Clear places that cross a line, and places that are not clearly nearer this dot.
  // Written as a cast, or the compiler narrows it to `never` after the loops.
  let crossing = null as { box: Box; crossings: number } | null;
  let ambiguous: { box: Box; lead: number; crossings: number } | null = null;

  const searches = [
    { ...COARSE, rotations },
    { ...FINE, rotations },
    ...(required ? [{ ...COARSE, rotations: EVERY_TURN.map((turn) => tangent + turn) }] : []),
  ];

  for (const { gaps, directions, rotations } of searches) {
    for (const rotation of rotations) {
      const cos = Math.cos(rotation);
      const sin = Math.sin(rotation);
      for (const gap of gaps) {
        for (const direction of directions) {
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
          const ownGap = dotGap(box, own);
          if (ownGap < LABEL_CLEARANCE || ownGap > LABEL_GAP) continue;
          const crossings = obstacles.segments.filter((s) => boxCrossesSegment(box, s)).length;
          const margin = lead(box, own, obstacles.stars);
          if (margin >= LABEL_LEAD) {
            if (crossings === 0) return box;
            if (!crossing || crossings < crossing.crossings) crossing = { box, crossings };
          } else if (
            !ambiguous ||
            margin > ambiguous.lead + 1e-9 ||
            (margin > ambiguous.lead - 1e-9 && crossings < ambiguous.crossings)
          ) {
            ambiguous = { box, lead: margin, crossings };
          }
        }
      }
    }
    if (crossing) return crossing.box;
  }
  return required ? (ambiguous?.box ?? null) : null;
}
