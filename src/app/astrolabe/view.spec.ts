import { DEGREE } from './constants';
import { orthographicView } from './view';

describe('the orthographic view', () => {
  it('leaves the front as it is when not turned, whatever the height', () => {
    const view = orthographicView(0, 0);

    expect(view.plane).toEqual({ xx: 1, xy: 0, yx: 0, yy: 1 });
    expect(view.project({ x: 3, y: 4, z: 50 })).toEqual({ x: 3, y: 4 });
    expect(view.depth({ x: 3, y: 4, z: 50 })).toBe(50);
  });

  it('turns about the vertical: widths shrink and height moves to the side', () => {
    // cos 30° = 0.8660254, sin 30° = 0.5.
    const view = orthographicView(30 * DEGREE, 0);

    const point = view.project({ x: 10, y: 4, z: 8 });

    expect(point.x).toBeCloseTo(8.660254 + 4, 5);
    expect(point.y).toBeCloseTo(4, 9);
    expect(view.depth({ x: -1, y: 0, z: 0 })).toBeCloseTo(0.5, 9);
  });

  it('tips about the horizontal: what is nearer goes down, and the top faces the reader', () => {
    // cos 60° = 0.5, sin 60° = 0.8660254.
    const view = orthographicView(0, 60 * DEGREE);

    expect(view.project({ x: 1, y: 10, z: 0 }).y).toBeCloseTo(5, 9);
    expect(view.project({ x: 0, y: 0, z: 10 }).y).toBeCloseTo(-8.660254, 5);
    expect(view.depth({ x: 0, y: 1, z: 0 })).toBeCloseTo(0.8660254, 6);
  });

  it('combines both turns as worked out by hand', () => {
    // ψ = 30°, θ = 60°: x1 = 0.866·x + 0.5·z and y = 0.5·y − (−0.5·x + 0.866·z)·0.866.
    const view = orthographicView(30 * DEGREE, 60 * DEGREE);

    const point = view.project({ x: 2, y: 4, z: 6 });

    expect(point.x).toBeCloseTo(4.732051, 5);
    expect(point.y).toBeCloseTo(2 - (-1 + 5.196152) * 0.8660254, 5);
  });

  it('rolls on the page last, anticlockwise', () => {
    const point = orthographicView(0, 0, 90 * DEGREE).project({ x: 1, y: 0, z: 0 });

    expect(point.x).toBeCloseTo(0, 9);
    expect(point.y).toBeCloseTo(1, 9);
  });

  it('maps a plane by its linear map and a shift of its own', () => {
    const view = orthographicView(32 * DEGREE, 15 * DEGREE, -4 * DEGREE);
    const { xx, xy, yx, yy } = view.plane;
    const shift = view.project({ x: 0, y: 0, z: 7 });

    const point = view.project({ x: 5, y: -3, z: 7 });

    expect(point.x).toBeCloseTo(xx * 5 - xy * 3 + shift.x, 9);
    expect(point.y).toBeCloseTo(yx * 5 - yy * 3 + shift.y, 9);
  });
});
