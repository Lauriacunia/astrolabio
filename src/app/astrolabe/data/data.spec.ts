import { OBLIQUITY, toDegrees } from '../constants';
import municipalities from './municipalities.json';
import catalogue from './stars.json';

const TIME_ZONES: Record<string, string> = {
  mainland: 'Europe/Lisbon',
  madeira: 'Atlantic/Madeira',
  azores: 'Atlantic/Azores',
};

describe('municipalities.json', () => {
  it('has the 308 municipalities with unique slugs and codes', () => {
    expect(municipalities).toHaveLength(308);
    expect(new Set(municipalities.map((m) => m.slug)).size).toBe(308);
    expect(new Set(municipalities.map((m) => m.code)).size).toBe(308);
    expect(
      ['mainland', 'madeira', 'azores'].map(
        (region) => municipalities.filter((m) => m.region === region).length,
      ),
    ).toEqual([278, 11, 19]);
  });

  it('has the shape of the Municipality type', () => {
    for (const m of municipalities) {
      for (const text of [m.name, m.districtOrIsland, m.coordinateSource]) {
        expect(typeof text === 'string' && text.length > 0, m.slug).toBe(true);
      }
      expect(m.slug).toMatch(/^[a-z0-9-]+$/);
      expect(m.code).toMatch(/^\d{4}$/);
      expect(m.timeZone, m.slug).toBe(TIME_ZONES[m.region]);
      expect(m.latitude >= 32 && m.latitude <= 43, m.slug).toBe(true);
      expect(m.longitude >= -32 && m.longitude <= -6, m.slug).toBe(true);
    }
  });
});

describe('stars.json', () => {
  const ids = new Set(catalogue.stars.map((s) => s.id));

  it('records its epoch and source', () => {
    expect(catalogue.epoch).toBe(2030);
    expect(catalogue.equinox).toBe(2030);
    expect(catalogue.source).toContain('Hipparcos');
  });

  it('has the shape of the Star type, inside the edge of the plate', () => {
    expect(catalogue.stars).toHaveLength(330);
    expect(ids.size).toBe(330);
    for (const star of catalogue.stars) {
      expect(star.name === null || typeof star.name === 'string').toBe(true);
      expect(typeof star.designation).toBe('string');
      expect(star.constellation).toMatch(/^[A-Z][A-Za-z]{2}$/);
      expect(Number.isFinite(star.magnitude)).toBe(true);
      expect(star.rightAscension >= 0 && star.rightAscension < 360).toBe(true);
      expect(star.declination > -toDegrees(OBLIQUITY) && star.declination < 90).toBe(true);
      expect(['film', 'film,paper']).toContain(star.rete.join());
    }
  });

  it('lists the stars of the paper rete, with the replacements of the parts spec', () => {
    const paper = catalogue.stars.filter((s) => s.rete.includes('paper')).map((s) => s.id);

    expect(paper).toHaveLength(25);
    // Mirach, Denebola and Regulus, but not Hamal.
    expect(paper).toEqual(expect.arrayContaining([5447, 57632, 49669]));
    expect(paper).not.toContain(9884);
  });

  it('joins known stars in pairs', () => {
    for (const { segments } of catalogue.constellationLines) {
      for (const pair of segments) {
        expect(pair).toHaveLength(2);
        expect(pair.every((id) => ids.has(id))).toBe(true);
      }
    }
  });
});
