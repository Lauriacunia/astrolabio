import { CAPRICORN_RADIUS, DEGREE, MOTHER_RADIUS } from '../astrolabe/constants';
import { CURVE_TOLERANCE, placed, vaneWall } from '../astrolabe/flat-geometry';
import {
  BASELINE_OFFSET,
  STROKES,
  type CirclePrimitive,
  type Primitive,
} from '../astrolabe/primitives';
import { altitudeCircle } from '../astrolabe/projection';
import type { Instrument } from '../preview/instrument';
import { TEXT_PIXELS_PER_MM } from './constants';
import { cutShape, engraving, pinRadius, ribbon, screenWidth, texts } from './scene-data';
import { fakeContext, instruments, type Written } from './testing';
import { paintTexts, textBox } from './text-paint';

/** Latitude of Porto in the data. */
const PORTO = 41.1485 * DEGREE;

describe('scene data', () => {
  let porto: Instrument;

  beforeAll(async () => {
    [porto] = await instruments('porto');
  });

  const corners = (positions: number[]) =>
    Array.from({ length: positions.length / 3 }, (_, i) => ({
      x: positions[3 * i],
      y: positions[3 * i + 1],
      z: positions[3 * i + 2],
    }));

  it('puts every star of the rete where the flat drawing has it, turned with it', () => {
    const stars = placed({ ...porto.rete, rotation: 0 }).filter(
      (e): e is CirclePrimitive => e.kind === 'circle' && e.style === 'rete-star',
    );
    const vertices = corners(engraving(porto.rete, 0));
    const turn = porto.rete.rotation;

    expect(turn).not.toBe(0);
    expect(stars.length).toBeGreaterThan(20);
    for (const { centre } of stars) {
      const x = centre.x * Math.cos(turn) - centre.y * Math.sin(turn);
      const y = centre.x * Math.sin(turn) + centre.y * Math.cos(turn);
      // The centre of a filled disc is a corner of its triangles.
      expect(vertices.some((v) => Math.hypot(v.x - x, v.y - y) < 1e-6)).toBe(true);
    }
  });

  it('draws the horizon of the latitude, as wide as its stroke', () => {
    const horizon = porto.front.children.filter((e) => e.kind !== 'group' && e.style === 'horizon');
    const vertices = corners(engraving({ ...porto.front, children: horizon }, 2));
    const { centre, radius } = altitudeCircle(0, PORTO);

    expect(vertices.length).toBeGreaterThan(100);
    for (const { x, y, z } of vertices) {
      // Half of the stroke on each side of the circle.
      expect(Math.abs(Math.hypot(x - centre.x, y - centre.y) - radius)).toBeCloseTo(
        screenWidth(STROKES.horizon.width) / 2,
        2,
      );
      expect(z).toBe(2);
    }
  });

  it('widens fine lines for the screen and keeps their order of weight', () => {
    const widths = (['altitude', 'altitude-major', 'horizon'] as const).map((style) =>
      screenWidth(STROKES[style].width),
    );

    expect(widths[0]).toBeGreaterThan(0.2);
    expect(widths[1]).toBeGreaterThan(widths[0] * 1.25);
    expect(widths[2]).toBeLessThan(STROKES.horizon.width * 1.1);
  });

  it('cuts the body to the throne outline, with the suspension hole', () => {
    const { outline, holes } = cutShape(porto.back);
    const radii = outline.map((p) => Math.hypot(p.x, p.y));

    expect(Math.min(...radii)).toBeCloseTo(MOTHER_RADIUS, 1);
    // The top is a curve, drawn within its tolerance.
    expect(Math.max(...outline.map((p) => p.y))).toBeGreaterThan(125 - CURVE_TOLERANCE - 0.001);
    expect(Math.max(...outline.map((p) => p.y))).toBeLessThanOrEqual(125.0001);
    expect(holes).toHaveLength(1);
    for (const { x, y } of holes[0]) expect(Math.hypot(x, y - 115)).toBeCloseTo(2.5, 6);
    // The same outline as on the front, so that the faces fit the solid.
    expect(cutShape(porto.front).holes).toHaveLength(1);
    expect(cutShape(porto.front).outline).toHaveLength(outline.length);
  });

  it('cuts the rule along its fiducial edge through the pin', () => {
    const { outline, holes } = cutShape({ ...porto.rule, rotation: 0 });

    expect(Math.max(...outline.map((p) => p.x))).toBeCloseTo(89.5, 6);
    expect(Math.min(...outline.map((p) => p.y))).toBeCloseTo(-10, 6);
    expect(outline.some((p) => p.x === 89.5 && p.y === 0)).toBe(true);
    expect(holes).toEqual([]);
    expect(pinRadius(porto.rule)).toBe(1.2);
  });

  it('faces every ribbon forwards, and its sides outwards', () => {
    const out: number[] = [];
    ribbon(
      out,
      {
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
        ],
        closed: false,
      },
      2,
      1,
      0.5,
    );
    const triangles = corners(out);
    const normals = Array.from({ length: triangles.length / 3 }, (_, i) => {
      const [a, b, c] = triangles.slice(3 * i, 3 * i + 3);
      const u = [b.x - a.x, b.y - a.y, b.z - a.z];
      const v = [c.x - a.x, c.y - a.y, c.z - a.z];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const middle = (a.y + b.y + c.y) / 3;
      return { up: Math.sign(n[2]), out: Math.sign(n[1] * middle) };
    });

    expect(normals.map((n) => n.up)).toEqual([1, 1, 0, 0, 0, 0]);
    expect(normals.slice(2).map((n) => n.out)).toEqual([1, 1, 1, 1]);
  });

  it('leaves the gaps of a dashed line', () => {
    const line: Primitive = {
      kind: 'line',
      from: { x: 0, y: 0 },
      to: { x: 4.6, y: 0 },
      style: 'twilight',
    };

    const xs = corners(engraving(line, 0)).map((v) => Math.round(v.x * 10) / 10);

    // Dashes of 1.4 mm with gaps of 0.9 mm.
    expect([...new Set(xs)].sort((a, b) => a - b)).toEqual([0, 1.4, 2.3, 3.7]);
  });

  it('folds each vane into a wall where its glue tabs are, with a V in its top', () => {
    const pinhole = vaneWall(porto.pinholeVane, porto.alidade, 1);
    const target = vaneWall(porto.targetVane, porto.alidade, -1);

    expect([pinhole.x, pinhole.y, target.x, target.y]).toEqual([60, -5, -60, -5]);
    // 9 mm wide, 14 mm high, and the notch 2 mm deep and 3 mm wide.
    expect(pinhole.shape.outline).toEqual([
      { x: -4.5, y: 0 },
      { x: 4.5, y: 0 },
      { x: 4.5, y: 14 },
      { x: 1.5, y: 14 },
      { x: 0, y: 12 },
      { x: -1.5, y: 14 },
      { x: -4.5, y: 14 },
    ]);
    // The sight points are 8 mm up on both: a hole on one, a cross and two circles on the other.
    expect(pinhole.shape.holes).toHaveLength(1);
    expect(pinhole.marks).toEqual([]);
    for (const p of pinhole.shape.holes[0]) {
      expect(Math.hypot(p.x, p.y - 8)).toBeCloseTo(0.5, 6);
    }
    expect(target.shape.holes).toEqual([]);
    expect(target.marks).toHaveLength(4);
    for (const p of target.marks.flatMap((m) => m.line.points)) {
      expect(Math.hypot(p.x, p.y - 8)).toBeLessThanOrEqual(2.5 + 1e-9);
    }
  });

  describe('texts', () => {
    it('writes each text of the plate where the SVG does', () => {
      const items = texts(porto.front);
      const box = textBox(items);
      const written: Written[] = [];
      paintTexts(fakeContext(written), items, box);

      // Noon, at the top of the hour ring: 91.7 mm above the pin, not turned.
      const noon = written.find((w) => w.text === '12')!;
      expect(noon.x).toBeCloseTo((0 - box.minX) * TEXT_PIXELS_PER_MM, 6);
      expect(noon.y).toBeCloseTo(
        (box.minY + box.height - 91.7 + BASELINE_OFFSET * 3.4) * TEXT_PIXELS_PER_MM,
        6,
      );
      expect(Math.abs(noon.rotation)).toBe(0);
    });

    it('writes the name of the municipality along the bottom, left to right', () => {
      const items = texts(porto.front).filter((t) => t.text === 'Porto');
      const written: Written[] = [];
      paintTexts(fakeContext(written), items, textBox(items));

      expect(written.map((w) => w.text).join('')).toBe('Porto');
      const xs = written.map((w) => w.x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    });

    it('keeps the textures no larger than the instrument', () => {
      for (const drawing of [porto.front, porto.back, porto.rete, porto.rule, porto.alidade]) {
        const box = textBox(texts(drawing));

        expect(box.width).toBeLessThan(2 * MOTHER_RADIUS + 40);
        expect(box.height).toBeLessThan(2 * MOTHER_RADIUS + 40);
      }
      expect(textBox(texts(porto.rete)).width).toBeLessThan(2 * CAPRICORN_RADIUS + 40);
    });
  });
});
