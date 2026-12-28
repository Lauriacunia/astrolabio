import { InjectionToken } from '@angular/core';

import type { Framing } from './callout-layout';
import type { Instrument } from './preview/instrument';
import type { CreateViewerOptions } from './scene3d/create-viewer';

/** What the page asks of the 3D view, without loading it. */
export interface Viewer {
  show(instrument: Instrument): void;
  resize(width: number, height: number, pixelRatio: number, framing?: Framing): void;
  /** Opens the exploded view, once. */
  separate(): void;
  setOnScreen(onScreen: boolean): void;
  setPageVisible(visible: boolean): void;
  dispose(): void;
}

export interface ViewerLoader {
  /** Whether it is worth loading the 3D code at all. */
  supported(): boolean;
  load(): Promise<{ createViewer(options: CreateViewerOptions): Promise<Viewer> }>;
}

export const VIEWER_LOADER = new InjectionToken<ViewerLoader>('VIEWER_LOADER', {
  factory: () => ({
    supported: () => typeof WebGL2RenderingContext !== 'undefined',
    load: () => import('./scene3d/create-viewer'),
  }),
});
