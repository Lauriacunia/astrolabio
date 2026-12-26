import { LABEL_MAGNITUDE } from '../film-rete';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES, STAR_NAMES, type Name } from './names';
import data from './stars.json';
import type { StarCatalogue } from './types';

const { stars } = data as unknown as StarCatalogue;
const LOCALES = ['pt-PT', 'es', 'en'] as const;

const expectAll = (name: Name | undefined, what: string): void => {
  for (const locale of LOCALES) {
    expect(name?.[locale]?.trim(), `${what} in ${locale}`).toBeTruthy();
  }
};

describe('names in three languages', () => {
  it('names every star that can get a label', () => {
    const labelled = stars.filter(
      (s) => s.magnitude <= LABEL_MAGNITUDE || s.rete.includes('paper'),
    );

    expect(labelled.length).toBeGreaterThan(30);
    for (const star of labelled) expectAll(STAR_NAMES[star.id], star.designation);
  });

  it('is keyed by the Hipparcos numbers of the catalogue', () => {
    for (const [id, name] of Object.entries(STAR_NAMES)) {
      expect(stars.find((s) => s.id === Number(id))?.name, id).toBe(name.en);
    }
  });

  it('names the twelve signs and months, and the circles and parts', () => {
    expect(SIGN_NAMES).toHaveLength(12);
    expect(MONTH_NAMES).toHaveLength(12);
    [...SIGN_NAMES, ...MONTH_NAMES, ...Object.values(PART_NAMES)].forEach((n) =>
      expectAll(n, n.en),
    );
  });
});
