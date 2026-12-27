// The numbers that the cover and the instructions give for the paper rete, counted on its drawing.

import { flatten, type GroupPrimitive, type Primitive } from './primitives';
import type { Point } from './projection';

/** Ends of two cuts closer than this are the same point, in millimetres. */
const JOINT = 0.01;

/** The cut lines and arcs of the rete, joined end to end: one list for each closed cut. */
export function cutChains(rete: GroupPrimitive): Primitive[][] {
  /** The points joined so far by each chain of cuts, and the cuts themselves. */
  let chains: { points: Point[]; cuts: Primitive[] }[] = [];
  for (const element of flatten(rete)) {
    if (element.style !== 'edge' || element.kind === 'circle') continue;
    let ends: Point[];
    if (element.kind === 'line') {
      ends = [element.from, element.to];
    } else if (element.kind === 'arc') {
      const { centre, radius, start, sweep } = element;
      ends = [start, start + sweep].map((angle) => ({
        x: centre.x + radius * Math.cos(angle),
        y: centre.y + radius * Math.sin(angle),
      }));
    } else {
      throw new Error(`A cut of the paper rete cannot be a ${element.kind}`);
    }
    const joined = chains.filter(({ points }) =>
      points.some((point) =>
        ends.some((end) => Math.hypot(point.x - end.x, point.y - end.y) < JOINT),
      ),
    );
    chains = chains.filter((chain) => !joined.includes(chain));
    chains.push({
      points: [...joined.flatMap((chain) => chain.points), ...ends],
      cuts: [...joined.flatMap((chain) => chain.cuts), element],
    });
  }
  return chains.map((chain) => chain.cuts);
}

/** How many stars it names, and how many areas its cut lines enclose inside the outer circle. */
export function paperReteCounts(rete: GroupPrimitive): { stars: number; openings: number } {
  const elements = flatten(rete);
  const stars = elements.filter(
    (e) => (e.kind === 'text' || e.kind === 'arc-text') && e.style === 'rete-label',
  ).length;
  const circles = elements.filter((e) => e.style === 'edge' && e.kind === 'circle').length;
  return { stars, openings: circles + cutChains(rete).length - 1 };
}
