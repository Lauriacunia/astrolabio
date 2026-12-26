import { pointOnCircle } from './clip';
import { CAPRICORN_RADIUS } from './constants';
import { STAR_NAMES } from './data/names';
import type { Star, StarCatalogue } from './data/types';
import data from './data/stars.json';
import { LABEL_MAGNITUDE, buildFilmRete, starPoint, starRadius } from './film-rete';
import {
  boxCorners,
  boxesOverlap,
  boxTouchesDisc,
  CHARACTER_WIDTH,
  dotGap,
  LABEL_CLEARANCE,
  LABEL_GAP,
  LABEL_LEAD,
} from './label-placement';
import { flatten, type PathCommand, type TextPrimitive } from './primitives';
import type { Point } from './projection';

const catalogue = data as unknown as StarCatalogue;

const pathPoints = (commands: PathCommand[]): Point[] =>
  commands.flatMap((c) =>
    c.type === 'close' ? [] : c.type === 'curve' ? [c.control1, c.control2, c.to] : [c.to],
  );

const boxOf = (label: TextPrimitive) => ({
  centre: label.position,
  halfWidth: (label.text.length * label.size * CHARACTER_WIDTH) / 2,
  halfHeight: label.size * 0.55,
  rotation: label.rotation,
});

describe('film rete', () => {
  const elements = flatten(buildFilmRete(catalogue));
  const dots = elements.flatMap((e) => (e.kind === 'circle' && e.style === 'rete-star' ? [e] : []));
  const labels = elements.flatMap((e) => (e.kind === 'text' ? [e] : []));

  it('draws every star of the catalogue, larger when brighter', () => {
    expect(dots).toHaveLength(catalogue.stars.length);
    expect(starRadius(-1.4)).toBeGreaterThan(starRadius(1));
    expect(starRadius(1)).toBeGreaterThan(starRadius(3));
  });

  it('draws the twelve zodiac signs as paths', () => {
    expect(elements.filter((e) => e.kind === 'path')).toHaveLength(12);
  });

  it('never goes beyond the edge', () => {
    const points = elements.flatMap((e): Point[] => {
      switch (e.kind) {
        case 'line':
          return [e.from, e.to];
        case 'circle':
          return Array.from({ length: 90 }, (_, i) => pointOnCircle(e, (i * Math.PI) / 45));
        case 'path':
          return pathPoints(e.commands);
        case 'text':
          return boxCorners(boxOf(e));
        default:
          throw new Error(`Unexpected ${e.kind}`);
      }
    });

    expect(Math.max(...points.map((p) => Math.hypot(p.x, p.y)))).toBeLessThanOrEqual(
      CAPRICORN_RADIUS + 1e-6,
    );
  });

  it('names the brightest stars', () => {
    const names = labels.map((l) => l.text);

    for (const name of ['Sirius', 'Arcturus', 'Vega', 'Capella', 'Rigel', 'Aldebaran', 'Spica']) {
      expect(names).toContain(name);
    }
    expect(names.length).toBeGreaterThanOrEqual(30);
  });

  it('does not overlap labels with each other or with stars', () => {
    const boxes = labels.map(boxOf);

    boxes.forEach((box, i) => {
      expect(
        boxes.slice(i + 1).filter((other) => boxesOverlap(box, other)),
        labels[i].text,
      ).toEqual([]);
      expect(
        dots.filter((dot) => boxTouchesDisc(box, dot)),
        labels[i].text,
      ).toEqual([]);
    });
  });

  it('names every star of the paper rete, including the fainter ones', () => {
    const names = labels.map((l) => l.text);
    const paper = catalogue.stars.filter((s) => s.rete.includes('paper')).map((s) => s.name);

    expect(names).toEqual(expect.arrayContaining(['Schedar', 'Alphecca', 'Markab', ...paper]));
  });

  it.each(['pt-PT', 'es', 'en'] as const)(
    'writes each name clearly nearer its own star than any other, in %s',
    (locale) => {
      const written = flatten(
        buildFilmRete({ ...catalogue, starLabel: (s) => STAR_NAMES[s.id]?.[locale] ?? s.name }),
      ).flatMap((e) => (e.kind === 'text' ? [e] : []));
      const report: string[] = [];
      const named = new Set<number>();

      for (const label of written) {
        const star = catalogue.stars.find((s) => STAR_NAMES[s.id]?.[locale] === label.text)!;
        const own = { centre: starPoint(star), radius: starRadius(star.magnitude) };
        const gap = dotGap(boxOf(label), own);
        named.add(star.id);

        expect(gap, label.text).toBeGreaterThanOrEqual(LABEL_CLEARANCE - 1e-9);
        expect(gap, label.text).toBeLessThanOrEqual(LABEL_GAP + 1e-9);
        const rivals = catalogue.stars
          .filter((other) => other !== star)
          .map((other) => ({
            name: other.name ?? other.designation,
            lead:
              dotGap(boxOf(label), {
                centre: starPoint(other),
                radius: starRadius(other.magnitude),
              }) - gap,
          }))
          .sort((a, b) => a.lead - b.lead);
        const nearest = rivals[0];
        // Only a star of the paper rete may keep a name that could be read as another's.
        if (!star.rete.includes('paper')) {
          expect(nearest.lead, `${label.text} and ${nearest.name}`).toBeGreaterThanOrEqual(
            LABEL_LEAD - 1e-9,
          );
        }
        if (
          nearest.lead < LABEL_LEAD - 1e-9 ||
          ['Algol', 'Alhena', 'Bellatrix', 'Alphecca', 'Altair'].includes(star.name!)
        ) {
          report.push(`${star.name}: lead ${nearest.lead.toFixed(2)} mm over ${nearest.name}`);
        }
      }

      const omitted = catalogue.stars
        .filter((s) => s.magnitude <= LABEL_MAGNITUDE && !named.has(s.id))
        .map((s) => s.name);
      console.info(
        `Film rete names in ${locale}: ${written.length} written. ${report.join('; ')}. ` +
          `Omitted: ${omitted.join(', ')}`,
      );
    },
  );

  it('takes the star names from the caller', () => {
    const texts = flatten(buildFilmRete({ ...catalogue, starLabel: (s) => `#${s.id}` }))
      .filter((e) => e.kind === 'text')
      .map((e) => e.text);

    expect(texts.length).toBeGreaterThan(0);
    expect(texts.every((t) => t.startsWith('#'))).toBe(true);
  });

  it('clips a constellation line that leaves the plate', () => {
    const star = (id: number, rightAscension: number, declination: number): Star => ({
      id,
      name: null,
      designation: '',
      constellation: 'X',
      magnitude: 3,
      rightAscension,
      declination,
      rete: ['film'],
    });
    const lines = flatten(
      buildFilmRete({
        stars: [star(1, 45, 0), star(2, 45, -40)],
        constellationLines: [{ constellation: 'X', segments: [[1, 2]] }],
      }),
    ).filter((e) => e.kind === 'line' && e.style === 'rete-constellation');
    const ends = lines.flatMap((e) => (e.kind === 'line' ? [Math.hypot(e.to.x, e.to.y)] : []));

    expect(Math.max(...ends)).toBeCloseTo(CAPRICORN_RADIUS, 6);
  });

  it('refuses a line to an unknown star', () => {
    expect(() =>
      buildFilmRete({
        stars: [],
        constellationLines: [{ constellation: 'X', segments: [[1, 2]] }],
      }),
    ).toThrow(/unknown star/);
  });
});
