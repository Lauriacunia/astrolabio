import { buildBack } from './back';
import { DEGREE } from './constants';
import { MONTH_NAMES, SIGN_NAMES } from './data/names';
import { buildFront } from './front';
import {
  FIGURE_FRAME,
  STEP_FIGURES,
  boundsOf,
  filmReteFigure,
  paperReteFigure,
  withoutMarks,
  type DrawnParts,
  type Figure,
} from './isometric';
import { loadRetes } from './load-retes';
import { frontLabels } from './pages';
import { flatten } from './primitives';
import { buildAlidade, buildRule, buildVane } from './rule-alidade';

describe('drawings in perspective', () => {
  let parts: DrawnParts;

  beforeAll(async () => {
    const retes = await loadRetes();
    const place = { name: 'Porto', latitude: 41.1485 };
    parts = {
      front: buildFront({
        latitude: place.latitude * DEGREE,
        labels: frontLabels(place as Parameters<typeof frontLabels>[0]),
      }),
      back: buildBack({ labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: '' } }),
      rule: buildRule({ name: '' }),
      alidade: buildAlidade({ name: '' }),
      filmRete: retes.film,
      paperRete: retes.paper,
      pinholeVane: buildVane('pinhole', ''),
      targetVane: buildVane('target', ''),
    };
  });

  const figures = (): Figure[] => [
    ...STEP_FIGURES.map((step) => step.draw(parts)),
    paperReteFigure(parts),
    filmReteFigure(parts),
  ];

  it('has one for each of the nine steps', () => {
    expect(STEP_FIGURES).toHaveLength(9);
  });

  it('holds every drawing inside a frame of one shape, around its middle', () => {
    for (const { elements, width, height } of figures()) {
      const { left, bottom, right, top } = boundsOf(elements);

      expect(width / height).toBeCloseTo(FIGURE_FRAME.width / FIGURE_FRAME.height, 9);
      expect(left).toBeGreaterThanOrEqual(-width / 2);
      expect(right).toBeLessThanOrEqual(width / 2);
      expect(bottom).toBeGreaterThanOrEqual(-height / 2);
      expect(top).toBeLessThanOrEqual(height / 2);
      expect((left + right) / 2).toBeCloseTo(0, 6);
      expect((bottom + top) / 2).toBeCloseTo(0, 6);
    }
  });

  it('writes no text, and leaves out the lines too fine to be seen', () => {
    for (const { elements } of figures()) {
      const styles = elements.flatMap(flatten).map((e) => e.style);

      expect(elements.flatMap(flatten).some((e) => e.kind === 'text')).toBe(false);
      expect(styles).not.toContain('dial-tick');
    }
  });

  it('shows the plate only where the step says so', () => {
    const horizon = STEP_FIGURES.map(({ draw }) =>
      draw(parts)
        .elements.flatMap(flatten)
        .some((e) => e.style === 'horizon'),
    );

    expect(horizon).toEqual(STEP_FIGURES.map((step) => step.ofPlace));
  });

  it('takes the crosses of the waste out of a drawing, however deep', () => {
    const styles = (drawing: DrawnParts['paperRete']) => flatten(drawing).map((e) => e.style);

    expect(styles(parts.paperRete)).toContain('mark');
    expect(styles(withoutMarks(parts.paperRete))).not.toContain('mark');
  });
});
