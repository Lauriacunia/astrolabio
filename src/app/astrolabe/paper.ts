// The A4 sheet: its size, points given from its top left corner and moving drawings on it.

import { pointOnCircle } from './clip';
import type { PathCommand, Primitive } from './primitives';
import type { Point } from './projection';

export const PAGE = { width: 210, height: 297 };

/** A point given from the left and from the top of the paper. */
export const fromCorner = (left: number, top: number): Point => ({
  x: left - PAGE.width / 2,
  y: PAGE.height / 2 - top,
});

/** The same drawing moved by `by`. */
export function translate(primitive: Primitive, by: Point): Primitive {
  const move = ({ x, y }: Point): Point => ({ x: x + by.x, y: y + by.y });
  switch (primitive.kind) {
    case 'line':
      return { ...primitive, from: move(primitive.from), to: move(primitive.to) };
    case 'circle':
    case 'arc':
    case 'arc-text':
      return { ...primitive, centre: move(primitive.centre) };
    case 'text':
      return { ...primitive, position: move(primitive.position) };
    case 'path':
      return {
        ...primitive,
        commands: primitive.commands.map((command): PathCommand => {
          switch (command.type) {
            case 'close':
              return command;
            case 'curve':
              return {
                type: 'curve',
                control1: move(command.control1),
                control2: move(command.control2),
                to: move(command.to),
              };
            default:
              return { type: command.type, to: move(command.to) };
          }
        }),
      };
    case 'group': {
      // The children are turned around the origin after they are moved, so undo that turn. A
      // group that is not turned is moved exactly, without rounding.
      const { rotation } = primitive;
      const origin = { centre: { x: 0, y: 0 }, radius: Math.hypot(by.x, by.y) };
      const local = rotation ? pointOnCircle(origin, Math.atan2(by.y, by.x) - rotation) : by;
      return { ...primitive, children: primitive.children.map((c) => translate(c, local)) };
    }
  }
}
