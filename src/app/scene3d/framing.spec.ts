import { PerspectiveCamera, Vector3 } from 'three';

import { frame, onCanvas, turned } from './framing';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
/** A right angle, so that half the height of the view equals the distance to it. */
const WIDE = Math.PI / 2;
const size = { width: 200, height: 100 };
const points = [
  { x: -10, y: 0, z: 0 },
  { x: 10, y: 0, z: 0 },
  { x: 0, y: -2, z: 0 },
  { x: 0, y: 2, z: 0 },
];

describe('framing', () => {
  it('tips about the level axis, then turns about the vertical one', () => {
    const side = turned({ x: 0, y: 0, z: 1 }, { yaw: Math.PI / 2, pitch: 0 });
    expect([side.x, side.y, side.z].map((v) => +v.toFixed(9))).toEqual([1, 0, 0]);

    const up = turned({ x: 0, y: 0, z: 1 }, { yaw: 0, pitch: -Math.PI / 2 });
    expect([up.x, up.y, up.z].map((v) => +v.toFixed(9))).toEqual([0, 1, 0]);

    // Tipped onto the vertical first, the turn leaves it there.
    const both = turned({ x: 0, y: 0, z: 1 }, { yaw: Math.PI / 2, pitch: -Math.PI / 2 });
    expect([both.x, both.y, both.z].map((v) => +v.toFixed(9) + 0)).toEqual([0, 1, 0]);
  });

  it('stands where the widest points reach the edges', () => {
    // At distance 5 the view is 10 high and 20 across, which is exactly the points.
    const shot = frame(points, size, NONE, WIDE);

    expect(shot.distance).toBeCloseTo(5, 9);
    expect(onCanvas(points[1], shot).x).toBeCloseTo(200, 9);
    expect(onCanvas(points[3], shot).y).toBeCloseTo(30, 9);
  });

  it('keeps the insets free and looks through the middle of what is left', () => {
    const shot = frame(points, size, { ...NONE, right: 100 }, WIDE);

    expect(shot.distance).toBeCloseTo(10, 9);
    expect(onCanvas(points[0], shot).x).toBeCloseTo(0, 9);
    expect(onCanvas(points[1], shot).x).toBeCloseTo(100, 9);
    expect(onCanvas({ x: 0, y: 0, z: 0 }, shot)).toEqual({ x: 50, y: 50 });
  });

  it('never comes closer than asked', () => {
    expect(frame(points, size, NONE, WIDE, 8).distance).toBe(8);
  });

  it('holds points at any depth, and agrees with the camera of Three.js', () => {
    const solid = [
      { x: -30, y: 12, z: 40 },
      { x: 25, y: -18, z: -35 },
      { x: 5, y: 40, z: 10 },
      { x: -8, y: -22, z: 60 },
    ];
    const insets = { top: 30, right: 90, bottom: 10, left: 5 };
    const canvas = { width: 400, height: 300 };
    const fieldOfView = Math.PI / 10;
    const shot = frame(solid, canvas, insets, fieldOfView);
    const camera = new PerspectiveCamera(18, canvas.width / canvas.height, 1, 5000);
    camera.position.set(shot.x, shot.y, shot.distance);
    camera.setViewOffset(
      400,
      300,
      200 - shot.centre.x,
      150 - shot.centre.y,
      canvas.width,
      canvas.height,
    );
    camera.updateMatrixWorld();

    for (const point of solid) {
      const { x, y } = onCanvas(point, shot);
      const seen = new Vector3(point.x, point.y, point.z).project(camera);
      expect(((seen.x + 1) / 2) * 400).toBeCloseTo(x, 6);
      expect(((1 - seen.y) / 2) * 300).toBeCloseTo(y, 6);
      expect(x).toBeGreaterThanOrEqual(insets.left - 1e-9);
      expect(x).toBeLessThanOrEqual(400 - insets.right + 1e-9);
      expect(y).toBeGreaterThanOrEqual(insets.top - 1e-9);
      expect(y).toBeLessThanOrEqual(300 - insets.bottom + 1e-9);
    }
  });
});
