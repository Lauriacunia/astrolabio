// What the figures of the instructions share (docs/assembly-instructions.md, section 5): labels,
// callouts, arrows and the projection of real parts into a figure.
//
// A figure has its own axes, with the origin at its lower left corner, +x right and +y up, in
// millimetres. Line styles: `edge` for outlines, `fold` for folds, `dial` for thin and callout
// lines, `mark` for arrows.

import type { PathCommand, Primitive, StyleName, TextPrimitive } from './primitives';
import type { Point } from './projection';
import { arcToCubics, line } from './shapes';

export interface Figure {
  /** As in the references: «Fig. 1». */
  number: number;
  width: number;
  height: number;
  elements: Primitive[];
}

export const FIGURE_WIDTH = 80;
/** The smallest text of the document. */
export const LABEL_SIZE = 2.6;
const HEAD = { length: 1.6, spread: 0.45 };
const DOT = 0.4;

export function label(
  text: string,
  x: number,
  y: number,
  anchor: TextPrimitive['anchor'] = 'middle',
  style: StyleName = 'label',
): TextPrimitive {
  return {
    kind: 'text',
    text,
    position: { x, y },
    size: LABEL_SIZE,
    anchor,
    rotation: 0,
    style,
  };
}

/** A figure with its number in the upper left corner. */
export function figure(
  number: number,
  height: number,
  caption: string,
  elements: Primitive[],
): Figure {
  return {
    number,
    width: FIGURE_WIDTH,
    height,
    elements: [...elements, label(caption, 0, height - 2, 'start', 'strong')],
  };
}

export const at = (x: number, y: number): Point => ({ x, y });

export function path(points: readonly Point[], style: StyleName, closed = false): Primitive {
  const commands: PathCommand[] = points.map((to, i) => ({ type: i ? 'line' : 'move', to }));
  if (closed) commands.push({ type: 'close' });
  return { kind: 'path', commands, style };
}

export const rectangle = (
  left: number,
  bottom: number,
  right: number,
  top: number,
  style: StyleName = 'edge',
): Primitive =>
  path([at(left, bottom), at(right, bottom), at(right, top), at(left, top)], style, true);

export const circle = (
  centre: Point,
  radius: number,
  style: StyleName = 'edge',
  filled = false,
): Primitive => ({ kind: 'circle', centre, radius, style, filled });

/** A thin line from a label to what it names, ending in a dot. */
export const callout = (from: Point, to: Point): Primitive[] => [
  line(from.x, from.y, to.x, to.y, 'dial'),
  circle(to, DOT, 'dial', true),
];

/** The two strokes of an arrowhead at `tip`, which points away from `from`. */
export function arrowHead(from: Point, tip: Point): Primitive {
  const back = Math.atan2(from.y - tip.y, from.x - tip.x);
  const [a, b] = [-HEAD.spread, HEAD.spread].map((side) =>
    at(tip.x + HEAD.length * Math.cos(back + side), tip.y + HEAD.length * Math.sin(back + side)),
  );
  return path([a, tip, b], 'mark');
}

export const arrow = (from: Point, to: Point): Primitive[] => [
  line(from.x, from.y, to.x, to.y, 'mark'),
  arrowHead(from, to),
];

/** A map that scales, turns anticlockwise and then moves. */
export function similarity(scale: number, to: Point, rotation = 0): (p: Point) => Point {
  const cos = scale * Math.cos(rotation);
  const sin = scale * Math.sin(rotation);
  return ({ x, y }) => at(to.x + x * cos - y * sin, to.y + x * sin + y * cos);
}

/**
 * The lines of a part seen through an affine map, such as a `similarity` or a squeeze. Circles and
 * arcs become curves, which such a map keeps exact. Text is left out: it would be too small.
 */
export function project(
  elements: readonly Primitive[],
  map: (p: Point) => Point,
  style?: StyleName,
): Primitive[] {
  const mapped = (commands: readonly PathCommand[]): PathCommand[] =>
    commands.map((command): PathCommand => {
      if (command.type === 'close') return command;
      if (command.type !== 'curve') return { type: command.type, to: map(command.to) };
      return {
        type: 'curve',
        control1: map(command.control1),
        control2: map(command.control2),
        to: map(command.to),
      };
    });
  const drawn = (
    commands: readonly PathCommand[],
    own: StyleName,
    filled?: boolean,
  ): Primitive => ({
    kind: 'path',
    commands: mapped(commands),
    style: style ?? own,
    ...(filled ? { filled } : {}),
  });

  return elements.flatMap((element): Primitive[] => {
    switch (element.kind) {
      case 'line':
        return [
          {
            kind: 'line',
            from: map(element.from),
            to: map(element.to),
            style: style ?? element.style,
          },
        ];
      case 'circle':
        return [
          drawn(
            [...arcToCubics(element.centre, element.radius, 0, 2 * Math.PI), { type: 'close' }],
            element.style,
            element.filled,
          ),
        ];
      case 'arc':
        return [
          drawn(
            arcToCubics(element.centre, element.radius, element.start, element.sweep),
            element.style,
          ),
        ];
      case 'path':
        return [drawn(element.commands, element.style, element.filled)];
      case 'group':
        // None of the parts that figures reuse has a turned group.
        return project(element.children, map, style);
      default:
        return [];
    }
  });
}
