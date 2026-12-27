// Real drawings and stand-ins for the canvas and the renderer, for the tests of the 3D view.

import { drawParts, drawPlace } from '../preview/drawings';
import type { Instrument } from '../preview/instrument';
import { loadMunicipalities } from '../astrolabe/load-municipalities';
import { loadRetes } from '../astrolabe/load-retes';
import type { CreateCanvas } from './astrolabe-scene';
import type { TextContext } from './text-paint';

export async function instruments(...slugs: string[]): Promise<Instrument[]> {
  const retes = await loadRetes();
  const parts = drawParts(retes);
  const all = await loadMunicipalities();
  return slugs.map(
    (slug) =>
      drawPlace(
        all.find((m) => m.slug === slug)!,
        retes,
        parts,
      ).instrument,
  );
}

export interface Written {
  text: string;
  x: number;
  y: number;
  rotation: number;
}

/** A 2D context that only records what is written, and where. Each letter is 0.5 em wide. */
export function fakeContext(written: Written[] = []): TextContext {
  let origin = { x: 0, y: 0, rotation: 0 };
  const context = {
    font: '',
    save: () => undefined,
    restore: () => (origin = { x: 0, y: 0, rotation: 0 }),
    translate: (x: number, y: number) => (origin = { x, y, rotation: 0 }),
    rotate: (angle: number) => (origin.rotation = angle),
    measureText: (text: string) =>
      ({ width: text.length * parseFloat(context.font.split(' ')[1]) * 0.5 }) as TextMetrics,
    fillText: (text: string, x: number, y: number) => {
      const { rotation } = origin;
      written.push({
        text,
        x: origin.x + x * Math.cos(rotation) - y * Math.sin(rotation),
        y: origin.y + x * Math.sin(rotation) + y * Math.cos(rotation),
        rotation,
      });
    },
  };
  return context as unknown as TextContext;
}

export const fakeCanvas: CreateCanvas = (width, height) =>
  ({ width, height, getContext: () => fakeContext() }) as unknown as ReturnType<CreateCanvas>;
