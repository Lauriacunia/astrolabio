// The exact outline of several shapes joined together, with other shapes cut out of them. Every
// boundary is a segment or an arc: each one is split where it meets the boundary of another shape,
// and a piece is kept when there is card on one side of it and none on the other.

import { intersectCircles, pointOnCircle } from './clip';
import type { Circle, Point } from './projection';

export type Edge =
  | { kind: 'segment'; from: Point; to: Point }
  | { kind: 'arc'; circle: Circle; start: number; sweep: number };

export interface Region {
  /** How far inside the shape a point is. Negative outside it. */
  depth(point: Point): number;
  edges: Edge[];
}

const FULL_TURN = 2 * Math.PI;
/** A point this close to the boundary of a shape is on it, not inside it. */
const DEPTH = 1e-7;
/** How far to each side of a boundary the card is looked for. */
const SIDE_STEP = 1e-6;
/**
 * Where a piece is looked at, from 0 to 1. Where it touches another shape at one of these points
 * the answer there is wrong, so the other two decide.
 */
const PROBES = [0.5, 0.21, 0.79];
/** Shorter pieces are rounding errors where two boundaries touch. */
const SHORTEST_PIECE = 1e-4;

const length = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
const angleTo = (centre: Point, p: Point): number => Math.atan2(p.y - centre.y, p.x - centre.x);
const turn = (angle: number): number => ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN;

/** A convex polygon with its corners in either order. */
export function polygon(corners: readonly Point[]): Region {
  const area = corners.reduce((sum, a, i) => {
    const b = corners[(i + 1) % corners.length];
    return sum + a.x * b.y - b.x * a.y;
  }, 0);
  const points = area < 0 ? [...corners].reverse() : corners;
  const edges = points.map((from, i) => ({ from, to: points[(i + 1) % points.length] }));
  return {
    depth: (p) =>
      Math.min(
        ...edges.map(
          ({ from, to }) =>
            ((to.x - from.x) * (p.y - from.y) - (to.y - from.y) * (p.x - from.x)) /
            length(from, to),
        ),
      ),
    edges: edges.map((edge) => ({ kind: 'segment', ...edge })),
  };
}

export function disc(circle: Circle): Region {
  return {
    depth: (p) => circle.radius - length(circle.centre, p),
    edges: [{ kind: 'arc', circle, start: 0, sweep: FULL_TURN }],
  };
}

/** Between two concentric circles. */
export function annulus(centre: Point, inner: number, outer: number): Region {
  return {
    depth: (p) => Math.min(length(centre, p) - inner, outer - length(centre, p)),
    edges: [inner, outer].map((radius) => ({
      kind: 'arc',
      circle: { centre, radius },
      start: 0,
      sweep: FULL_TURN,
    })),
  };
}

export function pointOnEdge(edge: Edge, t: number): Point {
  return edge.kind === 'segment'
    ? {
        x: edge.from.x + (edge.to.x - edge.from.x) * t,
        y: edge.from.y + (edge.to.y - edge.from.y) * t,
      }
    : pointOnCircle(edge.circle, edge.start + edge.sweep * t);
}

/** Points where the line through `from` and `to` meets a circle. */
function lineMeetsCircle(from: Point, to: Point, { centre, radius }: Circle): Point[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const a = dx * dx + dy * dy;
  const b = 2 * ((from.x - centre.x) * dx + (from.y - centre.y) * dy);
  const c = (from.x - centre.x) ** 2 + (from.y - centre.y) ** 2 - radius ** 2;
  const discriminant = b * b - 4 * a * c;
  if (discriminant <= 0) return [];
  return [-1, 1].map((sign) => {
    const t = (-b + sign * Math.sqrt(discriminant)) / (2 * a);
    return { x: from.x + t * dx, y: from.y + t * dy };
  });
}

/** Where the curves of two edges meet. Some points may lie beyond the ends of an edge. */
function meetings(a: Edge, b: Edge): Point[] {
  if (a.kind === 'arc') {
    return b.kind === 'arc'
      ? intersectCircles(a.circle, b.circle)
      : lineMeetsCircle(b.from, b.to, a.circle);
  }
  if (b.kind === 'arc') return lineMeetsCircle(a.from, a.to, b.circle);
  const ax = a.to.x - a.from.x;
  const ay = a.to.y - a.from.y;
  const bx = b.to.x - b.from.x;
  const by = b.to.y - b.from.y;
  const cross = ax * by - ay * bx;
  if (Math.abs(cross) < 1e-12) return [];
  const t = ((b.from.x - a.from.x) * by - (b.from.y - a.from.y) * bx) / cross;
  return [pointOnEdge(a, t)];
}

/** Where a point of the curve of `edge` falls along it, from 0 at its start to 1 at its end. */
function parameter(edge: Edge, p: Point): number {
  if (edge.kind === 'segment') {
    const dx = edge.to.x - edge.from.x;
    const dy = edge.to.y - edge.from.y;
    return ((p.x - edge.from.x) * dx + (p.y - edge.from.y) * dy) / (dx * dx + dy * dy);
  }
  return turn(angleTo(edge.circle.centre, p) - edge.start) / edge.sweep;
}

export function distanceToEdge(p: Point, edge: Edge): number {
  if (edge.kind === 'segment') {
    const t = Math.max(0, Math.min(1, parameter(edge, p)));
    return length(p, pointOnEdge(edge, t));
  }
  const { circle, start, sweep } = edge;
  return turn(angleTo(circle.centre, p) - start) <= sweep
    ? Math.abs(length(circle.centre, p) - circle.radius)
    : Math.min(length(p, pointOnEdge(edge, 0)), length(p, pointOnEdge(edge, 1)));
}

/** Unit normal of an edge at `t`. */
function normalAt(edge: Edge, t: number): Point {
  if (edge.kind === 'arc') {
    const angle = edge.start + edge.sweep * t;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  }
  const size = length(edge.from, edge.to);
  return { x: (edge.from.y - edge.to.y) / size, y: (edge.to.x - edge.from.x) / size };
}

/** The pieces of an edge, split at `others`, that satisfy `keep` at most of the probes. */
function pieces(
  edge: Edge,
  others: readonly Edge[],
  keep: (point: Point, normal: Point) => boolean,
): Edge[] {
  const cuts = [
    0,
    1,
    ...others
      .flatMap((other) => meetings(edge, other))
      .map((p) => parameter(edge, p))
      .filter((t) => t > 0 && t < 1),
  ].sort((a, b) => a - b);

  const size =
    edge.kind === 'segment' ? length(edge.from, edge.to) : edge.circle.radius * edge.sweep;
  const spans: [number, number][] = [];
  for (let i = 1; i < cuts.length; i++) {
    const [start, end] = [cuts[i - 1], cuts[i]];
    if ((end - start) * size < SHORTEST_PIECE) continue;
    const votes = PROBES.filter((probe) => {
      const t = start + (end - start) * probe;
      return keep(pointOnEdge(edge, t), normalAt(edge, t));
    }).length;
    if (2 * votes < PROBES.length) continue;
    const previous = spans.at(-1);
    if (previous && (start - previous[1]) * size < SHORTEST_PIECE) {
      previous[1] = end;
    } else {
      spans.push([start, end]);
    }
  }

  // A full circle may continue across its starting angle.
  const first = spans[0];
  const last = spans.at(-1);
  if (
    edge.kind === 'arc' &&
    edge.sweep === FULL_TURN &&
    first !== last &&
    first?.[0] === 0 &&
    last?.[1] === 1
  ) {
    last[1] += first[1];
    spans.shift();
  }

  return spans.map(([start, end]) =>
    edge.kind === 'segment'
      ? { kind: 'segment', from: pointOnEdge(edge, start), to: pointOnEdge(edge, end) }
      : {
          kind: 'arc',
          circle: edge.circle,
          start: edge.start + edge.sweep * start,
          sweep: edge.sweep * (end - start),
        },
  );
}

/** The boundary of the union of `parts` with every one of `cuts` taken away from it. */
export function unionOutline(parts: readonly Region[], cuts: readonly Region[] = []): Edge[] {
  const all = [...parts, ...cuts];
  const covers = (regions: readonly Region[], point: Point): boolean =>
    regions.some((region) => region.depth(point) > DEPTH);
  const isCard = (point: Point): boolean => covers(parts, point) && !covers(cuts, point);
  const edges = all.flatMap((region) => region.edges.map((edge) => ({ region, edge })));

  return edges.flatMap(({ region, edge }, index) => {
    const others = edges.filter((other) => other.region !== region).map((other) => other.edge);
    // A boundary that two shapes share is drawn once, by the first of them.
    const earlier = edges.slice(0, index).filter((other) => other.region !== region);
    return pieces(edge, others, (p, normal) => {
      const [left, right] = [SIDE_STEP, -SIDE_STEP].map((step) =>
        isCard({ x: p.x + normal.x * step, y: p.y + normal.y * step }),
      );
      return left !== right && !earlier.some((other) => distanceToEdge(p, other.edge) <= DEPTH);
    });
  });
}
