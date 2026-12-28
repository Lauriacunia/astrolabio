// Turns drawing primitives into the data of the 3D scene: ribbons for the strokes, loops for the
// solid parts and positions for the texts. No Three.js, DOM or Angular.

import {
  arcPoints,
  placed,
  polylines,
  type Polyline,
  type Shape,
} from '../astrolabe/flat-geometry';
import {
  LINE_ENDS,
  STROKES,
  weightOf,
  type ArcTextPrimitive,
  type Primitive,
  type Stroke,
  type TextPrimitive,
} from '../astrolabe/primitives';
import type { Point } from '../astrolabe/projection';
import { COLOURS, LINE_SPREAD, type Theme } from './constants';

export type TextItem = (TextPrimitive | ArcTextPrimitive) & { colour: string; weight: number };

/** The dashes of a line, by lengths of dash and gap along it. */
function dashes({ points, closed }: Polyline, pattern: readonly number[]): Polyline[] {
  const path = closed ? [...points, points[0]] : points;
  const result: Polyline[] = [];
  let index = 0;
  let left = pattern[0];
  let current: Point[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    let from = path[i - 1];
    const to = path[i];
    let length = Math.hypot(to.x - from.x, to.y - from.y);
    while (length > left) {
      const t = left / length;
      from = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
      length -= left;
      if (index % 2 === 0) result.push({ points: [...current, from], closed: false });
      current = [from];
      index = (index + 1) % pattern.length;
      left = pattern[index];
    }
    left -= length;
    current.push(to);
  }
  if (index % 2 === 0 && current.length > 1) result.push({ points: current, closed: false });
  return result;
}

/**
 * Appends the triangles of a stroke, flat at height `z` and facing +z, with mitred corners. With a
 * `depth`, it also gets the two sides that go down from it.
 */
export function ribbon(
  out: number[],
  { points, closed }: Polyline,
  width: number,
  z: number,
  depth = 0,
): void {
  const count = points.length;
  if (count < 2) return;
  const half = width / 2;
  const normal = (a: Point, b: Point): Point => {
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  };
  const offsets = points.map((point, i) => {
    const before = closed || i > 0 ? normal(points[(i + count - 1) % count], point) : null;
    const after = closed || i < count - 1 ? normal(point, points[(i + 1) % count]) : null;
    const first = before ?? after!;
    const second = after ?? before!;
    const sum = { x: first.x + second.x, y: first.y + second.y };
    const projection = sum.x * first.x + sum.y * first.y;
    // Past the miter limit of the other renderers, the corner is left short.
    const sharp = projection < 2 / LINE_ENDS.miterLimit ** 2;
    const scale = sharp ? half : half / projection;
    const direction = sharp ? first : sum;
    return { x: direction.x * scale, y: direction.y * scale };
  });
  const side = (i: number, sign: number): Point => ({
    x: points[i].x + sign * offsets[i].x,
    y: points[i].y + sign * offsets[i].y,
  });

  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const j = (i + 1) % count;
    const [a, b, c, d] = [side(i, 1), side(i, -1), side(j, -1), side(j, 1)];
    out.push(a.x, a.y, z, b.x, b.y, z, c.x, c.y, z);
    out.push(a.x, a.y, z, c.x, c.y, z, d.x, d.y, z);
    if (!depth) continue;
    for (const [from, to] of [
      [d, a],
      [b, c],
    ]) {
      out.push(from.x, from.y, z, to.x, to.y, z - depth, to.x, to.y, z);
      out.push(from.x, from.y, z, from.x, from.y, z - depth, to.x, to.y, z - depth);
    }
  }
}

/** A disc as triangles facing +z. */
function fan(out: number[], centre: Point, radius: number, z: number): void {
  const rim = arcPoints(centre, radius, 0, 2 * Math.PI);
  for (let i = 1; i < rim.length; i++) {
    out.push(centre.x, centre.y, z, rim[i - 1].x, rim[i - 1].y, z, rim[i].x, rim[i].y, z);
  }
}

/** The width of a stroke of the drawing, as the 3D view draws it. */
export const screenWidth = (width: number): number => Math.hypot(width, LINE_SPREAD);

/** The triangles of every stroke and filled circle of a drawing, at height `z`. */
export function engraving(drawing: Primitive, z: number, depth = 0): number[] {
  const out: number[] = [];
  for (const element of placed(drawing)) {
    if (element.kind === 'circle' && element.filled) {
      fan(out, element.centre, element.radius, z);
      continue;
    }
    if (element.kind === 'text' || element.kind === 'arc-text') continue;
    const { width, dash }: Stroke = STROKES[element.style];
    for (const line of polylines(element)) {
      for (const piece of dash ? dashes(line, dash) : [line]) {
        ribbon(out, piece, screenWidth(width), z, depth);
      }
    }
  }
  return out;
}

export function texts(drawing: Primitive, colours: Theme['colours'] = COLOURS): TextItem[] {
  return placed(drawing).flatMap((element) =>
    element.kind === 'text' || element.kind === 'arc-text'
      ? [
          {
            ...element,
            colour: element.style.startsWith('rete-') ? colours.rete : colours.engraved,
            weight: weightOf(element.style),
          },
        ]
      : [],
  );
}

const JOINED = 0.01;
const meet = (a: Point, b: Point): boolean => Math.hypot(a.x - b.x, a.y - b.y) < JOINED;

/** The closed loops that the cut lines of a drawing make, each piece joined to the next. */
export function cutLoops(drawing: Primitive): Point[][] {
  const pieces = placed(drawing)
    .filter((element) => element.style === 'edge')
    .flatMap(polylines);
  const loops = pieces.filter((piece) => piece.closed).map((piece) => piece.points);
  const open = pieces.filter((piece) => !piece.closed).map((piece) => piece.points);
  while (open.length) {
    const loop = [...open.shift()!];
    while (!meet(loop[0], loop.at(-1)!)) {
      const end = loop.at(-1)!;
      const index = open.findIndex((p) => meet(p[0], end) || meet(p.at(-1)!, end));
      if (index < 0) throw new Error('The cut lines do not close');
      const [next] = open.splice(index, 1);
      loop.push(...(meet(next[0], end) ? next : [...next].reverse()).slice(1));
    }
    loop.pop();
    loops.push(loop);
  }
  return loops;
}

const area = (loop: readonly Point[]): number =>
  Math.abs(
    loop.reduce((sum, a, i) => {
      const b = loop[(i + 1) % loop.length];
      return sum + a.x * b.y - b.x * a.y;
    }, 0),
  ) / 2;

/** The solid of a part: its largest cut loop, with the others as holes. */
export function cutShape(drawing: Primitive): Shape {
  const [outline, ...holes] = cutLoops(drawing).sort((a, b) => area(b) - area(a));
  return { outline, holes };
}

/** The radius of the mark where the pin goes: that of the pin itself. */
export function pinRadius(tool: Primitive): number {
  const circles = placed(tool).flatMap((e) =>
    e.kind === 'circle' && !e.centre.x && !e.centre.y ? [e.radius] : [],
  );
  return Math.min(...circles);
}
