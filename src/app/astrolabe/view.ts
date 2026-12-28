// An orthographic view of things in space, turned so that their depth shows. Space has the axes of
// the front of the astrolabe, +x right and +y up, with +z towards the reader. Every plane of
// constant z maps to the page by an exact affine map: the same linear map, and its own shift.

import type { LinearMap } from './primitives';
import type { Point } from './projection';

export interface Space {
  x: number;
  y: number;
  z: number;
}

export interface View {
  /** The linear map of any plane of constant z. */
  plane: LinearMap;
  project(point: Space): Point;
  /** How near the reader a point is: what has more of it is painted later. */
  depth(point: Space): number;
}

/**
 * Turned `yaw` about the vertical axis, so that the front faces right for a positive angle and its
 * left side shows; then tipped by `pitch`, seen from above for a positive angle; then turned `roll`
 * on the page, anticlockwise. Radians.
 */
export function orthographicView(yaw: number, pitch: number, roll = 0): View {
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const rolled = (x: number, y: number): Point => ({
    x: x * Math.cos(roll) - y * Math.sin(roll),
    y: x * Math.sin(roll) + y * Math.cos(roll),
  });
  /** Where the three axes of space go on the page. */
  const ex = rolled(cy, sy * sp);
  const ey = rolled(0, cp);
  const ez = rolled(sy, -cy * sp);

  return {
    plane: { xx: ex.x, xy: ey.x, yx: ex.y, yy: ey.y },
    project: ({ x, y, z }) => ({
      x: x * ex.x + y * ey.x + z * ez.x,
      y: x * ex.y + y * ey.y + z * ez.y,
    }),
    depth: ({ x, y, z }) => -x * sy * cp + y * sp + z * cy * cp,
  };
}
