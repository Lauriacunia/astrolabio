import { Service } from '@angular/core';

import type { Municipality } from '../astrolabe/data/types';
import { loadRetes } from '../astrolabe/load-retes';
import type { Retes } from '../astrolabe/retes';
import type { Parts, Preview } from './preview.types';

/** Lets the browser paint and answer between two pieces of work. */
const breathe = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

/** Draws the preview, loading the drawing code and the stored retes the first time. */
@Service()
export class PreviewBuilder {
  /** The drawings that do not depend on the municipality, made once. */
  private shared?: { retes: Retes; parts: Parts };

  async build(municipality: Municipality, signal: AbortSignal): Promise<Preview> {
    const { drawParts, drawPlace } = await import('./drawings');
    if (!this.shared) {
      const retes = await loadRetes();
      await breathe();
      this.shared = { retes, parts: drawParts(retes) };
    }
    await breathe();
    // Another municipality may have been chosen meanwhile: not worth drawing this one.
    signal.throwIfAborted();
    return drawPlace(municipality, this.shared.retes, this.shared.parts);
  }
}
