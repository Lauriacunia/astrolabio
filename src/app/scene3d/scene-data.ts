// Turns drawing primitives into the data of the 3D scene: ribbons for the strokes, loops for the
// solid parts and positions for the texts. No Three.js, DOM or Angular.

import { toRadians } from '../astrolabe/constants';
import {
  LINE_ENDS,
  STROKES,
  weightOf,
  type ArcTextPrimitive,
  type Primitive,
  type Stroke,
  type StyleName,
  type TextPrimitive,
  type GroupPrimitive,
} from '../astrolabe/primitives';
import type { Point } from '../astrolabe/projection';
import { COLOURS, CURVE_TOLERANCE, LINE_SPREAD } from './constants';

export type TextItem = (TextPrimitive | ArcTextPrimitive) & { colour: string; weight: number };

export interface Polyline {
  points: Point[];
  closed: boolean;
}

export interface Shape {
  outline: Point[];
  holes: Point[][];
}

/** A vane folded into its wall, standing on the alidade. `u` runs across it and `v` up it. */
export interface Wall {
  /** Where the wall stands along the alidade, and the middle of its width across it. */
  x: number;
  y: number;
  /** Outline and pinhole, as `(u, v)`. */
  shape: Shape;
  /** Strokes on both faces of the wall, as `(u, v)`. */
  marks: { line: Polyline; style: StyleName }[];
}

type Leaf = Exclude<Primitive, GroupPrimitive>;

const turn = ({ x, y }: Point, angle: number): Point => ({
  x: x * Math.cos(angle) - y * Math.sin(angle),
  y: x * Math.sin(angle) + y * Math.cos(angle),
});

/** The primitives of a tree with the rotations of their groups applied, as the renderers do. */
export function placed(primitive: Primitive, angle = 0): Leaf[] {
  if (primitive.kind === 'group') {
    return primitive.children.flatMap((child) => placed(child, angle + primitive.rotation));
  }
  if (!angle) return [primitive];
  switch (primitive.kind) {
    case 'line':
      return [{ ...primitive, from: turn(primitive.from, angle), to: turn(primitive.to, angle) }];
    case 'circle':
      return [{ ...primitive, centre: turn(primitive.centre, angle) }];
    case 'arc':
      return [
        { ...primitive, centre: turn(primitive.centre, angle), start: primitive.start + angle },
      ];
    case 'arc-text':
      return [
        { ...primitive, centre: turn(primitive.centre, angle), angle: primitive.angle + angle },
      ];
    case 'text':
      return [
        {
          ...primitive,
          position: turn(primitive.position, angle),
          rotation: primitive.rotation + angle,
        },
      ];
    case 'path':
      return [
        {
          ...primitive,
          commands: primitive.commands.map((command) => {
            if (command.type === 'close') return command;
            if (command.type !== 'curve') return { ...command, to: turn(command.to, angle) };
            return {
              type: 'curve',
              control1: turn(command.control1, angle),
              control2: turn(command.control2, angle),
              to: turn(command.to, angle),
            };
          }),
        },
      ];
  }
}

/** Points along an arc, both ends included, close enough to it to pass for a curve. */
function arcPoints(centre: Point, radius: number, start: number, sweep: number): Point[] {
  const widest = 2 * Math.acos(1 - Math.min(1, CURVE_TOLERANCE / radius));
  const steps = Math.max(2, Math.ceil(Math.abs(sweep) / Math.min(widest, toRadians(8))));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = start + (sweep * i) / steps;
    return { x: centre.x + radius * Math.cos(angle), y: centre.y + radius * Math.sin(angle) };
  });
}

const BEZIER_STEPS = 8;

/** The lines that a primitive strokes or fills. Texts have none. */
export function polylines(primitive: Leaf): Polyline[] {
  switch (primitive.kind) {
    case 'line':
      return [{ points: [primitive.from, primitive.to], closed: false }];
    case 'circle': {
      const points = arcPoints(primitive.centre, primitive.radius, 0, 2 * Math.PI);
      points.pop();
      return [{ points, closed: true }];
    }
    case 'arc':
      return [
        {
          points: arcPoints(primitive.centre, primitive.radius, primitive.start, primitive.sweep),
          closed: false,
        },
      ];
    case 'path': {
      const lines: Polyline[] = [];
      for (const command of primitive.commands) {
        const current = lines.at(-1);
        if (command.type === 'move') lines.push({ points: [command.to], closed: false });
        else if (!current) continue;
        else if (command.type === 'close') current.closed = true;
        else if (command.type === 'line') current.points.push(command.to);
        else {
          const from = current.points.at(-1)!;
          const { control1, control2, to } = command;
          for (let step = 1; step <= BEZIER_STEPS; step++) {
            const t = step / BEZIER_STEPS;
            const s = 1 - t;
            const at = (axis: 'x' | 'y'): number =>
              s ** 3 * from[axis] +
              3 * s * s * t * control1[axis] +
              3 * s * t * t * control2[axis] +
              t ** 3 * to[axis];
            current.points.push({ x: at('x'), y: at('y') });
          }
        }
      }
      return lines;
    }
    default:
      return [];
  }
}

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

export function texts(drawing: Primitive): TextItem[] {
  return placed(drawing).flatMap((element) =>
    element.kind === 'text' || element.kind === 'arc-text'
      ? [
          {
            ...element,
            colour: element.style.startsWith('rete-') ? COLOURS.rete : COLOURS.engraved,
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

/** The radius of the circle that carries the edge of the rete, for the film under its lines. */
export function reteRadius(rete: Primitive): number {
  const edge = placed(rete).find((e) => e.kind === 'circle' && e.style === 'rete-edge');
  if (edge?.kind !== 'circle') throw new Error('The rete has no edge');
  return edge.radius;
}

/** The radius of the mark where the pin goes: that of the pin itself. */
export function pinRadius(tool: Primitive): number {
  const circles = placed(tool).flatMap((e) =>
    e.kind === 'circle' && !e.centre.x && !e.centre.y ? [e.radius] : [],
  );
  return Math.min(...circles);
}

/**
 * The wall of a vane, folded from its flat strip, and where the glue tabs of the alidade put it.
 * `side` is the half of the alidade on which it stands.
 */
export function vaneWall(strip: GroupPrimitive, alidade: GroupPrimitive, side: 1 | -1): Wall {
  const elements = placed(strip);
  const lines = elements.flatMap((e) => (e.kind === 'line' ? [e] : []));
  const folds = lines.filter((l) => l.style === 'fold').map((l) => l.from.x);
  const first = Math.min(...folds);
  const height = (Math.max(...folds) - first) / 2;
  const middle = first + height;
  const half = Math.max(...lines.map((l) => Math.abs(l.from.y)));
  // The diamond cut on the middle fold becomes a V in the top of the wall.
  const notch = lines
    .filter((l) => l.style === 'edge' && Math.abs(l.from.y) < half)
    .map((l) => l.from);
  const notchHalf = Math.max(...notch.map((p) => Math.abs(p.y)));
  const depth = middle - Math.min(...notch.map((p) => p.x));
  const folded = ({ x, y }: Point): Point => ({ x: y, y: x - first });

  const crossed = lines.some((l) => l.style === 'mark');
  const holes: Point[][] = [];
  const marks: Wall['marks'] = [];
  for (const element of elements) {
    if (element.style !== 'mark' || element.kind === 'text' || element.kind === 'arc-text')
      continue;
    for (const line of polylines(element)) {
      // One half of the folded strip is enough: the other falls on the same places.
      if (!line.points.every((p) => p.x > first && p.x < middle)) continue;
      const points = line.points.map(folded);
      // A strip with no cross has a circle at its sight point: the pinhole.
      const pierced = element.kind === 'circle' && !crossed;
      if (pierced) holes.push(points);
      else marks.push({ line: { points, closed: line.closed }, style: element.style });
    }
  }

  const tabs = placed({ ...alidade, rotation: 0 }).flatMap((e) =>
    e.kind === 'line' && e.style === 'dial' && e.from.x * side > 0 ? [e] : [],
  );
  // Three lines cross the two tabs: their ends, and between them the foot of the wall.
  const across = tabs.filter((l) => l.from.x === l.to.x);
  const [, x] = across.map((l) => l.from.x).sort((a, b) => a - b);
  const ys = across.flatMap((l) => [l.from.y, l.to.y]);

  return {
    x,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
    shape: {
      outline: [
        { x: -half, y: 0 },
        { x: half, y: 0 },
        { x: half, y: height },
        { x: notchHalf, y: height },
        { x: 0, y: height - depth },
        { x: -notchHalf, y: height },
        { x: -half, y: height },
      ],
      holes,
    },
    marks,
  };
}
