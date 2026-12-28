// Geometry of the flat drawings that the two three-dimensional views share: the 3D view of the
// page and the drawing on the cover of the PDF.

import { toRadians } from './constants';
import type { GroupPrimitive, Primitive, StyleName } from './primitives';
import type { Point } from './projection';

/** Largest distance between a curve and the straight pieces that stand for it. */
export const CURVE_TOLERANCE = 0.02;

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

export type Leaf = Exclude<Primitive, GroupPrimitive>;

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
export function arcPoints(centre: Point, radius: number, start: number, sweep: number): Point[] {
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

/** The radius of the circle that carries the edge of the rete, for the film under its lines. */
export function reteRadius(rete: Primitive): number {
  const edge = placed(rete).find((e) => e.kind === 'circle' && e.style === 'rete-edge');
  if (edge?.kind !== 'circle') throw new Error('The rete has no edge');
  return edge.radius;
}
