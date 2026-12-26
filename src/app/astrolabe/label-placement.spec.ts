import { LABEL_GAP, LABEL_LEAD, dotGap, placeLabel, type Obstacles } from './label-placement';

const anchor = { x: 0, y: 40 };
const own = { centre: anchor, radius: 1 };

/** A ring of small stars around the anchor, so close that no place is clearly its own. */
const crowd = Array.from({ length: 12 }, (_, i) => ({
  centre: {
    x: anchor.x + 2.5 * Math.cos((i * Math.PI) / 6),
    y: anchor.y + 2.5 * Math.sin((i * Math.PI) / 6),
  },
  radius: 0.3,
}));

const obstacles = (stars: Obstacles['stars']): Obstacles => ({
  circles: [],
  discs: [own],
  stars: [own, ...stars],
  boxes: [],
  segments: [],
});

const place = (stars: Obstacles['stars'], required = false) =>
  placeLabel('Name', 2.6, anchor, own.radius, obstacles(stars), 85, required);

describe('label placement', () => {
  it('keeps away from a faint star, however small', () => {
    const rival = { centre: { x: 6, y: 40 }, radius: 0.3 };
    const box = place([rival])!;

    expect(dotGap(box, rival) - dotGap(box, own)).toBeGreaterThanOrEqual(LABEL_LEAD);
  });

  it('leaves a name out when no place is clearly its own', () => {
    expect(place(crowd)).toBeNull();
  });

  it('gives a required name the least ambiguous place', () => {
    const box = place(crowd, true)!;

    expect(box).not.toBeNull();
    // It is written although it could be read as naming a neighbour.
    expect(dotGap(box, own)).toBeLessThanOrEqual(LABEL_GAP);
    const lead = Math.min(...crowd.map((s) => dotGap(box, s))) - dotGap(box, own);
    expect(lead).toBeLessThan(LABEL_LEAD);
  });
});
