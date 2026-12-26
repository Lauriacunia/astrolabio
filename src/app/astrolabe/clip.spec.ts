import { clipCircle, clipSegment, inside, intersectCircles, outside, pointOnCircle } from './clip';

const circle = (x: number, y: number, radius: number) => ({ centre: { x, y }, radius });
const unit = circle(0, 0, 10);

describe('clipping', () => {
  it('finds no intersection of circles that are apart, nested or concentric', () => {
    expect(intersectCircles(unit, circle(30, 0, 5))).toEqual([]);
    expect(intersectCircles(unit, circle(1, 0, 2))).toEqual([]);
    expect(intersectCircles(unit, circle(0, 0, 5))).toEqual([]);
  });

  it('keeps a whole circle that is inside, and drops one that is outside', () => {
    expect(clipCircle(circle(0, 0, 2), [inside(unit)])).toEqual([{ start: 0, sweep: 2 * Math.PI }]);
    expect(clipCircle(circle(30, 0, 2), [inside(unit)])).toEqual([]);
  });

  it('keeps one arc across angle zero', () => {
    const spans = clipCircle(unit, [outside(circle(-10, 0, 5))]);

    expect(spans).toHaveLength(1);
    expect(spans[0].start).toBeGreaterThan(Math.PI);
    expect(spans[0].start + spans[0].sweep).toBeGreaterThan(2 * Math.PI);
  });

  it('returns arcs that respect every constraint', () => {
    const subject = circle(4, 3, 9);
    const hole = circle(8, 8, 3);
    const spans = clipCircle(subject, [inside(unit), outside(hole)]);

    // Without this the loop below could run zero times and still pass.
    expect(spans.length).toBeGreaterThan(0);
    for (const { start, sweep } of spans) {
      for (let step = 0; step <= 20; step++) {
        const p = pointOnCircle(subject, start + (sweep * step) / 20);
        expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(10 + 1e-6);
        expect(Math.hypot(p.x - 8, p.y - 8)).toBeGreaterThanOrEqual(3 - 1e-6);
      }
    }
  });

  it('cuts a line at the boundary and around a hole', () => {
    const spans = clipSegment({ x: -20, y: 0 }, { x: 20, y: 0 }, [
      inside(unit),
      outside(circle(0, 0, 2)),
    ]);

    expect(spans.map(([a, b]) => [Math.round(a.x), Math.round(b.x)])).toEqual([
      [-10, -2],
      [2, 10],
    ]);
  });

  it('drops a line that is entirely outside', () => {
    expect(clipSegment({ x: -20, y: 30 }, { x: 20, y: 30 }, [inside(unit)])).toEqual([]);
  });
});
