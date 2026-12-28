import {
  GAP,
  LEAD,
  SIDE_LEAD,
  arrangementOf,
  framingOf,
  placeCallouts,
  spread,
} from './callout-layout';

const labels = Array.from({ length: 5 }, () => ({ width: 100, height: 40 }));

describe('callout layout', () => {
  it.each([
    [1296, 765, 'rows'],
    [700, 480, 'rows'],
    [335, 595, 'column'],
    [700, 768, 'column'],
    [600, 400, 'column'],
    [666, 345, 'rows'],
    [600, 360, 'rows'],
    [512, 307, 'rows'],
    [280, 246, 'column'],
  ])('arranges a canvas of %i by %i in %s', (width, height, arrangement) => {
    expect(arrangementOf({ width, height })).toBe(arrangement);
  });

  it('keeps room for the names, and turns the stack to suit', () => {
    const wide = framingOf({ width: 1000, height: 600 }, labels);
    const tall = framingOf({ width: 340, height: 600 }, labels);

    expect(wide.insets.top).toBe(40 + LEAD);
    expect(wide.insets.bottom).toBe(40 + LEAD);
    expect(tall.insets.right).toBe(100 + SIDE_LEAD);
    expect(Math.abs(wide.rest.yaw)).toBeGreaterThan((50 * Math.PI) / 180);
    expect(Math.abs(wide.rest.yaw)).toBeLessThan((60 * Math.PI) / 180);
    expect(Math.abs(tall.rest.pitch)).toBeGreaterThan(Math.abs(tall.rest.yaw));
  });

  it('pushes boxes apart, and back inside the end', () => {
    expect(spread([0, 10, 200], [50, 50, 50], 400)).toEqual([0, 50 + GAP, 200]);
    expect(spread([330, 360], [50, 50], 400)).toEqual([350 - GAP - 50, 350]);
    // The order of the answer is that of the question.
    expect(spread([10, 0], [50, 50], 400)).toEqual([50 + GAP, 0]);
  });

  it('puts a name above or below its part, at the end of the hairline', () => {
    const anchors = [100, 300, 500, 700, 850].map((x) => ({ x, y: 300 }));

    const [above, below] = placeCallouts({ width: 1000, height: 600 }, anchors, labels);

    expect(above).toEqual({
      x: 100,
      y: 300 - LEAD - 40,
      line: { from: anchors[0], to: { x: 100, y: 300 - LEAD } },
    });
    expect(below.y).toBe(300 + LEAD);
  });

  it('puts the names in one column beside a tall stack, centred on their first line', () => {
    const anchors = [50, 60, 300, 420, 500].map((y) => ({ x: 150, y }));

    const placed = placeCallouts({ width: 340, height: 600 }, anchors, labels);

    expect(placed.map((p) => p.x)).toEqual(Array(5).fill(150 + SIDE_LEAD));
    expect(placed[0].y).toBe(39);
    // The second would meet the first.
    expect(placed[1].y).toBe(39 + 40 + GAP);
    expect(placed[2].y).toBe(289);
  });

  it.each([320, 375, 700, 900, 1440])(
    'never lets names meet or leave a canvas %i wide, even with all anchors together',
    (width) => {
      const canvas = { width, height: 500 };
      const sizes = labels.map(() => ({ width: Math.min(96, width / 4), height: 40 }));
      for (const at of [
        { x: 0, y: 0 },
        { x: width / 2, y: 250 },
        { x: width, y: 500 },
      ]) {
        const boxes = placeCallouts(canvas, Array(5).fill(at), sizes).map((p, i) => ({
          ...p,
          ...sizes[i],
        }));

        for (const [i, a] of boxes.entries()) {
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect(a.y).toBeGreaterThanOrEqual(0);
          expect(a.x + a.width).toBeLessThanOrEqual(width);
          expect(a.y + a.height).toBeLessThanOrEqual(500);
          for (const b of boxes.slice(i + 1)) {
            const apart =
              a.x + a.width <= b.x ||
              b.x + b.width <= a.x ||
              a.y + a.height <= b.y ||
              b.y + b.height <= a.y;
            expect(apart).toBe(true);
          }
        }
      }
    },
  );
});
