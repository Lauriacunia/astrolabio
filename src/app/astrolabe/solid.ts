// Turns flat drawings into solids and engraved planes, seen through a view. The result is made of
// drawing primitives, to be painted in the order given: walls that face away are left out, and
// opaque fills cover what is behind them.

import { placed, type Leaf } from './flat-geometry';
import { textWidth } from './font-metrics';
import {
  weightOf,
  type ArcTextPrimitive,
  type PathCommand,
  type PathPrimitive,
  type Primitive,
  type StyleName,
  type TextPrimitive,
} from './primitives';
import type { Point } from './projection';
import { arcToCubics } from './shapes';
import type { View } from './view';

/** A line or a curve of an outline, with where it starts. */
export interface Segment {
  from: Point;
  command: Extract<PathCommand, { type: 'line' | 'curve' }>;
}

export type Loop = Segment[];

/** Arcs of an outline are cut this small, so that the shade of a round wall changes smoothly. */
const FACET = Math.PI / 30;
/** Ends nearer than this are the same point. */
const JOINED = 0.01;
/** Towards the light, in the plane of the drawing: from above and a little from the left. */
const LIGHT: Point = { x: -0.35, y: 0.937 };
export const SHADES = 5;

const meet = (a: Point, b: Point): boolean => Math.hypot(a.x - b.x, a.y - b.y) < JOINED;

export function mapCommand(command: PathCommand, map: (point: Point) => Point): PathCommand {
  switch (command.type) {
    case 'close':
      return command;
    case 'curve':
      return {
        type: 'curve',
        control1: map(command.control1),
        control2: map(command.control2),
        to: map(command.to),
      };
    default:
      return { type: command.type, to: map(command.to) };
  }
}

/** A stroke or filled shape as path commands. */
function commandsOf(element: Exclude<Leaf, TextPrimitive | ArcTextPrimitive>): PathCommand[] {
  switch (element.kind) {
    case 'line':
      return [
        { type: 'move', to: element.from },
        { type: 'line', to: element.to },
      ];
    case 'circle':
      return [...arcToCubics(element.centre, element.radius, 0, 2 * Math.PI), { type: 'close' }];
    case 'arc':
      return arcToCubics(element.centre, element.radius, element.start, element.sweep);
    case 'path':
      return element.commands;
  }
}

/** The pieces of one outline element, each open or already closed. */
function segmentsOf(element: Leaf): Segment[] {
  if (element.kind === 'text' || element.kind === 'arc-text') return [];
  let commands: PathCommand[];
  if (element.kind === 'arc' || element.kind === 'circle') {
    const [start, sweep] =
      element.kind === 'arc' ? [element.start, element.sweep] : [0, 2 * Math.PI];
    const facets = Math.ceil(sweep / FACET);
    commands = Array.from({ length: facets }, (_, i) =>
      arcToCubics(element.centre, element.radius, start + (i * sweep) / facets, sweep / facets),
    ).flatMap((arc, i) => (i ? arc.slice(1) : arc));
  } else {
    commands = commandsOf(element);
  }

  const segments: Segment[] = [];
  let at: Point = { x: 0, y: 0 };
  let start = at;
  for (const command of commands) {
    if (command.type === 'close') {
      if (!meet(at, start)) segments.push({ from: at, command: { type: 'line', to: start } });
      at = start;
      continue;
    }
    if (command.type === 'move') start = command.to;
    else segments.push({ from: at, command });
    at = command.to;
  }
  return segments;
}

/** The same segment from its other end. */
function reversed({ from, command }: Segment): Segment {
  return {
    from: command.to,
    command:
      command.type === 'line'
        ? { type: 'line', to: from }
        : { type: 'curve', control1: command.control2, control2: command.control1, to: from },
  };
}

const reverseLoop = (loop: Loop): Loop => loop.map(reversed).reverse();

/** Twice the area inside a loop: positive when it runs anticlockwise. */
const signedArea = (loop: Loop): number =>
  loop.reduce((sum, { from, command }) => sum + from.x * command.to.y - command.to.x * from.y, 0);

/**
 * The closed loops that the cut lines (`edge`) of a drawing make: the largest first and
 * anticlockwise, the others, its holes, clockwise.
 */
export function loopsOf(drawing: Primitive): Loop[] {
  const pieces = placed(drawing)
    .filter((element) => element.style === 'edge')
    .map(segmentsOf);
  const loops: Loop[] = [];
  while (pieces.length) {
    let loop = pieces.shift()!;
    while (!meet(loop[0].from, loop.at(-1)!.command.to)) {
      const end = loop.at(-1)!.command.to;
      const index = pieces.findIndex(
        (p) => meet(p[0].from, end) || meet(p.at(-1)!.command.to, end),
      );
      if (index < 0) throw new Error('The cut lines do not close');
      const [next] = pieces.splice(index, 1);
      loop = [...loop, ...(meet(next[0].from, end) ? next : reverseLoop(next))];
    }
    loops.push(loop);
  }
  loops.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  return loops.map((loop, i) => (signedArea(loop) > 0 === (i === 0) ? loop : reverseLoop(loop)));
}

/** The loop of a circle, anticlockwise, or clockwise for a hole. */
export function circleLoop(centre: Point, radius: number, hole = false): Loop {
  const loop = segmentsOf({ kind: 'circle', centre, radius, style: 'edge' });
  return hole ? reverseLoop(loop) : loop;
}

/** A filled or stroked path through a list of commands. */
const path = (commands: PathCommand[], style: StyleName, filled = false): PathPrimitive => ({
  kind: 'path',
  commands,
  style,
  filled,
});

/** Loops laid flat at height `z`, seen through the view. */
export function flat(
  loops: readonly Loop[],
  z: number,
  view: View,
  style: StyleName,
  filled = true,
): PathPrimitive {
  const project = (point: Point) => view.project({ ...point, z });
  return path(
    loops.flatMap((loop) => [
      { type: 'move', to: project(loop[0].from) } as PathCommand,
      ...loop.map(({ command }) => mapCommand(command, project)),
      { type: 'close' },
    ]),
    style,
    filled,
  );
}

/** A segment of a wall that the reader sees. */
interface Facet {
  segment: Segment;
  shade: number;
}

/** The side of the segment that faces out of the solid, if it is turned towards the reader. */
function facet(segment: Segment, view: View): Facet | null {
  const { from, command } = segment;
  const length = Math.hypot(command.to.x - from.x, command.to.y - from.y) || 1;
  const normal = { x: (command.to.y - from.y) / length, y: (from.x - command.to.x) / length };
  if (view.depth({ ...normal, z: 0 }) <= 0) return null;
  const lit = (normal.x * LIGHT.x + normal.y * LIGHT.y + 1) / 2;
  // The light is not quite of length one, so a wall turned straight from it can fall just below 0.
  return { segment, shade: Math.max(1, Math.min(SHADES, 1 + Math.floor(lit * SHADES))) };
}

/** Neighbouring facets that all pass `same`, as runs. A loop is not cut where it starts. */
function runs(facets: readonly (Facet | null)[], same: (a: Facet, b: Facet) => boolean): Facet[][] {
  const starts = facets.findIndex((f, i) => {
    const before = facets.at(i - 1);
    return !f || !before || !same(before, f);
  });
  const found: Facet[][] = [];
  let open = false;
  for (let i = 0; i < facets.length; i++) {
    const current = facets[(Math.max(0, starts) + i) % facets.length];
    if (current && open && same(found.at(-1)!.at(-1)!, current)) found.at(-1)!.push(current);
    else if (current) found.push([current]);
    open = !!current;
  }
  return found;
}

export interface Extrusion {
  back: number;
  front: number;
  face: StyleName;
}

/**
 * A solid between two heights: its side walls that face the reader, their outline, and its front
 * face. Holes are loops that run clockwise.
 */
export function extrude(
  loops: readonly Loop[],
  { back, front, face }: Extrusion,
  view: View,
): Primitive[] {
  const at = (z: number) => (point: Point) => view.project({ ...point, z });
  const walls: { depth: number; shapes: Primitive[] }[] = [];
  const outlines: Primitive[] = [];

  for (const loop of loops) {
    const facets = loop.map((segment) => facet(segment, view));
    for (const run of runs(facets, (a, b) => a.shade === b.shade)) {
      const segments = run.map((f) => f.segment);
      const under = segments.map(reversed).reverse();
      const points = segments.map(({ command }) => command.to);
      const commands: PathCommand[] = [
        { type: 'move', to: at(front)(segments[0].from) },
        ...segments.map(({ command }) => mapCommand(command, at(front))),
        { type: 'line', to: at(back)(under[0].from) },
        ...under.map(({ command }) => mapCommand(command, at(back))),
        { type: 'close' },
      ];
      const style: StyleName = `model-wall-${run[0].shade as 1 | 2 | 3 | 4 | 5}`;
      walls.push({
        depth:
          points.reduce((sum, p) => sum + view.depth({ ...p, z: (back + front) / 2 }), 0) /
          points.length,
        shapes: [path(commands, style, true), path(commands, style)],
      });
    }
    // The lower edge of what is seen, and its two ends.
    for (const run of runs(facets, () => true)) {
      const [first, last] = [run[0].segment.from, run.at(-1)!.segment.command.to];
      const whole = run.length === loop.length;
      outlines.push(
        path(
          [
            { type: 'move', to: at(whole ? back : front)(first) },
            { type: 'line', to: at(back)(first) },
            ...run.map(({ segment }) => mapCommand(segment.command, at(back))),
            { type: 'line', to: at(whole ? back : front)(last) },
          ],
          'model-edge',
        ),
      );
    }
  }

  return [
    ...walls.sort((a, b) => a.depth - b.depth).flatMap((wall) => wall.shapes),
    ...outlines,
    flat(loops, front, view, face),
    flat(loops, front, view, 'model-edge', false),
  ];
}

/** The letters of a text along a circle, one by one, as the PDF renderer places them. */
function letters(element: ArcTextPrimitive): TextPrimitive[] {
  const { centre, radius, angle, orientation, size, style } = element;
  const bold = weightOf(style) === 600;
  const reading = orientation === 'outward' ? -1 : 1;
  const all = Array.from(element.text);
  const widths = all.map((letter) => textWidth(letter, size, bold));
  let along = -widths.reduce((sum, width) => sum + width, 0) / 2;
  return all.flatMap((text, i) => {
    const at = angle + (reading * (along + widths[i] / 2)) / radius;
    along += widths[i];
    if (!text.trim()) return [];
    return [
      {
        kind: 'text' as const,
        text,
        position: { x: centre.x + radius * Math.cos(at), y: centre.y + radius * Math.sin(at) },
        size,
        anchor: 'middle' as const,
        rotation: at + (reading * Math.PI) / 2,
        style,
      },
    ];
  });
}

/**
 * The strokes, fills and texts of a drawing on the plane at height `z`. Its cut lines are left
 * out: the outline of a solid draws them.
 */
export function engrave(drawing: Primitive, z: number, view: View): Primitive[] {
  const project = (point: Point) => view.project({ ...point, z });
  return placed(drawing).flatMap((element): Primitive[] => {
    if (element.style === 'edge') return [];
    switch (element.kind) {
      case 'arc-text':
        return letters(element).map((letter) => onPlane(letter, project, view));
      case 'text':
        return [onPlane(element, project, view)];
      default:
        return [
          path(
            commandsOf(element).map((command) => mapCommand(command, project)),
            element.style,
            (element.kind === 'circle' || element.kind === 'path') && !!element.filled,
          ),
        ];
    }
  });
}

const onPlane = (
  text: TextPrimitive,
  project: (point: Point) => Point,
  view: View,
): TextPrimitive => ({ ...text, position: project(text.position), matrix: view.plane });
