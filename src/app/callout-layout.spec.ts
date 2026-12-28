import { GAP, SIDE_LEAD, arrangementOf, framingOf, placeCallouts, spread } from './callout-layout';

const labels = Array.from({ length: 5 }, () => ({ width: 100, height: 40 }));

describe('callout layout', () => {
  it.each([
    [940, 765, 'sides'],
    [692, 768, 'sides'],
    [600, 360, 'sides'],
    [520, 480, 'sides'],
    [512, 307, 'column'],
    [335, 595, 'column'],
    [280, 246, 'column'],
  ])('arranges a canvas of %i by %i in %s', (width, height, arrangement) => {
    expect(arrangementOf({ width, height })).toBe(arrangement);
  });

  it('stands the stack on the vertical, with room for the names on their sides', () => {
    const wide = framingOf({ width: 1000, height: 600 }, labels);
    const tall = framingOf({ width: 340, height: 600 }, labels);

    expect(wide.rest).toEqual(tall.rest);
    expect(wide.rest.yaw).toBe(0);
    expect(wide.rest.pitch).toBeLessThan(0);
    expect(wide.sides).toEqual(['right', 'left', 'right', 'left', 'right']);
    expect([wide.insets.left, wide.insets.right]).toEqual([100 + SIDE_LEAD, 100 + SIDE_LEAD]);
    expect(tall.sides).toEqual(Array(5).fill('right'));
    expect(tall.insets.right).toBe(100 + SIDE_LEAD);
  });

  it('pushes boxes apart, and back inside the end', () => {
    expect(spread([0, 10, 200], [50, 50, 50], 400)).toEqual([0, 50 + GAP, 200]);
    expect(spread([330, 360], [50, 50], 400)).toEqual([350 - GAP - 50, 350]);
    // The order of the answer is that of the question.
    expect(spread([10, 0], [50, 50], 400)).toEqual([50 + GAP, 0]);
  });

  it('puts the names left and right by turns, each in a straight column', () => {
    const anchors = [500, 350, 600, 300, 550].map((x, i) => ({ x, y: 100 + i * 90 }));

    const placed = placeCallouts({ width: 1000, height: 600 }, anchors, labels);

    const right = 600 + SIDE_LEAD;
    const left = 300 - SIDE_LEAD - 100;
    expect(placed.map((p) => p.x)).toEqual([right, left, right, left, right]);
    expect(placed[0].line.to).toEqual({ x: right - 4, y: 100 });
    expect(placed[1].line.to).toEqual({ x: left + 100 + 4, y: 190 });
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

  it.each([320, 375, 520, 700, 940])(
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
