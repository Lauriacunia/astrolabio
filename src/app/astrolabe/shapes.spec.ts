import type { PathCommand } from './primitives';
import type { Point } from './projection';
import { arcToCubics, wrapText } from './shapes';

describe('wrapped text', () => {
  // By the widths of Archivo at size 10: "escala 100" is 47.7 mm wide, and "escala 100 mm" 67.
  const wrap = (value: string, width = 60) => wrapText(value, 10, width);

  it('breaks at ordinary spaces', () => {
    expect(wrap('escala 100 mm certa')).toEqual(['escala 100', 'mm certa']);
  });

  it('never breaks at a non-breaking space', () => {
    expect(wrap('escala 100\u00a0mm certa')).toEqual(['escala', '100\u00a0mm', 'certa']);
  });

  it('refuses a word wider than the line', () => {
    expect(() => wrap('escala', 10)).toThrow(RangeError);
  });
});

/** Points of the curves of a path that starts with a move. */
function sample(commands: PathCommand[], count = 200): Point[] {
  let pen: Point = { x: NaN, y: NaN };
  return commands.flatMap((command) => {
    if (command.type === 'close') return [];
    const from = pen;
    pen = command.to;
    if (command.type !== 'curve') return [];
    const { control1, control2, to } = command;
    return Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count;
      const u = 1 - t;
      const mix = (key: 'x' | 'y') =>
        u ** 3 * from[key] +
        3 * u * u * t * control1[key] +
        3 * u * t * t * control2[key] +
        t ** 3 * to[key];
      return { x: mix('x'), y: mix('y') };
    });
  });
}

describe('arc as cubic curves', () => {
  const centre = { x: 3, y: -7 };
  const radius = 95;
  const degrees = (value: number) => (value * Math.PI) / 180;

  it.each([
    [0, 10, 1],
    [30, 45, 1],
    [100, 46, 2],
    [200, 180, 4],
    [350, 359.9, 8],
    [17, 360, 8],
    [90, -135, 3],
  ])('follows an arc from %d° turning %d° in %d steps', (start, sweep, steps) => {
    const commands = arcToCubics(centre, radius, degrees(start), degrees(sweep));

    expect(commands.map((c) => c.type)).toEqual(['move', ...Array(steps).fill('curve')]);
    const points = sample(commands);
    const errors = points.map((p) => Math.abs(Math.hypot(p.x - centre.x, p.y - centre.y) - radius));
    expect(Math.max(...errors)).toBeLessThanOrEqual(0.001);

    const at = (angle: number) => [
      centre.x + radius * Math.cos(angle),
      centre.y + radius * Math.sin(angle),
    ];
    for (const [point, expected] of [
      [points[0], at(degrees(start))],
      [points.at(-1)!, at(degrees(start + sweep))],
    ] as const) {
      expect(point.x).toBeCloseTo(expected[0], 9);
      expect(point.y).toBeCloseTo(expected[1], 9);
    }
    // It goes the way of the sweep, without turning back.
    const turns = points
      .slice(1)
      .map((p, i) =>
        Math.sign(
          (points[i].x - centre.x) * (p.y - centre.y) - (points[i].y - centre.y) * (p.x - centre.x),
        ),
      )
      .filter((turn) => turn !== 0);
    expect(new Set(turns)).toEqual(new Set([Math.sign(sweep)]));
  });
});
