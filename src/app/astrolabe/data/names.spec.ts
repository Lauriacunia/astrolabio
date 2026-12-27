import { LABEL_MAGNITUDE } from '../film-rete';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES, STAR_NAMES } from './names';
import data from './stars.json';
import type { StarCatalogue } from './types';

const { stars } = data as unknown as StarCatalogue;

/** IAU names that are written differently in Portuguese; every other name is the same. */
const PORTUGUESE_SPELLINGS: Readonly<Record<string, string>> = {
  Aldebaran: 'Aldebarã',
  Arcturus: 'Arcturo',
  Capella: 'Capela',
  Denebola: 'Denébola',
  Polaris: 'Polar',
  Pollux: 'Pólux',
  Regulus: 'Régulo',
  Sirius: 'Sírio',
  Spica: 'Espiga',
};

const expectName = (name: string | undefined, what: string): void => {
  expect(name?.trim(), what).toBeTruthy();
};

describe('names', () => {
  it('names every star that can get a label', () => {
    const labelled = stars.filter(
      (s) => s.magnitude <= LABEL_MAGNITUDE || s.rete.includes('paper'),
    );

    expect(labelled.length).toBeGreaterThan(30);
    for (const star of labelled) expectName(STAR_NAMES[star.id]?.text, star.designation);
  });

  it('is keyed by the Hipparcos numbers of the catalogue', () => {
    for (const [id, name] of Object.entries(STAR_NAMES)) {
      const iau = stars.find((s) => s.id === Number(id))?.name ?? '';
      expect(name.text, id).toBe(PORTUGUESE_SPELLINGS[iau] ?? iau);
    }
  });

  it('names the twelve signs and months, and the circles and parts', () => {
    expect(SIGN_NAMES).toHaveLength(12);
    expect(MONTH_NAMES).toHaveLength(12);
    [...SIGN_NAMES, ...MONTH_NAMES, ...Object.values(PART_NAMES).map((n) => n.text)].forEach((n) =>
      expectName(n, n),
    );
  });
});
